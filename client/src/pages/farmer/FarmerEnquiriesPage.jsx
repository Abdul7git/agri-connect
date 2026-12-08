import React, { useEffect, useState } from 'react';
import { PhoneCall, MessageCircle, CheckCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

export default function FarmerEnquiriesPage() {
  const { lang, pick, t } = useLanguage();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest('/enquiries/farmer')
      .then((d) => setEnquiries(d.enquiries || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    await apiRequest(`/enquiries/${id}/status`, { method: 'PATCH', body: { status } });
    load();
  };

  return (
    <div className="container" style={{ maxWidth: 920, padding: '24px 16px 64px' }}>
      <h1 style={{ margin: '0 0 18px', fontSize: '1.5rem', fontWeight: 800 }}>{t('farmer.buyerEnquiries')}</h1>

      {loading ? (
        <div className="card">{t('common.loading')}</div>
      ) : enquiries.length === 0 ? (
        <div className="card">{lang === 'te' ? 'ఇంకా విచారణలు రాలేదు.' : 'No buyer enquiries yet.'}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.15rem' }}>{e.business_name}</strong>
                    <span className="badge badge-blue">{e.buyer_category}</span>
                    <span className="badge badge-green">{e.enquiry_status}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: 4, fontWeight: 600 }}>
                    {e.buyer_name} • {pick(e.district_name_en, e.district_name_te)}
                  </div>
                  <div style={{ marginTop: 8, fontWeight: 700, color: 'var(--green-primary)' }}>
                    {pick(e.product_name_en, e.product_name_te)}
                    {Number(e.requested_quantity) > 0
                      ? ` — ${e.requested_quantity} ${pick(e.unit_name_en, e.unit_name_te)}`
                      : ` — ${lang === 'te' ? 'పరిమాణం నేరుగా మాట్లాడుకోవాలి' : 'Interested to buy (discuss quantity)'}`}
                    {e.offered_price ? ` • ₹${e.offered_price}` : ''}
                  </div>
                  {e.message_text && <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}>"{e.message_text}"</p>}
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <a
                    href={`tel:${e.buyer_mobile}`}
                    onClick={() => updateStatus(e.enquiry_id, 'CONTACTED')}
                    className="btn btn-primary"
                  >
                    <PhoneCall size={18} /> {t('common.call')}
                  </a>
                  <a
                    href={`https://wa.me/91${e.buyer_whatsapp || e.buyer_mobile}?text=${encodeURIComponent(
                      `Hello ${e.buyer_name}, regarding your AgriConnect enquiry for ${e.product_name_en}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => updateStatus(e.enquiry_id, 'CONTACTED')}
                    className="btn btn-whatsapp"
                  >
                    <MessageCircle size={18} /> {t('common.whatsapp')}
                  </a>
                  {e.enquiry_status !== 'CLOSED' && (
                    <button type="button" onClick={() => updateStatus(e.enquiry_id, 'CLOSED')} className="btn btn-outline">
                      <CheckCircle size={18} /> {lang === 'te' ? 'ముగించు' : 'Close'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
