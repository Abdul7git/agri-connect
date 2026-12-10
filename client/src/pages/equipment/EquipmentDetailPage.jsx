import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Fuel,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  Star,
  Tractor,
  Truck,
  UserCheck,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import MapLocationPicker from '../../components/MapLocationPicker';

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { lang } = useLanguage();
  const { user, farmerProfile } = useAuth();
  const { districts, mandals, villages } = useMasterData();
  const navigate = useNavigate();
  const bookingSectionRef = useRef(null);

  const [equipment, setEquipment] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [activeImg, setActiveImg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking form state
  const [rentalDate, setRentalDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('12:00');
  const [durationValue, setDurationValue] = useState('4');
  const [durationUnit, setDurationUnit] = useState('HOUR');
  const [districtId, setDistrictId] = useState('');
  const [mandalId, setMandalId] = useState('');
  const [villageId, setVillageId] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [requiredService, setRequiredService] = useState('');
  const [operatorRequired, setOperatorRequired] = useState(true);
  const [transportRequired, setTransportRequired] = useState(false);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/equipment-rental/listings/${id}`)
      .then((d) => {
        const eq = d.equipment;
        setEquipment(eq);
        setReviews(d.reviews || []);
        setBookedSlots(d.bookedSlots || []);
        setActiveImg(eq?.primary_photo_url || eq?.category_image_url || '');
        if (eq) {
          setDurationUnit(eq.primary_pricing_unit || 'HOUR');
          setDurationValue(String(eq.min_rental_duration || 1));
          setOperatorRequired(Number(eq.operator_available) === 1);
          setTransportRequired(Number(eq.delivery_available) === 1);
          setDistrictId(String(farmerProfile?.district_id || eq.district_id || ''));
          setMandalId(String(farmerProfile?.mandal_id || eq.mandal_id || ''));
          setVillageId(String(farmerProfile?.village_id || eq.village_id || ''));
          setFarmLocation(farmerProfile ? `${farmerProfile.village_name_en || ''}, ${farmerProfile.mandal_name_en || ''}` : '');
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (searchParams.get('book') === '1' && bookingSectionRef.current) {
      setTimeout(() => bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
    }
  }, [equipment, searchParams]);

  const filteredMandals = useMemo(
    () => mandals.filter((m) => String(m.district_id) === String(districtId)),
    [mandals, districtId]
  );
  const filteredVillages = useMemo(
    () => villages.filter((v) => String(v.mandal_id) === String(mandalId)),
    [villages, mandalId]
  );

  const pricingUnitsAvailable = useMemo(() => {
    if (!equipment) return [];
    const list = [];
    if (Number(equipment.rate_per_hour) > 0) list.push({ unit: 'HOUR', label: 'Per Hour', rate: Number(equipment.rate_per_hour) });
    if (Number(equipment.rate_per_day) > 0) list.push({ unit: 'DAY', label: 'Per Day', rate: Number(equipment.rate_per_day) });
    if (Number(equipment.rate_per_acre) > 0) list.push({ unit: 'ACRE', label: 'Per Acre', rate: Number(equipment.rate_per_acre) });
    if (Number(equipment.rate_per_operation) > 0) list.push({ unit: 'OPERATION', label: 'Per Operation', rate: Number(equipment.rate_per_operation) });
    return list;
  }, [equipment]);

  const costBreakdown = useMemo(() => {
    if (!equipment) return null;
    const rateMap = {
      HOUR: equipment.rate_per_hour,
      DAY: equipment.rate_per_day,
      ACRE: equipment.rate_per_acre,
      OPERATION: equipment.rate_per_operation,
    };
    const rate = Number(rateMap[durationUnit] || equipment.effective_price || 0);
    const dur = Math.max(0.5, Number(durationValue || 1));
    const base = Math.round(rate * dur * 100) / 100;
    const op = operatorRequired && Number(equipment.operator_available) === 1
      ? (durationUnit === 'HOUR' ? Math.round(Number(equipment.operator_charge || 0) * dur * 100) / 100 : Number(equipment.operator_charge || 0))
      : 0;
    const tr = transportRequired && Number(equipment.delivery_available) === 1 ? Number(equipment.transport_charge || 0) : 0;
    const totalRental = Math.round((base + op + tr) * 100) / 100;
    const deposit = Number(equipment.security_deposit || 0);
    return { rate, dur, base, op, tr, totalRental, deposit, grandTotal: Math.round((totalRental + deposit) * 100) / 100 };
  }, [equipment, durationUnit, durationValue, operatorRequired, transportRequired]);

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/equipment-rental/bookings', {
        method: 'POST',
        body: {
          equipmentId: equipment.equipment_id,
          rentalDate,
          startTime,
          endTime,
          durationValue: Number(durationValue),
          durationUnit,
          farmLocation,
          districtId: districtId ? Number(districtId) : null,
          mandalId: mandalId ? Number(mandalId) : null,
          villageId: villageId ? Number(villageId) : null,
          requiredService,
          operatorRequired,
          transportRequired,
          additionalInstructions,
        },
      });
      setBookingSuccess(res);
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="container" style={{ padding: 32 }}>Loading equipment details...</div>;
  if (error || !equipment) return <div className="container" style={{ padding: 32 }}><div className="alert alert-error">{error || 'Equipment not found'}</div></div>;

  const photos = (equipment.photos && equipment.photos.length > 0) ? equipment.photos : [{ media_id: 'cat', file_url: equipment.category_image_url }];
  const videos = (equipment.media || []).filter((m) => m.media_type === 'VIDEO');
  const waText = encodeURIComponent(`Namaskaram! I saw your ${equipment.equipment_name} (${equipment.brand} ${equipment.model}) on AgriConnect and want to discuss renting it.`);

  return (
    <div style={{ background: '#f6faf6', paddingBottom: 64 }}>
      <div className="container" style={{ paddingTop: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
          {/* LEFT COLUMN: GALLERY + SPECS + OWNER + REVIEWS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Image Gallery */}
            <div className="card" style={{ padding: 14 }}>
              <img
                src={activeImg || photos[0]?.file_url}
                alt={equipment.equipment_name}
                style={{ width: '100%', height: 340, objectFit: 'cover', borderRadius: 14, display: 'block', background: '#f1f5f9' }}
              />
              {photos.length > 1 && (
                <div style={{ display: 'flex', gap: 10, marginTop: 10, overflowX: 'auto' }}>
                  {photos.map((p) => (
                    <img
                      key={p.media_id}
                      src={p.file_url}
                      alt=""
                      onClick={() => setActiveImg(p.file_url)}
                      style={{
                        width: 84,
                        height: 62,
                        objectFit: 'cover',
                        borderRadius: 10,
                        cursor: 'pointer',
                        border: activeImg === p.file_url ? '2.5px solid #15803d' : '1px solid #cbd5e1',
                      }}
                    />
                  ))}
                </div>
              )}
              {videos.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>Working Demo Video</div>
                  <video controls src={videos[0].file_url} style={{ width: '100%', borderRadius: 12, maxHeight: 260, background: '#000' }} />
                </div>
              )}
            </div>

            {/* Equipment Details & Specs */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="badge badge-green">{lang === 'te' ? equipment.category_name_te : equipment.category_name_en}</span>
                  <h1 style={{ margin: '8px 0 4px', fontSize: '1.65rem', fontWeight: 900 }}>{equipment.equipment_name}</h1>
                  <div style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {equipment.brand} • {equipment.model} {equipment.manufacturing_year ? `• ${equipment.manufacturing_year}` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, color: '#b45309', fontSize: '1rem' }}>
                    <Star size={17} fill="#f59e0b" color="#f59e0b" />
                    <span>{Number(equipment.avg_rating || 0) > 0 ? Number(equipment.avg_rating).toFixed(1) : 'New'}</span>
                    <span style={{ color: '#64748b', fontSize: '0.85rem' }}>({equipment.reviews_count || 0} reviews)</span>
                  </div>
                </div>
              </div>

              <p style={{ marginTop: 14, lineHeight: 1.6, color: '#334155' }}>{equipment.description_text}</p>

              <div className="grid-3" style={{ gap: 10, marginTop: 14 }}>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>Horsepower / Capacity</div><strong>{equipment.capacity_hp}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>Condition</div><strong>{equipment.condition_status}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>Fuel Policy</div><strong>{equipment.fuel_policy}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>Operator</div><strong>{Number(equipment.operator_available) === 1 ? `Yes (+₹${equipment.operator_charge || 0})` : 'Self-drive only'}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>Delivery / Transport</div><strong>{Number(equipment.delivery_available) === 1 ? `Yes (₹${equipment.transport_charge || 0})` : 'Farm Pickup Only'}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>Security Deposit</div><strong>₹{Number(equipment.security_deposit || 0).toLocaleString()} (Refundable)</strong></div>
              </div>

              {/* Rental Price Options */}
              <h3 style={{ marginTop: 18, marginBottom: 8 }}>Rental Pricing Options</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {pricingUnitsAvailable.map((p) => (
                  <div key={p.unit} className="card" style={{ padding: '10px 14px', background: '#ecfdf5', borderColor: '#86efac', minWidth: 120 }}>
                    <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 700 }}>{p.label}</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#14532d' }}>₹{p.rate.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Owner Info + Contact + Location */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Equipment Owner</div>
                  <h3 style={{ margin: '2px 0' }}>{equipment.owner_name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: '#475569' }}>
                    {equipment.owner_verified ? (
                      <span className="badge badge-green"><ShieldCheck size={13} /> Verified Owner</span>
                    ) : null}
                    <span>{equipment.village_name_en ? `${equipment.village_name_en}, ` : ''}{equipment.mandal_name_en}, {equipment.district_name_en}</span>
                    <span>• Radius: {equipment.service_radius_km} km</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <a href={`tel:${equipment.owner_mobile}`} className="btn btn-primary">
                    <PhoneCall size={16} />
                    <span>Call Owner</span>
                  </a>
                  <a href={`https://wa.me/91${equipment.owner_mobile}?text=${waText}`} target="_blank" rel="noreferrer" className="btn btn-secondary">
                    <MessageCircle size={16} />
                    <span>WhatsApp Owner</span>
                  </a>
                </div>
              </div>

              <div style={{ marginTop: 14, fontSize: '0.9rem', color: '#334155' }}>
                <div><strong>Pickup Address:</strong> {equipment.pickup_address}</div>
                <div><strong>Available Dates:</strong> {equipment.available_from_date || 'Today'} to {equipment.available_to_date || 'Open'} • Slots: {(equipment.available_time_slots || []).join(', ') || 'Flexible'}</div>
                {Array.isArray(equipment.blocked_dates) && equipment.blocked_dates.length > 0 && (
                  <div style={{ color: '#b45309', marginTop: 4 }}><strong>Owner Blocked Dates:</strong> {equipment.blocked_dates.join(', ')}</div>
                )}
              </div>

              <div style={{ marginTop: 12 }}>
                <MapLocationPicker lat={equipment.latitude} lng={equipment.longitude} readOnly />
              </div>
            </div>

            {/* Reviews */}
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Farmer Ratings & Reviews ({reviews.length})</h3>
              {reviews.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>No reviews yet. Rent and complete a booking to leave the first review!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {reviews.map((r) => (
                    <div key={r.review_id} className="card" style={{ background: '#f8fafc', padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong>{r.reviewer_name}</strong>
                        <span style={{ color: '#b45309', fontWeight: 800 }}>★ {r.rating}/5</span>
                      </div>
                      {r.review_text && <p style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>{r.review_text}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: FARMER BOOKING FORM & REAL-TIME COST BREAKDOWN */}
          <div ref={bookingSectionRef} className="card" style={{ position: 'sticky', top: 82, borderTop: '5px solid #15803d', padding: '22px' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800 }}>Request Equipment Rental</h2>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              Equipment ID: <strong>#EQ-{equipment.equipment_id}</strong> • Safe overlap-checked booking
            </div>

            {bookedSlots.length > 0 && (
              <div className="alert alert-info" style={{ fontSize: '0.84rem' }}>
                <strong>Upcoming Reserved Slots:</strong>
                <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                  {bookedSlots.slice(0, 5).map((s) => (
                    <li key={s.booking_id}>{s.rental_date}: {s.start_time}–{s.end_time} ({s.booking_status})</li>
                  ))}
                </ul>
              </div>
            )}

            {bookingError && <div className="alert alert-error">{bookingError}</div>}

            {bookingSuccess ? (
              <div className="card" style={{ background: '#ecfdf5', borderColor: '#86efac', textAlign: 'center', padding: 20 }}>
                <CheckCircle2 size={44} color="#15803d" style={{ marginBottom: 8 }} />
                <h3 style={{ margin: '0 0 6px', color: '#14532d' }}>Booking Request Sent!</h3>
                <p style={{ margin: '0 0 12px', fontSize: '0.92rem' }}>
                  Booking Code: <strong>{bookingSuccess.bookingCode}</strong><br />
                  Status: <strong>REQUESTED</strong> (Awaiting Owner Confirmation)
                </p>
                <Link to="/equipment-rental/my-bookings" className="btn btn-primary" style={{ width: '100%' }}>
                  Track in My Rentals Dashboard
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking}>
                <div className="input-group">
                  <label className="input-label">Required Rental Date *</label>
                  <input type="date" required className="input-control" min={new Date().toISOString().slice(0, 10)} value={rentalDate} onChange={(e) => setRentalDate(e.target.value)} />
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">Start Time *</label>
                    <input type="time" required className="input-control" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">End Time *</label>
                    <input type="time" required className="input-control" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">Billing Basis *</label>
                    <select className="input-control" value={durationUnit} onChange={(e) => setDurationUnit(e.target.value)}>
                      {pricingUnitsAvailable.map((p) => (
                        <option key={p.unit} value={p.unit}>{p.label} (₹{p.rate})</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">No. of {durationUnit.toLowerCase()}s *</label>
                    <input type="number" step="0.5" min="0.5" required className="input-control" value={durationValue} onChange={(e) => setDurationValue(e.target.value)} />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">District</label>
                    <select className="input-control" value={districtId} onChange={(e) => { setDistrictId(e.target.value); setMandalId(''); setVillageId(''); }}>
                      {districts.map((d) => <option key={d.district_id} value={d.district_id}>{d.district_name_en}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Mandal</label>
                    <select className="input-control" value={mandalId} onChange={(e) => { setMandalId(e.target.value); setVillageId(''); }}>
                      <option value="">Select Mandal</option>
                      {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{m.mandal_name_en}</option>)}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Farm Location / Village Plot *</label>
                  <input required className="input-control" value={farmLocation} onChange={(e) => setFarmLocation(e.target.value)} placeholder="e.g. Survey No. 45, Near Canal Bund, Tadikonda" />
                </div>

                <div className="input-group">
                  <label className="input-label">Required Service / Work Type</label>
                  <input className="input-control" value={requiredService} onChange={(e) => setRequiredService(e.target.value)} placeholder="e.g. Deep Ploughing / Paddy Harvesting / Spraying" />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, opacity: Number(equipment.operator_available) === 1 ? 1 : 0.55 }}>
                    <input type="checkbox" disabled={Number(equipment.operator_available) !== 1} checked={operatorRequired} onChange={(e) => setOperatorRequired(e.target.checked)} />
                    <span>Operator Required (+₹{equipment.operator_charge || 0})</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, opacity: Number(equipment.delivery_available) === 1 ? 1 : 0.55 }}>
                    <input type="checkbox" disabled={Number(equipment.delivery_available) !== 1} checked={transportRequired} onChange={(e) => setTransportRequired(e.target.checked)} />
                    <span>Transportation / Delivery Required (+₹{equipment.transport_charge || 0})</span>
                  </label>
                </div>

                <div className="input-group">
                  <label className="input-label">Additional Instructions (Optional)</label>
                  <textarea rows={2} className="input-control" value={additionalInstructions} onChange={(e) => setAdditionalInstructions(e.target.value)} placeholder="Soil conditions, landmarks, preferred timing..." />
                </div>

                {/* REAL-TIME COST BREAKDOWN */}
                {costBreakdown && (
                  <div className="card" style={{ background: '#f8fafc', padding: 14, marginBottom: 14 }}>
                    <div style={{ fontWeight: 800, marginBottom: 8, fontSize: '0.94rem' }}>Rental Cost Breakdown</div>
                    <div style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Base Rental ({costBreakdown.dur} × ₹{costBreakdown.rate}):</span>
                        <strong>₹{costBreakdown.base.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Operator Charges:</span>
                        <strong>₹{costBreakdown.op.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Transportation Charges:</span>
                        <strong>₹{costBreakdown.tr.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid #cbd5e1', color: '#15803d', fontWeight: 800 }}>
                        <span>Total Rental Charges:</span>
                        <span>₹{costBreakdown.totalRental.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0369a1', fontWeight: 700 }}>
                        <span>Refundable Security Deposit (Returned after return):</span>
                        <span>₹{costBreakdown.deposit.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px dashed #cbd5e1', fontSize: '1rem', fontWeight: 900 }}>
                        <span>Total Payable (Incl. Refundable Deposit):</span>
                        <span>₹{costBreakdown.grandTotal.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%', fontSize: '1rem' }}>
                  {submitting ? 'Submitting Request...' : user ? 'Submit Rental Request →' : 'Login to Submit Rental Request →'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
