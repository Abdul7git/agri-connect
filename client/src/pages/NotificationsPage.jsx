import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../utils/api';

export default function NotificationsPage() {
  const { pick, lang } = useLanguage();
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

  return (
    <div className="container" style={{ maxWidth: 780, padding: '24px 16px 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
          <Bell size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          {lang === 'te' ? 'నోటిఫికేషన్లు & అలర్ట్స్' : 'Notifications & Match Alerts'}
        </h1>
        <button type="button" onClick={markAllRead} className="btn btn-secondary" style={{ minHeight: 40 }}>
          <CheckCheck size={18} />
          <span>{lang === 'te' ? 'అన్నీ చదివినట్లు గుర్తించు' : 'Mark all read'}</span>
        </button>
      </div>

      {loading ? (
        <div className="card">{lang === 'te' ? 'లోడ్ అవుతోంది...' : 'Loading...'}</div>
      ) : items.length === 0 ? (
        <div className="card">{lang === 'te' ? 'ప్రస్తుతం కొత్త నోటిఫికేషన్లు లేవు.' : 'No notifications yet.'}</div>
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
                <strong style={{ fontSize: '1.05rem' }}>{pick(n.title_en, n.title_te)}</strong>
                <span className="badge badge-gray">{n.notification_type}</span>
              </div>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}>{pick(n.body_en, n.body_te)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
