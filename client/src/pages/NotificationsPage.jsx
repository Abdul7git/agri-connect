import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../utils/api';

export default function NotificationsPage() {
  const { pick } = useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest('/notifications')
      .then((d) => setItems(d.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    load();
  };

  const formatType = (type) => {
    const map = {
      MATCH: pick(type, type, 'मैच'),
      MATCH_ALERT: pick(type, type, 'मैच अलर्ट'),
      ENQUIRY: pick(type, type, 'पूछताछ'),
      NEW_ENQUIRY: pick(type, type, 'नई पूछताछ'),
      VERIFICATION: pick(type, type, 'सत्यापन'),
      PRICE_ALERT: pick(type, type, 'भाव अलर्ट'),
      SYSTEM: pick(type, type, 'सिस्टम'),
      APPROVAL: pick(type, type, 'स्वीकृति'),
      RENTAL: pick(type, type, 'किराया'),
    };
    return map[type] || type;
  };

  return (
    <div className="container" style={{ padding: '24px 16px 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
          <Bell size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          {pick('Notifications & Match Alerts', 'నోటిఫికేషన్లు & అలర్ట్స్', 'सूचनाएं और मैच अलर्ट')}
        </h1>
        <button type="button" onClick={markAllRead} className="btn btn-secondary" style={{ minHeight: 40 }}>
          <CheckCheck size={18} />
          <span>{pick('Mark all read', 'అన్నీ చదివినట్లు గుర్తించు', 'सभी को पढ़ा हुआ चिह्नित करें')}</span>
        </button>
      </div>

      {loading ? (
        <div className="card">{pick('Loading...', 'లోడ్ అవుతోంది...', 'लोड हो रहा है...')}</div>
      ) : items.length === 0 ? (
        <div className="card">{pick('No notifications yet.', 'ప్రస్తుతం కొత్త నోటిఫికేషన్లు లేవు.', 'अभी कोई सूचना नहीं है।')}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((n) => (
            <div
              key={n.notification_id}
              className="card"
              style={{
                borderLeft: n.is_read ? '4px solid var(--border-subtle)' : '5px solid var(--green-primary)',
                background: n.is_read ? '#ffffff' : 'var(--bg-mint)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <strong style={{ fontSize: '1.05rem' }}>{pick(n.title_en, n.title_te, n.title_hi)}</strong>
                <span className="badge badge-gray">{formatType(n.notification_type)}</span>
              </div>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}>{pick(n.body_en, n.body_te, n.body_hi)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
