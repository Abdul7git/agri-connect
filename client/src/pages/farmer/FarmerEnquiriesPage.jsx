import React, { useEffect, useState } from 'react';
import { PhoneCall, MessageCircle, CheckCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

const HI_ENQUIRY_STATUS = {
  NEW: 'नई',
  CONTACTED: 'संपर्क किया गया',
  CLOSED: 'बंद',
};

const HI_BUYER_CATEGORY = {
  WHOLESALER: 'थोक विक्रेता',
  TRADER: 'व्यापारी',
  RETAILER: 'खुदरा विक्रेता',
  PROCESSOR: 'प्रोसेसर / मिल',
  EXPORTER: 'निर्यातक',
  COMMISSION_AGENT: 'कमीशन एजेंट',
  FPO: 'FPO / सहकारी संस्था',
  RESTAURANT_HOTEL: 'होटल / रेस्तरां',
  DIRECT_CONSUMER: 'सीधा उपभोक्ता',
};

export default function FarmerEnquiriesPage() {
  const { pick, pickName, t } = useLanguage();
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
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <h1 style={{ margin: '0 0 18px', fontSize: '1.5rem', fontWeight: 800 }}>{t('farmer.buyerEnquiries')}</h1>

      {loading ? (
        <div className="card">{t('common.loading')}</div>
      ) : enquiries.length === 0 ? (
        <div className="card">{pick('No buyer enquiries yet.', 'ఇంకా విచారణలు రాలేదు.', 'अभी तक कोई खरीदार पूछताछ नहीं आई है।')}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.15rem' }}>{e.business_name}</strong>
                    <span className="badge badge-blue">{pick(e.buyer_category, e.buyer_category, HI_BUYER_CATEGORY[e.buyer_category] || e.buyer_category)}</span>
                    <span className="badge badge-green">{pick(e.enquiry_status, e.enquiry_status, HI_ENQUIRY_STATUS[e.enquiry_status] || e.enquiry_status)}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: 4, fontWeight: 600 }}>
                    {e.buyer_name} • {pickName(e.district_name_en, e.district_name_te)}
                  </div>
                  <div style={{ marginTop: 8, fontWeight: 700, color: 'var(--green-primary)' }}>
                    {pickName(e.product_name_en, e.product_name_te)}
                    {Number(e.requested_quantity) > 0
                      ? ` — ${e.requested_quantity} ${pickName(e.unit_name_en, e.unit_name_te)}`
                      : ` — ${pick('Interested to buy (discuss quantity)', 'పరిమాణం నేరుగా మాట్లాడుకోవాలి', 'खरीदने के इच्छुक (मात्रा पर सीधे बात करें)')}`}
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
                      <CheckCircle size={18} /> {pick('Close', 'ముగించు', 'बंद करें')}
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
