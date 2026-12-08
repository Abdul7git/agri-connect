import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, Store, MapPin, Phone, X, CheckCircle2, Tag, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

function ProductSpecs({ p }) {
  const specs = [
    p.brand && ['Brand', p.brand],
    p.manufacturer && ['Manufacturer', p.manufacturer],
    p.pack_size && ['Pack Size', p.pack_size],
    p.crop_name && ['Crop', p.crop_name],
    p.variety_name && ['Variety', p.variety_name],
    p.seed_class && ['Seed Class', p.seed_class],
    p.germination_pct && ['Germination', `${p.germination_pct}%`],
    p.purity_pct && ['Purity', `${p.purity_pct}%`],
    p.npk_composition && ['NPK Composition', p.npk_composition],
    p.product_type && ['Product Type', p.product_type],
    p.active_ingredient && ['Active Ingredient', p.active_ingredient],
    p.formulation && ['Formulation', p.formulation],
    p.target_crop && ['Target Crop', p.target_crop],
    p.equipment_model && ['Model', p.equipment_model],
    p.warranty_months && ['Warranty', `${p.warranty_months} Months`],
    p.batch_number && ['Batch No.', p.batch_number],
    p.mfg_date && ['Mfg Date', p.mfg_date],
    p.expiry_date && ['Expiry Date', p.expiry_date],
  ].filter(Boolean);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, margin: '6px 0' }}>
      {specs.map(([k, v]) => (
        <span
          key={k}
          style={{
            fontSize: '0.75rem',
            background: '#f1f5f9',
            border: '1px solid #e2e8f0',
            borderRadius: 6,
            padding: '2px 6px',
            color: '#1e293b',
          }}
        >
          <strong>{k}:</strong> {v}
        </span>
      ))}
    </div>
  );
}

export default function SellerProductAdsStrip({ titleOverride = '' }) {
  const { lang, pick } = useLanguage();
  const { user } = useAuth();
  const [ads, setAds] = useState([]);
  const [paused, setPaused] = useState(false);
  const [activeAd, setActiveAd] = useState(null);
  const [qty, setQty] = useState('5');
  const [msg, setMsg] = useState('');
  const [sentNotice, setSentNotice] = useState('');

  useEffect(() => {
    apiRequest('/agri-store/products?sort=recent')
      .then((d) => setAds(d.products || []))
      .catch(() => {});
  }, []);

  if (ads.length === 0) return null;

  const sendQuickEnquiry = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/agri-store/enquiries', {
        method: 'POST',
        body: {
          listingId: activeAd.listing_id,
          requiredQuantity: Number(qty || 1),
          messageText: msg || 'Interested in your product ad.',
        },
      });
      setSentNotice(`Enquiry #${res.enquiryId} sent to ${activeAd.seller_name}!`);
      setActiveAd(null);
      setMsg('');
    } catch (err) {
      alert(err.message);
    }
  };

  // Duplicate list to loop seamlessly right-to-left (gentle readable pace)
  const trackItems = [...ads, ...ads];
  const durationSec = Math.max(45, ads.length * 12);

  return (
    <section
      style={{
        marginTop: 14,
        marginBottom: 12,
        padding: 12,
        borderRadius: 14,
        background: 'linear-gradient(135deg, #fffbeb 0%, #f0fdf4 100%)',
        border: '1.5px solid #fde68a',
      }}
    >
      <style>{`
        @keyframes agriAdsScrollRTL {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .agri-ads-marquee-track {
          display: flex;
          gap: 14px;
          width: max-content;
          animation: agriAdsScrollRTL var(--ads-duration, 26s) linear infinite;
        }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Megaphone size={22} color="#b45309" />
          <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 800, color: '#14532d' }}>
            {titleOverride || (lang === 'te' ? 'విక్రేతల ప్రత్యేక ప్రకటనలు (Agri Input Ads)' : 'Featured Agri Input Seller Ads')}
          </h2>
        </div>
        <Link to="/agri-store" className="btn btn-secondary" style={{ minHeight: 36, padding: '4px 12px', fontSize: '0.86rem' }}>
          {lang === 'te' ? 'అన్నీ చూడండి →' : 'View Full Store →'}
        </Link>
      </div>

      {sentNotice && <div className="alert alert-success" style={{ marginBottom: 12 }}>{sentNotice}</div>}

      <div
        style={{ overflow: 'hidden', width: '100%' }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div
          className="agri-ads-marquee-track"
          style={{
            '--ads-duration': `${durationSec}s`,
            animationPlayState: paused || activeAd ? 'paused' : 'running',
          }}
        >
          {trackItems.map((p, idx) => (
            <div
              key={`${p.listing_id}-${idx}`}
              className="card"
              style={{
                width: 225,
                flexShrink: 0,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                background: '#fff',
                borderColor: '#d1fae5',
              }}
            >
              <div style={{ position: 'relative' }}>
                <img
                  src={p.primary_image_url || '/crops/cat-commercial.svg'}
                  alt={p.product_name_en}
                  onError={(e) => {
                    e.currentTarget.src = '/crops/cat-commercial.svg';
                  }}
                  style={{ width: '100%', height: 96, objectFit: 'cover', borderRadius: 8, background: 'var(--bg-mint)' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    background: '#b45309',
                    color: '#fff',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: 6,
                  }}
                >
                  <Tag size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                  AD • {pick(p.category_name_en, p.category_name_te)}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <strong style={{ fontSize: '1.02rem', color: 'var(--text-primary)' }}>
                  {pick(p.product_name_en, p.product_name_te)}
                </strong>
                <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                  <CheckCircle2 size={11} /> Verified
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--green-primary)' }}>
                  ₹{Number(p.selling_price).toLocaleString('en-IN')}
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}> / {p.pack_size}</span>
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: p.available_stock > 0 ? '#15803d' : '#dc2626' }}>
                  Stock: {p.available_stock}
                </span>
              </div>

              <ProductSpecs p={p} />

              {p.description_text && (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{p.description_text}</div>
              )}

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: 6 }}>
                <Store size={12} style={{ verticalAlign: 'middle' }} /> <strong>{p.seller_name}</strong> ({p.mandal_name_en}, {p.district_name_en})
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button type="button" onClick={() => setActiveAd(p)} className="btn btn-primary" style={{ flex: 1, minHeight: 36, padding: '5px 10px', fontSize: '0.85rem' }}>
                  {lang === 'te' ? 'పూర్తి వివరాలు & ఆర్డర్' : 'View Ad & Enquire'}
                </button>
                <a href={`tel:${p.seller_mobile}`} className="btn btn-secondary" style={{ minHeight: 36, padding: '5px 10px' }} title={`Call ${p.seller_mobile}`}>
                  <Phone size={15} />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full Sponsored Ad Modal */}
      {activeAd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 16 }}>
          <div className="card" style={{ maxWidth: 640, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>{pick(activeAd.product_name_en, activeAd.product_name_te)}</h2>
              <button type="button" onClick={() => setActiveAd(null)} className="btn btn-outline" style={{ minHeight: 34, padding: 6 }}><X size={18} /></button>
            </div>
            <img
              src={activeAd.primary_image_url || '/crops/cat-commercial.svg'}
              alt={activeAd.product_name_en}
              onError={(e) => {
                e.currentTarget.src = '/crops/cat-commercial.svg';
              }}
              style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 12, marginBottom: 10 }}
            />
            {activeAd.images?.length > 1 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                {activeAd.images.map((imgUrl, idx) => (
                  <img key={idx} src={imgUrl} alt="" style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 8 }} />
                ))}
              </div>
            )}
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-primary)' }}>
              ₹{Number(activeAd.selling_price).toLocaleString('en-IN')} / {activeAd.pack_size}
            </div>
            <ProductSpecs p={activeAd} />
            {activeAd.registered_uses && <p><strong>Registered Uses:</strong> {activeAd.registered_uses}</p>}
            {activeAd.approved_label_info && <div className="alert alert-info">{activeAd.approved_label_info}</div>}
            {activeAd.description_text && <p>{activeAd.description_text}</p>}

            <div className="card" style={{ background: 'var(--bg-mint)', margin: '10px 0' }}>
              <strong>{activeAd.seller_name}</strong> ({activeAd.owner_name})
              <div style={{ fontSize: '0.88rem' }}><MapPin size={13} /> {activeAd.shop_address}, {activeAd.mandal_name_en}, {activeAd.district_name_en}</div>
              <a href={`tel:${activeAd.seller_mobile}`} style={{ fontWeight: 800, color: 'var(--green-primary)' }}>📞 {activeAd.seller_mobile}</a>
            </div>

            {user ? (
              <form onSubmit={sendQuickEnquiry}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">Quantity Needed</label>
                    <input type="number" min="1" className="input-control" value={qty} onChange={(e) => setQty(e.target.value)} required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Note to Seller</label>
                    <input className="input-control" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ask about availability or delivery" />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={16} /> Send Enquiry to Seller
                </button>
              </form>
            ) : (
              <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>Login to Send Enquiry</Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
