import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MessageCircle, PhoneCall, Star, Tractor, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

const FILTER_TABS = [
  { id: 'ALL', label: 'All Rentals' },
  { id: 'REQUESTED', label: 'Requested' },
  { id: 'ACCEPTED', label: 'Accepted' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'IN_PROGRESS', label: 'Active' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled / Closed' },
];

export default function FarmerRentalsDashboardPage() {
  const { lang } = useLanguage();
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
      setMsg(`Booking updated (${action.replace('_', ' ').toLowerCase()})`);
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
      setMsg('Rating & review submitted!');
      setReviewModal(null);
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  if (!data) return <div className="container" style={{ padding: 32 }}>Loading your machinery bookings...</div>;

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
              📅 {lang === 'te' ? 'నా యంత్ర అద్దె బుకింగ్‌లు' : 'Farmer Rental Bookings Dashboard'}
            </h1>
            <div style={{ opacity: 0.9, fontSize: '0.92rem', marginTop: 4 }}>
              Track requests, confirm handover & return, contact owners, and rate completed rentals
            </div>
          </div>
          <Link to="/equipment-rental" className="btn" style={{ background: '#ffffff', color: '#14532d', fontWeight: 800 }}>
            <Tractor size={17} /> Browse Equipment
          </Link>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {/* Summary Counts */}
      <div className="grid-4" style={{ gap: 10, marginBottom: 16 }}>
        {[
          { label: 'Requested', val: kpis.requested, color: '#d97706' },
          { label: 'Accepted', val: kpis.accepted, color: '#1d4ed8' },
          { label: 'Confirmed & Active', val: kpis.confirmed + kpis.active, color: '#15803d' },
          { label: 'Completed', val: kpis.completed, color: '#065f46' },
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
            {t.label}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {visible.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 32 }}>
            <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>No bookings in this status.</p>
            <Link to="/equipment-rental" className="btn btn-primary">Explore Farm Equipment</Link>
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
                      Owner: <strong>{b.owner_name}</strong> • Date: <strong>{b.rental_date}</strong> ({b.start_time}–{b.end_time}, {b.duration_value} {b.duration_unit})
                    </div>
                    <div style={{ fontSize: '0.88rem', marginTop: 4 }}>
                      Rental Charges: <strong>₹{Number(b.total_rental_charges).toLocaleString()}</strong> • Refundable Security Deposit: <strong>₹{Number(b.security_deposit_amount).toLocaleString()}</strong>
                    </div>
                    {b.my_rating && (
                      <div style={{ marginTop: 6, color: '#b45309', fontWeight: 700, fontSize: '0.86rem' }}>
                        Your Review: ★ {b.my_rating}/5 — "{b.my_review_text}"
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 205 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a href={`tel:${b.owner_mobile}`} className="btn btn-outline" style={{ flex: 1, minHeight: 36, fontSize: '0.82rem' }}>
                      <PhoneCall size={14} /> Call
                    </a>
                    <a href={`https://wa.me/91${b.owner_mobile}`} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ flex: 1, minHeight: 36, fontSize: '0.82rem' }}>
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                  </div>

                  {b.booking_status === 'ACCEPTED' && (
                    <button type="button" onClick={() => runAction(b.booking_id, 'CONFIRM_BOOKING')} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                      Confirm Booking
                    </button>
                  )}

                  {b.booking_status === 'CONFIRMED' && (
                    <button type="button" onClick={() => runAction(b.booking_id, 'CONFIRM_HANDOVER')} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                      Confirm Equipment Handover
                    </button>
                  )}

                  {b.booking_status === 'IN_PROGRESS' && (
                    <button type="button" onClick={() => runAction(b.booking_id, 'CONFIRM_RETURN')} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                      Confirm Return & Complete
                    </button>
                  )}

                  {['REQUESTED', 'ACCEPTED', 'CONFIRMED'].includes(b.booking_status) && (
                    <button
                      type="button"
                      onClick={() => runAction(b.booking_id, 'CANCEL', { cancellationReason: 'Plan changed by farmer' })}
                      className="btn btn-outline"
                      style={{ minHeight: 34, fontSize: '0.82rem', color: '#dc2626' }}
                    >
                      Cancel Booking
                    </button>
                  )}

                  {['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.booking_status) && (
                    <button
                      type="button"
                      onClick={() => runAction(b.booking_id, 'DISPUTE', { disputeReason: 'Issue reported by farmer' })}
                      className="btn btn-outline"
                      style={{ minHeight: 34, fontSize: '0.82rem', color: '#b45309' }}
                    >
                      <AlertTriangle size={14} /> Report Dispute
                    </button>
                  )}

                  {b.booking_status === 'COMPLETED' && !b.review_id && (
                    <button
                      type="button"
                      onClick={() => { setReviewModal(b); setRatingForm({ rating: 5, ownerRating: 5, reviewText: '' }); }}
                      className="btn btn-primary"
                      style={{ minHeight: 36, fontSize: '0.84rem' }}
                    >
                      <Star size={14} /> Rate & Review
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
            <h3 style={{ marginTop: 0 }}>Rate & Review – {reviewModal.equipment_name}</h3>
            <div className="input-group">
              <label className="input-label">Equipment Rating (1–5)</label>
              <select className="input-control" value={ratingForm.rating} onChange={(e) => setRatingForm((p) => ({ ...p, rating: Number(e.target.value) }))}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n} / 5)</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Owner & Operator Rating (1–5)</label>
              <select className="input-control" value={ratingForm.ownerRating} onChange={(e) => setRatingForm((p) => ({ ...p, ownerRating: Number(e.target.value) }))}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n} / 5)</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Review Comments</label>
              <textarea rows={3} className="input-control" value={ratingForm.reviewText} onChange={(e) => setRatingForm((p) => ({ ...p, reviewText: e.target.value }))} placeholder="Share machine condition, mileage, punctuality..." />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setReviewModal(null)} className="btn btn-outline">Close</button>
              <button type="submit" className="btn btn-primary">Submit Review</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
