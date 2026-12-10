import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Check,
  Edit3,
  IndianRupee,
  PhoneCall,
  PlusCircle,
  ShieldCheck,
  Tractor,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

const STATUS_STYLE = {
  REQUESTED: { bg: '#fef3c7', color: '#92400e' },
  ACCEPTED: { bg: '#dbeafe', color: '#1e40af' },
  CONFIRMED: { bg: '#dcfce7', color: '#166534' },
  IN_PROGRESS: { bg: '#ede9fe', color: '#5b21b6' },
  COMPLETED: { bg: '#ecfdf5', color: '#065f46' },
  REJECTED: { bg: '#fee2e2', color: '#991b1b' },
  CANCELLED: { bg: '#f1f5f9', color: '#475569' },
  EXPIRED: { bg: '#f3f4f6', color: '#6b7280' },
  DISPUTED: { bg: '#fef2f2', color: '#b91c1c' },
};

export default function EquipmentOwnerDashboardPage() {
  const { lang } = useLanguage();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('BOOKINGS'); // BOOKINGS | EQUIPMENT | HISTORY
  const [availabilityModal, setAvailabilityModal] = useState(null);
  const [blockDateInput, setBlockDateInput] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    apiRequest('/equipment-rental/owner/dashboard')
      .then(setData)
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const updateBookingStatus = async (bookingId, status, paymentStatus = undefined) => {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/equipment-rental/owner/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: { status, paymentStatus },
      });
      setMsg(`Booking updated to ${status}`);
      load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const toggleEquipmentStatus = async (eqId, currentStatus) => {
    const next = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await apiRequest(`/equipment-rental/owner/equipment/${eqId}/status`, {
        method: 'PATCH',
        body: { listingStatus: next },
      });
      setMsg(`Equipment #${eqId} is now ${next}`);
      load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const saveAvailability = async (e) => {
    e.preventDefault();
    if (!availabilityModal) return;
    try {
      await apiRequest(`/equipment-rental/owner/equipment/${availabilityModal.equipment_id}/availability`, {
        method: 'PATCH',
        body: {
          availableFromDate: availabilityModal.available_from_date,
          availableToDate: availabilityModal.available_to_date,
          blockedDates: availabilityModal.blocked_dates || [],
        },
      });
      setMsg(`Availability updated for ${availabilityModal.equipment_name}`);
      setAvailabilityModal(null);
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  if (!data) return <div className="container" style={{ padding: 32 }}>Loading Owner Rental Dashboard...</div>;

  const { kpis, equipment, bookings } = data;
  const activeQueue = bookings.filter((b) => ['REQUESTED', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'DISPUTED'].includes(b.booking_status));
  const historyQueue = bookings.filter((b) => ['COMPLETED', 'REJECTED', 'CANCELLED', 'EXPIRED'].includes(b.booking_status));

  return (
    <div className="container" style={{ padding: '20px 16px 60px' }}>
      {/* Header */}
      <div className="card" style={{ marginBottom: 18, background: 'linear-gradient(125deg, #0d3b20 0%, #166534 100%)', color: '#fff', padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900 }}>
              🚜 {lang === 'te' ? 'యంత్ర యజమాని అద్దె డాష్‌బోర్డ్' : 'Equipment Owner Rental Dashboard'}
            </h1>
            <div style={{ opacity: 0.9, fontSize: '0.92rem', marginTop: 4 }}>
              Manage machinery fleet, availability dates, booking approvals, and rental earnings
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/equipment-rental/list" className="btn" style={{ background: '#fde047', color: '#111827', fontWeight: 800 }}>
              <PlusCircle size={17} />
              <span>Add Equipment</span>
            </Link>
            <Link to="/equipment-rental" className="btn" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
              Marketplace
            </Link>
          </div>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {/* KPI Metrics */}
      <div className="grid-4" style={{ gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Total Equipment Listed', val: kpis.totalEquipment, color: '#0f172a' },
          { label: 'Active Listings', val: kpis.activeListings, color: '#15803d' },
          { label: 'Pending Booking Requests', val: kpis.pendingRequests, color: '#d97706' },
          { label: 'Confirmed Bookings', val: kpis.confirmedBookings, color: '#0369a1' },
          { label: 'Ongoing Rentals', val: kpis.ongoingRentals, color: '#6d28d9' },
          { label: 'Completed Rentals', val: kpis.completedRentals, color: '#047857' },
          { label: 'Rental Earnings', val: `₹${Number(kpis.rentalEarnings || 0).toLocaleString()}`, color: '#15803d' },
        ].map((k) => (
          <div key={k.label} className="card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{k.label}</div>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: k.color, marginTop: 4 }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setTab('BOOKINGS')} className={`btn ${tab === 'BOOKINGS' ? 'btn-primary' : 'btn-outline'}`}>
          Active Booking Requests ({activeQueue.length})
        </button>
        <button type="button" onClick={() => setTab('EQUIPMENT')} className={`btn ${tab === 'EQUIPMENT' ? 'btn-primary' : 'btn-outline'}`}>
          My Machinery Fleet ({equipment.length})
        </button>
        <button type="button" onClick={() => setTab('HISTORY')} className={`btn ${tab === 'HISTORY' ? 'btn-primary' : 'btn-outline'}`}>
          Rental History ({historyQueue.length})
        </button>
      </div>

      {/* BOOKINGS TAB */}
      {tab === 'BOOKINGS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activeQueue.length === 0 ? (
            <div className="card">No active or pending rental requests right now.</div>
          ) : (
            activeQueue.map((b) => {
              const st = STATUS_STYLE[b.booking_status] || STATUS_STYLE.REQUESTED;
              return (
                <div key={b.booking_id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1.05rem' }}>{b.booking_code}</strong>
                        <span className="badge" style={{ background: st.bg, color: st.color }}>{b.booking_status}</span>
                        <span className="badge badge-blue">Payment: {b.payment_status}</span>
                      </div>
                      <h3 style={{ margin: '6px 0 4px' }}>{b.equipment_name} ({b.brand} {b.model})</h3>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        <strong>Renter:</strong> {b.renter_name} (📞 {b.renter_mobile}) • <strong>Farm:</strong> {b.farm_location}
                      </div>
                      <div style={{ fontSize: '0.9rem', marginTop: 4 }}>
                        <strong>Schedule:</strong> {b.rental_date} | {b.start_time}–{b.end_time} ({b.duration_value} {b.duration_unit})
                        {b.required_service && ` • Service: ${b.required_service}`}
                      </div>
                      <div style={{ fontSize: '0.88rem', marginTop: 4, color: '#334155' }}>
                        <strong>Rent:</strong> ₹{Number(b.total_rental_charges).toLocaleString()} (Base ₹{b.base_rental_amount} + Op ₹{b.operator_charge_amount} + Transport ₹{b.transport_charge_amount})
                        {' • '}
                        <strong>Refundable Deposit:</strong> ₹{Number(b.security_deposit_amount).toLocaleString()}
                      </div>
                      {b.additional_instructions && (
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: 4 }}>Note: "{b.additional_instructions}"</div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 210 }}>
                      <a href={`tel:${b.renter_mobile}`} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                        <PhoneCall size={14} /> Call Farmer
                      </a>

                      {b.booking_status === 'REQUESTED' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'ACCEPTED')} className="btn btn-primary" style={{ flex: 1, minHeight: 38, fontSize: '0.84rem' }}>
                            Accept
                          </button>
                          <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'REJECTED')} className="btn btn-outline" style={{ flex: 1, minHeight: 38, fontSize: '0.84rem', color: '#dc2626' }}>
                            Reject
                          </button>
                        </div>
                      )}

                      {b.booking_status === 'ACCEPTED' && (
                        <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'CONFIRMED')} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
                          Confirm Slot
                        </button>
                      )}

                      {b.booking_status === 'CONFIRMED' && (
                        <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'IN_PROGRESS')} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
                          Start / Mark Handover
                        </button>
                      )}

                      {b.booking_status === 'IN_PROGRESS' && (
                        <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'COMPLETED', 'PAID')} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
                          Complete & Mark Paid
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MY EQUIPMENT TAB */}
      {tab === 'EQUIPMENT' && (
        <div className="grid-3" style={{ gap: 16 }}>
          {equipment.map((eq) => (
            <div key={eq.equipment_id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <img src={eq.primary_photo_url || eq.category_image_url} alt={eq.equipment_name} style={{ width: '100%', height: 150, objectFit: 'cover' }} />
              <div style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className={`badge ${eq.listing_status === 'ACTIVE' ? 'badge-green' : 'badge-amber'}`}>{eq.listing_status}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{eq.category_name_en}</span>
                </div>
                <h3 style={{ margin: '4px 0' }}>{eq.equipment_name}</h3>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{eq.brand} • {eq.model} • {eq.capacity_hp}</div>
                <div style={{ fontWeight: 800, color: '#15803d', marginTop: 6 }}>
                  {eq.rate_per_hour ? `₹${eq.rate_per_hour}/hr ` : ''}
                  {eq.rate_per_day ? `• ₹${eq.rate_per_day}/day ` : ''}
                  {eq.rate_per_acre ? `• ₹${eq.rate_per_acre}/acre` : ''}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 6 }}>
                  Available: {eq.available_from_date || 'Open'} to {eq.available_to_date || 'Open'}
                  {Array.isArray(eq.blocked_dates) && eq.blocked_dates.length > 0 && ` • ${eq.blocked_dates.length} blocked dates`}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  <Link to={`/equipment-rental/edit/${eq.equipment_id}`} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem' }}>
                    <Edit3 size={14} /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAvailabilityModal({ ...eq })}
                    className="btn btn-secondary"
                    style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem' }}
                  >
                    <Calendar size={14} /> Availability
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleEquipmentStatus(eq.equipment_id, eq.listing_status)}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem', color: eq.listing_status === 'ACTIVE' ? '#b45309' : '#15803d' }}
                  >
                    {eq.listing_status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* HISTORY TAB */}
      {tab === 'HISTORY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {historyQueue.length === 0 ? (
            <div className="card">No completed or past rental history yet.</div>
          ) : (
            historyQueue.map((b) => {
              const st = STATUS_STYLE[b.booking_status] || STATUS_STYLE.CANCELLED;
              return (
                <div key={b.booking_id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <strong>{b.booking_code}</strong> • {b.equipment_name} — <span className="badge" style={{ background: st.bg, color: st.color }}>{b.booking_status}</span>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        Farmer: {b.renter_name} ({b.renter_mobile}) • {b.rental_date} ({b.duration_value} {b.duration_unit})
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 900, color: '#15803d', fontSize: '1.05rem' }}>₹{Number(b.total_rental_charges).toLocaleString()}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Payment: {b.payment_status}</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* AVAILABILITY MODAL */}
      {availabilityModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={saveAvailability} className="card" style={{ maxWidth: 480, width: '100%' }}>
            <h3 style={{ marginTop: 0 }}>Update Availability – {availabilityModal.equipment_name}</h3>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="input-group">
                <label className="input-label">Available From</label>
                <input type="date" className="input-control" value={availabilityModal.available_from_date || ''} onChange={(e) => setAvailabilityModal((p) => ({ ...p, available_from_date: e.target.value }))} />
              </div>
              <div className="input-group">
                <label className="input-label">Available Until</label>
                <input type="date" className="input-control" value={availabilityModal.available_to_date || ''} onChange={(e) => setAvailabilityModal((p) => ({ ...p, available_to_date: e.target.value }))} />
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Block Specific Date</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="date" className="input-control" value={blockDateInput} onChange={(e) => setBlockDateInput(e.target.value)} />
                <button
                  type="button"
                  onClick={() => {
                    if (blockDateInput) {
                      setAvailabilityModal((p) => ({ ...p, blocked_dates: Array.from(new Set([...(p.blocked_dates || []), blockDateInput])).sort() }));
                      setBlockDateInput('');
                    }
                  }}
                  className="btn btn-secondary"
                >
                  Block
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {(availabilityModal.blocked_dates || []).map((d) => (
                  <span key={d} className="badge badge-amber" style={{ gap: 6 }}>
                    {d}
                    <button type="button" onClick={() => setAvailabilityModal((p) => ({ ...p, blocked_dates: p.blocked_dates.filter((x) => x !== d) }))} style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 900 }}>×</button>
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setAvailabilityModal(null)} className="btn btn-outline">Cancel</button>
              <button type="submit" className="btn btn-primary">Save Availability</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
