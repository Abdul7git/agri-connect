import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MessageCircle, PhoneCall, Star, Tractor, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

const FILTER_TABS = [
  { id: 'ALL', en: 'All Rentals', te: 'అన్ని అద్దెలు', hi: 'सभी किराए' },
  { id: 'REQUESTED', en: 'Requested', te: 'అభ్యర్థించినవి', hi: 'अनुरोधित' },
  { id: 'ACCEPTED', en: 'Accepted', te: 'ఆమోదించినవి', hi: 'स्वीकृत' },
  { id: 'CONFIRMED', en: 'Confirmed', te: 'నిర్ధారించినవి', hi: 'पुष्ट' },
  { id: 'IN_PROGRESS', en: 'Active', te: 'ప్రగతిలో ఉన్నవి', hi: 'चालू' },
  { id: 'COMPLETED', en: 'Completed', te: 'పూర్తయినవి', hi: 'पूर्ण' },
  { id: 'CANCELLED', en: 'Cancelled / Closed', te: 'రద్దు / ముగిసినవి', hi: 'रद्द / बंद' },
];

export default function FarmerRentalsDashboardPage() {
  const { pick } = useLanguage();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [reviewModal, setReviewModal] = useState(null); // booking object
  const [ratingForm, setRatingForm] = useState({ rating: 5, ownerRating: 5, reviewText: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    apiRequest('/equipment-rental/my-bookings')
      .then(setData)
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const runAction = async (bookingId, action, extra = {}) => {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/equipment-rental/bookings/${bookingId}/action`, {
        method: 'PATCH',
        body: { action, ...extra },
      });
      setMsg(
        pick(
          `Booking updated (${action.replace('_', ' ').toLowerCase()})`,
          'బుకింగ్ నవీకరించబడింది',
          'बुकिंग अपडेट की गई'
        )
      );
      load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    try {
      await apiRequest(`/equipment-rental/bookings/${reviewModal.booking_id}/review`, {
        method: 'POST',
        body: ratingForm,
      });
      setMsg(pick('Rating & review submitted!', 'రేటింగ్ & సమీక్ష సమర్పించబడింది!', 'रेटिंग और समीक्षा सबमिट की गई!'));
      setReviewModal(null);
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  if (!data) return <div className="container" style={{ padding: 32 }}>{pick('Loading your machinery bookings...', 'మీ యంత్ర బుకింగ్‌లు లోడ్ అవుతున్నాయి...', 'आपकी यंत्र बुकिंग लोड हो रही हैं...')}</div>;

  const { kpis, bookings } = data;
  const visible = bookings.filter((b) => {
    if (filter === 'ALL') return true;
    if (filter === 'CANCELLED') return ['CANCELLED', 'REJECTED', 'EXPIRED', 'DISPUTED'].includes(b.booking_status);
    return b.booking_status === filter;
  });

  return (
    <div className="container" style={{ padding: '20px 16px 60px' }}>
      <div className="card" style={{ marginBottom: 18, background: 'linear-gradient(125deg, #14532d 0%, #15803d 100%)', color: '#fff', padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900 }}>
              📅 {pick('Farmer Rental Bookings Dashboard', 'నా యంత్ర అద్దె బుకింగ్‌లు', 'किसान किराया बुकिंग डैशबोर्ड')}
            </h1>
            <div style={{ opacity: 0.9, fontSize: '0.92rem', marginTop: 4 }}>
              {pick(
                'Track requests, confirm handover & return, contact owners, and rate completed rentals',
                'అభ్యర్థనలను ట్రాక్ చేయండి, అప్పగింత & తిరిగి ఇవ్వడం నిర్ధారించండి, యజమానులను సంప్రదించండి మరియు రేటింగ్ ఇవ్వండి',
                'अनुरोध ट्रैक करें, हैंडओवर और वापसी की पुष्टि करें, मालिकों से संपर्क करें और पूर्ण किराए को रेट करें'
              )}
            </div>
          </div>
          <Link to="/equipment-rental" className="btn" style={{ background: '#ffffff', color: '#14532d', fontWeight: 800 }}>
            <Tractor size={17} /> {pick('Browse Equipment', 'యంత్రాలను చూడండి', 'यंत्र देखें')}
          </Link>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {/* Summary Counts */}
      <div className="grid-4" style={{ gap: 10, marginBottom: 16 }}>
        {[
          { label: pick('Requested', 'అభ్యర్థించినవి', 'अनुरोधित'), val: kpis.requested, color: '#d97706' },
          { label: pick('Accepted', 'ఆమోదించినవి', 'स्वीकृत'), val: kpis.accepted, color: '#1d4ed8' },
          { label: pick('Confirmed & Active', 'నిర్ధారించిన & క్రియాశీల', 'पुष्ट और सक्रिय'), val: kpis.confirmed + kpis.active, color: '#15803d' },
          { label: pick('Completed', 'పూర్తయినవి', 'पूर्ण'), val: kpis.completed, color: '#065f46' },
        ].map((k) => (
          <div key={k.label} className="card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{k.label}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: k.color }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {FILTER_TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setFilter(t.id)} className={`btn ${filter === t.id ? 'btn-primary' : 'btn-outline'}`} style={{ minHeight: 36, padding: '6px 14px', fontSize: '0.84rem' }}>
            {pick(t.en, t.te, t.hi)}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {visible.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 32 }}>
            <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>{pick('No bookings in this status.', 'ఈ స్థితిలో బుకింగ్‌లు లేవు.', 'इस स्थिति में कोई बुकिंग नहीं है।')}</p>
            <Link to="/equipment-rental" className="btn btn-primary">{pick('Explore Farm Equipment', 'వ్యవసాయ యంత్రాలను చూడండి', 'कृषि यंत्र खोजें')}</Link>
          </div>
        ) : (
          visible.map((b) => (
            <div key={b.booking_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  <img
                    src={b.equipment_photo || b.category_image_url}
                    alt={b.equipment_name}
                    style={{ width: 112, height: 84, objectFit: 'cover', borderRadius: 12, background: '#f1f5f9' }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong>{b.booking_code}</strong>
                      <span className={`badge ${b.booking_status === 'COMPLETED' ? 'badge-green' : b.booking_status === 'DISPUTED' || b.booking_status === 'REJECTED' ? 'badge-amber' : 'badge-blue'}`}>
                        {b.booking_status}
                      </span>
                    </div>
                    <Link to={`/equipment-rental/${b.equipment_id}`} style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', display: 'block', marginTop: 4 }}>
                      {b.equipment_name} ({b.brand} {b.model})
                    </Link>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      {pick('Owner', 'యజమాని', 'मालिक')}: <strong>{b.owner_name}</strong> • {pick('Date', 'తేదీ', 'तारीख')}: <strong>{b.rental_date}</strong> ({b.start_time}–{b.end_time}, {b.duration_value} {b.duration_unit})
                    </div>
                    <div style={{ fontSize: '0.88rem', marginTop: 4 }}>
                      {pick('Rental Charges', 'అద్దె ఛార్జీలు', 'किराया शुल्क')}: <strong>₹{Number(b.total_rental_charges).toLocaleString()}</strong> • {pick('Refundable Security Deposit', 'తిరిగి ఇచ్చే డిపాజిట్', 'वापसी योग्य सुरक्षा जमा')}: <strong>₹{Number(b.security_deposit_amount).toLocaleString()}</strong>
                    </div>
                    {b.my_rating && (
                      <div style={{ marginTop: 6, color: '#b45309', fontWeight: 700, fontSize: '0.86rem' }}>
                        {pick('Your Review', 'మీ సమీక్ష', 'आपकी समीक्षा')}: ★ {b.my_rating}/5 — "{b.my_review_text}"
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 205 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a href={`tel:${b.owner_mobile}`} className="btn btn-outline" style={{ flex: 1, minHeight: 36, fontSize: '0.82rem' }}>
                      <PhoneCall size={14} /> {pick('Call', 'కాల్', 'कॉल')}
                    </a>
                    <a href={`https://wa.me/91${b.owner_mobile}`} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ flex: 1, minHeight: 36, fontSize: '0.82rem' }}>
                      <MessageCircle size={14} /> {pick('WhatsApp', 'వాట్సాప్', 'व्हाट्सएप')}
                    </a>
                  </div>

                  {b.booking_status === 'ACCEPTED' && (
                    <button type="button" onClick={() => runAction(b.booking_id, 'CONFIRM_BOOKING')} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                      {pick('Confirm Booking', 'బుకింగ్ నిర్ధారించండి', 'बुकिंग की पुष्टि करें')}
                    </button>
                  )}

                  {b.booking_status === 'CONFIRMED' && (
                    <button type="button" onClick={() => runAction(b.booking_id, 'CONFIRM_HANDOVER')} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                      {pick('Confirm Equipment Handover', 'యంత్ర అప్పగింతను నిర్ధారించండి', 'यंत्र प्राप्ति की पुष्टि करें')}
                    </button>
                  )}

                  {b.booking_status === 'IN_PROGRESS' && (
                    <button type="button" onClick={() => runAction(b.booking_id, 'CONFIRM_RETURN')} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                      {pick('Confirm Return & Complete', 'తిరిగి ఇవ్వడం నిర్ధారించండి', 'वापसी की पुष्टि करें व पूर्ण करें')}
                    </button>
                  )}

                  {['REQUESTED', 'ACCEPTED', 'CONFIRMED'].includes(b.booking_status) && (
                    <button
                      type="button"
                      onClick={() => runAction(b.booking_id, 'CANCEL', { cancellationReason: 'Plan changed by farmer' })}
                      className="btn btn-outline"
                      style={{ minHeight: 34, fontSize: '0.82rem', color: '#dc2626' }}
                    >
                      {pick('Cancel Booking', 'బుకింగ్ రద్దు చేయండి', 'बुकिंग रद्द करें')}
                    </button>
                  )}

                  {['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.booking_status) && (
                    <button
                      type="button"
                      onClick={() => runAction(b.booking_id, 'DISPUTE', { disputeReason: 'Issue reported by farmer' })}
                      className="btn btn-outline"
                      style={{ minHeight: 34, fontSize: '0.82rem', color: '#b45309' }}
                    >
                      <AlertTriangle size={14} /> {pick('Report Dispute', 'సమస్యను నివేదించండి', 'विवाद दर्ज करें')}
                    </button>
                  )}

                  {b.booking_status === 'COMPLETED' && !b.review_id && (
                    <button
                      type="button"
                      onClick={() => { setReviewModal(b); setRatingForm({ rating: 5, ownerRating: 5, reviewText: '' }); }}
                      className="btn btn-primary"
                      style={{ minHeight: 36, fontSize: '0.84rem' }}
                    >
                      <Star size={14} /> {pick('Rate & Review', 'రేటింగ్ & సమీక్ష ఇవ్వండి', 'रेटिंग और समीक्षा दें')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* REVIEW MODAL */}
      {reviewModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={handleSubmitReview} className="card" style={{ maxWidth: 460, width: '100%' }}>
            <h3 style={{ marginTop: 0 }}>{pick('Rate & Review', 'రేటింగ్ & సమీక్ష', 'रेटिंग और समीक्षा')} – {reviewModal.equipment_name}</h3>
            <div className="input-group">
              <label className="input-label">{pick('Equipment Rating (1–5)', 'యంత్ర రేటింగ్ (1–5)', 'यंत्र रेटिंग (1–5)')}</label>
              <select className="input-control" value={ratingForm.rating} onChange={(e) => setRatingForm((p) => ({ ...p, rating: Number(e.target.value) }))}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n} / 5)</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Owner & Operator Rating (1–5)', 'యజమాని & ఆపరేటర్ రేటింగ్ (1–5)', 'मालिक और ऑपरेटर रेटिंग (1–5)')}</label>
              <select className="input-control" value={ratingForm.ownerRating} onChange={(e) => setRatingForm((p) => ({ ...p, ownerRating: Number(e.target.value) }))}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n} / 5)</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Review Comments', 'సమీక్ష వ్యాఖ్యలు', 'समीक्षा टिप्पणी')}</label>
              <textarea rows={3} className="input-control" value={ratingForm.reviewText} onChange={(e) => setRatingForm((p) => ({ ...p, reviewText: e.target.value }))} placeholder={pick('Share machine condition, mileage, punctuality...', 'యంత్ర స్థితి, మైలేజ్, సమయపాలన గురించి రాయండి...', 'मशीन की स्थिति, माइलेज, समय की पाबंदी साझा करें...')} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setReviewModal(null)} className="btn btn-outline">{pick('Close', 'మూసివేయండి', 'बंद करें')}</button>
              <button type="submit" className="btn btn-primary">{pick('Submit Review', 'సమీక్షను సమర్పించండి', 'समीक्षा सबमिट करें')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
