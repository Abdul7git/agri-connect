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

const EQ_CAT_HI = {
  Tractors: 'ट्रैक्टर',
  Rotavators: 'रोटावेटर',
  Cultivators: 'कल्टीवेटर',
  Ploughs: 'हल (प्लाउ)',
  'Combine Harvesters': 'कंबाइन हार्वेस्टर',
  Reapers: 'रीपर',
  Threshers: 'थ्रेशर',
  'Seed Drills': 'सीड ड्रिल',
  Transplanters: 'ट्रांसप्लांटर',
  'Power Sprayers': 'पावर स्प्रेयर',
  'Drone Sprayers': 'ड्रोन स्प्रेयर',
  'Water Pumps': 'वॉटर पंप',
  'Tractor Trailers': 'ट्रैक्टर ट्रॉली',
  'Brush Cutters': 'ब्रश कटर',
  'Power Weeders': 'पावर वीडर',
  'Other Equipment': 'अन्य उपकरण',
};

export default function EquipmentOwnerDashboardPage() {
  const { pick, pickName } = useLanguage();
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
      setMsg(
        pick(
          `Booking updated to ${status}`,
          `బుకింగ్ స్థితి ${status} గా నవీకరించబడింది`,
          `बुकिंग स्थिति ${status} पर अपडेट की गई`
        )
      );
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
      setMsg(
        pick(
          `Equipment #${eqId} is now ${next}`,
          `యంత్రం #${eqId} ఇప్పుడు ${next} స్థితిలో ఉంది`,
          `यंत्र #${eqId} अब ${next} है`
        )
      );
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
      setMsg(
        pick(
          `Availability updated for ${availabilityModal.equipment_name}`,
          `${availabilityModal.equipment_name} లభ్యత నవీకరించబడింది`,
          `${availabilityModal.equipment_name} की उपलब्धता अपडेट की गई`
        )
      );
      setAvailabilityModal(null);
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  if (!data) return <div className="container" style={{ padding: 32 }}>{pick('Loading Owner Rental Dashboard...', 'యజమాని అద్దె డాష్‌బోర్డ్ లోడ్ అవుతోంది...', 'मालिक किराया डैशबोर्ड लोड हो रहा है...')}</div>;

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
              🚜 {pick('Equipment Owner Rental Dashboard', 'యంత్ర యజమాని అద్దె డాష్‌బోర్డ్', 'यंत्र मालिक किराया डैशबोर्ड')}
            </h1>
            <div style={{ opacity: 0.9, fontSize: '0.92rem', marginTop: 4 }}>
              {pick(
                'Manage machinery fleet, availability dates, booking approvals, and rental earnings',
                'మీ యంత్రాలు, లభ్యత తేదీలు, బుకింగ్ ఆమోదాలు మరియు అద్దె ఆదాయాన్ని నిర్వహించండి',
                'अपने यंत्रों, उपलब्धता तिथियों, बुकिंग स्वीकृतियों और किराए की कमाई का प्रबंधन करें'
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/equipment-rental/list" className="btn" style={{ background: '#fde047', color: '#111827', fontWeight: 800 }}>
              <PlusCircle size={17} />
              <span>{pick('Add Equipment', 'యంత్రం జోడించండి', 'यंत्र जोड़ें')}</span>
            </Link>
            <Link to="/equipment-rental" className="btn" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
              {pick('Marketplace', 'మార్కెట్‌ప్లేస్', 'बाज़ार')}
            </Link>
          </div>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {/* KPI Metrics */}
      <div className="grid-4" style={{ gap: 12, marginBottom: 20 }}>
        {[
          { label: pick('Total Equipment Listed', 'నమోదు చేసిన మొత్తం యంత్రాలు', 'कुल सूचीबद्ध यंत्र'), val: kpis.totalEquipment, color: '#0f172a' },
          { label: pick('Active Listings', 'క్రియాశీల లిస్టింగ్‌లు', 'सक्रिय लिस्टिंग'), val: kpis.activeListings, color: '#15803d' },
          { label: pick('Pending Booking Requests', 'పెండింగ్ బుకింగ్ అభ్యర్థనలు', 'लंबित बुकिंग अनुरोध'), val: kpis.pendingRequests, color: '#d97706' },
          { label: pick('Confirmed Bookings', 'నిర్ధారించబడిన బుకింగ్‌లు', 'पुष्ट बुकिंग'), val: kpis.confirmedBookings, color: '#0369a1' },
          { label: pick('Ongoing Rentals', 'నడుస్తున్న అద్దెలు', 'चालू किराए'), val: kpis.ongoingRentals, color: '#6d28d9' },
          { label: pick('Completed Rentals', 'పూర్తయిన అద్దెలు', 'पूर्ण किराए'), val: kpis.completedRentals, color: '#047857' },
          { label: pick('Rental Earnings', 'అద్దె ఆదాయం', 'किराए की कमाई'), val: `₹${Number(kpis.rentalEarnings || 0).toLocaleString()}`, color: '#15803d' },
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
          {pick('Active Booking Requests', 'క్రియాశీల బుకింగ్ అభ్యర్థనలు', 'सक्रिय बुकिंग अनुरोध')} ({activeQueue.length})
        </button>
        <button type="button" onClick={() => setTab('EQUIPMENT')} className={`btn ${tab === 'EQUIPMENT' ? 'btn-primary' : 'btn-outline'}`}>
          {pick('My Machinery Fleet', 'నా యంత్రాలు', 'मेरे कृषि यंत्र')} ({equipment.length})
        </button>
        <button type="button" onClick={() => setTab('HISTORY')} className={`btn ${tab === 'HISTORY' ? 'btn-primary' : 'btn-outline'}`}>
          {pick('Rental History', 'అద్దె చరిత్ర', 'किराया इतिहास')} ({historyQueue.length})
        </button>
      </div>

      {/* BOOKINGS TAB */}
      {tab === 'BOOKINGS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activeQueue.length === 0 ? (
            <div className="card">{pick('No active or pending rental requests right now.', 'ప్రస్తుతం క్రియాశీల లేదా పెండింగ్ అద్దె అభ్యర్థనలు లేవు.', 'अभी कोई सक्रिय या लंबित किराया अनुरोध नहीं है।')}</div>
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
                        <span className="badge badge-blue">{pick('Payment', 'చెల్లింపు', 'भुगतान')}: {b.payment_status}</span>
                      </div>
                      <h3 style={{ margin: '6px 0 4px' }}>{b.equipment_name} ({b.brand} {b.model})</h3>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        <strong>{pick('Renter', 'అద్దెదారు', 'किराएदार')}:</strong> {b.renter_name} (📞 {b.renter_mobile}) • <strong>{pick('Farm', 'పొలం', 'खेत')}:</strong> {b.farm_location}
                      </div>
                      <div style={{ fontSize: '0.9rem', marginTop: 4 }}>
                        <strong>{pick('Schedule', 'సమయం', 'समय')}:</strong> {b.rental_date} | {b.start_time}–{b.end_time} ({b.duration_value} {b.duration_unit})
                        {b.required_service && ` • ${pick('Service', 'పని', 'कार्य')}: ${b.required_service}`}
                      </div>
                      <div style={{ fontSize: '0.88rem', marginTop: 4, color: '#334155' }}>
                        <strong>{pick('Rent', 'అద్దె', 'किराया')}:</strong> ₹{Number(b.total_rental_charges).toLocaleString()} ({pick('Base', 'ప్రాథమిక', 'मूल')} ₹{b.base_rental_amount} + {pick('Op', 'ఆపరేటర్', 'ऑपरेटर')} ₹{b.operator_charge_amount} + {pick('Transport', 'రవాణా', 'परिवहन')} ₹{b.transport_charge_amount})
                        {' • '}
                        <strong>{pick('Refundable Deposit', 'తిరిగి ఇచ్చే డిపాజిట్', 'वापसी योग्य जमा')}:</strong> ₹{Number(b.security_deposit_amount).toLocaleString()}
                      </div>
                      {b.additional_instructions && (
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: 4 }}>{pick('Note', 'గమనిక', 'नोट')}: "{b.additional_instructions}"</div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 210 }}>
                      <a href={`tel:${b.renter_mobile}`} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.84rem' }}>
                        <PhoneCall size={14} /> {pick('Call Farmer', 'రైతుకు కాల్ చేయండి', 'किसान को कॉल करें')}
                      </a>

                      {b.booking_status === 'REQUESTED' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'ACCEPTED')} className="btn btn-primary" style={{ flex: 1, minHeight: 38, fontSize: '0.84rem' }}>
                            {pick('Accept', 'ఆమోదించు', 'स्वीकार करें')}
                          </button>
                          <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'REJECTED')} className="btn btn-outline" style={{ flex: 1, minHeight: 38, fontSize: '0.84rem', color: '#dc2626' }}>
                            {pick('Reject', 'తిరస్కరించు', 'अस्वीकार करें')}
                          </button>
                        </div>
                      )}

                      {b.booking_status === 'ACCEPTED' && (
                        <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'CONFIRMED')} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
                          {pick('Confirm Slot', 'స్లాట్ నిర్ధారించండి', 'स्लॉट की पुष्टि करें')}
                        </button>
                      )}

                      {b.booking_status === 'CONFIRMED' && (
                        <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'IN_PROGRESS')} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
                          {pick('Start / Mark Handover', 'పని ప్రారంభించండి / అప్పగింత', 'शुरू करें / हैंडओवर दर्ज करें')}
                        </button>
                      )}

                      {b.booking_status === 'IN_PROGRESS' && (
                        <button type="button" onClick={() => updateBookingStatus(b.booking_id, 'COMPLETED', 'PAID')} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
                          {pick('Complete & Mark Paid', 'పూర్తి చేయండి & చెల్లింపు నమోదు', 'पूर्ण करें और भुगतान दर्ज करें')}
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
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{pickName(eq.category_name_en, eq.category_name_te, EQ_CAT_HI[eq.category_name_en])}</span>
                </div>
                <h3 style={{ margin: '4px 0' }}>{eq.equipment_name}</h3>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{eq.brand} • {eq.model} • {eq.capacity_hp}</div>
                <div style={{ fontWeight: 800, color: '#15803d', marginTop: 6 }}>
                  {eq.rate_per_hour ? `₹${eq.rate_per_hour}${pick('/hr', '/గం', '/घंटा')} ` : ''}
                  {eq.rate_per_day ? `• ₹${eq.rate_per_day}${pick('/day', '/రోజు', '/दिन')} ` : ''}
                  {eq.rate_per_acre ? `• ₹${eq.rate_per_acre}${pick('/acre', '/ఎకరం', '/एकड़')}` : ''}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 6 }}>
                  {pick('Available', 'అందుబాటులో', 'उपलब्ध')}: {eq.available_from_date || pick('Open', 'తెరిచి ఉంది', 'खुला')} {pick('to', 'వరకు', 'से')} {eq.available_to_date || pick('Open', 'తెరిచి ఉంది', 'खुला')}
                  {Array.isArray(eq.blocked_dates) && eq.blocked_dates.length > 0 && ` • ${eq.blocked_dates.length} ${pick('blocked dates', 'బ్లాక్ చేసిన తేదీలు', 'ब्लॉक तिथियाँ')}`}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  <Link to={`/equipment-rental/edit/${eq.equipment_id}`} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem' }}>
                    <Edit3 size={14} /> {pick('Edit', 'సవరించు', 'संपादित करें')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAvailabilityModal({ ...eq })}
                    className="btn btn-secondary"
                    style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem' }}
                  >
                    <Calendar size={14} /> {pick('Availability', 'లభ్యత', 'उपलब्धता')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleEquipmentStatus(eq.equipment_id, eq.listing_status)}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem', color: eq.listing_status === 'ACTIVE' ? '#b45309' : '#15803d' }}
                  >
                    {eq.listing_status === 'ACTIVE' ? pick('Deactivate', 'నిష్క్రియం చేయి', 'निष्क्रिय करें') : pick('Activate', 'సక్రియం చేయి', 'सक्रिय करें')}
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
            <div className="card">{pick('No completed or past rental history yet.', 'పూర్తయిన లేదా పాత అద్దె చరిత్ర ఇంకా లేదు.', 'अभी तक कोई पूर्ण या पिछला किराया इतिहास नहीं है।')}</div>
          ) : (
            historyQueue.map((b) => {
              const st = STATUS_STYLE[b.booking_status] || STATUS_STYLE.CANCELLED;
              return (
                <div key={b.booking_id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <strong>{b.booking_code}</strong> • {b.equipment_name} — <span className="badge" style={{ background: st.bg, color: st.color }}>{b.booking_status}</span>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {pick('Farmer', 'రైతు', 'किसान')}: {b.renter_name} ({b.renter_mobile}) • {b.rental_date} ({b.duration_value} {b.duration_unit})
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 900, color: '#15803d', fontSize: '1.05rem' }}>₹{Number(b.total_rental_charges).toLocaleString()}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Payment', 'చెల్లింపు', 'भुगतान')}: {b.payment_status}</div>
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
            <h3 style={{ marginTop: 0 }}>{pick('Update Availability', 'లభ్యతను నవీకరించండి', 'उपलब्धता अपडेट करें')} – {availabilityModal.equipment_name}</h3>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="input-group">
                <label className="input-label">{pick('Available From', 'అందుబాటు తేదీ నుండి', 'कब से उपलब्ध')}</label>
                <input type="date" className="input-control" value={availabilityModal.available_from_date || ''} onChange={(e) => setAvailabilityModal((p) => ({ ...p, available_from_date: e.target.value }))} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Available Until', 'అందుబాటు తేదీ వరకు', 'कब तक उपलब्ध')}</label>
                <input type="date" className="input-control" value={availabilityModal.available_to_date || ''} onChange={(e) => setAvailabilityModal((p) => ({ ...p, available_to_date: e.target.value }))} />
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Block Specific Date', 'నిర్దిష్ట తేదీని బ్లాక్ చేయండి', 'विशिष्ट तिथि ब्लॉक करें')}</label>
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
                  {pick('Block', 'బ్లాక్ చేయి', 'ब्लॉक करें')}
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
              <button type="button" onClick={() => setAvailabilityModal(null)} className="btn btn-outline">{pick('Cancel', 'రద్దు చేయి', 'रद्द करें')}</button>
              <button type="submit" className="btn btn-primary">{pick('Save Availability', 'లభ్యతను సేవ్ చేయండి', 'उपलब्धता सहेजें')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
