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

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { lang, pick, pickName } = useLanguage();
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
    if (Number(equipment.rate_per_hour) > 0) list.push({ unit: 'HOUR', label: pick('Per Hour', 'గంటకు', 'प्रति घंटा'), rate: Number(equipment.rate_per_hour) });
    if (Number(equipment.rate_per_day) > 0) list.push({ unit: 'DAY', label: pick('Per Day', 'రోజుకు', 'प्रति दिन'), rate: Number(equipment.rate_per_day) });
    if (Number(equipment.rate_per_acre) > 0) list.push({ unit: 'ACRE', label: pick('Per Acre', 'ఎకరానికి', 'प्रति एकड़'), rate: Number(equipment.rate_per_acre) });
    if (Number(equipment.rate_per_operation) > 0) list.push({ unit: 'OPERATION', label: pick('Per Operation', 'పనికి', 'प्रति कार्य'), rate: Number(equipment.rate_per_operation) });
    return list;
  }, [equipment, lang]);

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

  if (loading) return <div className="container" style={{ padding: 32 }}>{pick('Loading equipment details...', 'యంత్ర వివరాలు లోడ్ అవుతున్నాయి...', 'यंत्र विवरण लोड हो रहा है...')}</div>;
  if (error || !equipment) return <div className="container" style={{ padding: 32 }}><div className="alert alert-error">{error || pick('Equipment not found', 'యంత్రం కనుగొనబడలేదు', 'यंत्र नहीं मिला')}</div></div>;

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
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>{pick('Working Demo Video', 'పని చేసే డెమో వీడియో', 'कार्यरत डेमो वीडियो')}</div>
                  <video controls src={videos[0].file_url} style={{ width: '100%', borderRadius: 12, maxHeight: 260, background: '#000' }} />
                </div>
              )}
            </div>

            {/* Equipment Details & Specs */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="badge badge-green">{pickName(equipment.category_name_en, equipment.category_name_te, EQ_CAT_HI[equipment.category_name_en])}</span>
                  <h1 style={{ margin: '8px 0 4px', fontSize: '1.65rem', fontWeight: 900 }}>{equipment.equipment_name}</h1>
                  <div style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {equipment.brand} • {equipment.model} {equipment.manufacturing_year ? `• ${equipment.manufacturing_year}` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, color: '#b45309', fontSize: '1rem' }}>
                    <Star size={17} fill="#f59e0b" color="#f59e0b" />
                    <span>{Number(equipment.avg_rating || 0) > 0 ? Number(equipment.avg_rating).toFixed(1) : pick('New', 'కొత్తది', 'नया')}</span>
                    <span style={{ color: '#64748b', fontSize: '0.85rem' }}>({equipment.reviews_count || 0} {pick('reviews', 'సమీక్షలు', 'समीक्षाएं')})</span>
                  </div>
                </div>
              </div>

              <p style={{ marginTop: 14, lineHeight: 1.6, color: '#334155' }}>{equipment.description_text}</p>

              <div className="grid-3" style={{ gap: 10, marginTop: 14 }}>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Horsepower / Capacity', 'హార్స్‌పవర్ / సామర్థ్యం', 'हॉर्सपावर / क्षमता')}</div><strong>{equipment.capacity_hp}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Condition', 'స్థితి', 'स्थिति')}</div><strong>{equipment.condition_status}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Fuel Policy', 'ఇంధన విధానం', 'ईंधन नीति')}</div><strong>{equipment.fuel_policy === 'INCLUDED' ? pick('Included', 'కలిపి ఉంది', 'शामिल') : pick('Excluded', 'వేరుగా', 'अलग')}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Operator', 'ఆపరేటర్', 'ऑपरेटर')}</div><strong>{Number(equipment.operator_available) === 1 ? `${pick('Yes', 'అవును', 'हाँ')} (+₹${equipment.operator_charge || 0})` : pick('Self-drive only', 'స్వయంగా నడపాలి', 'स्वयं चलाना होगा')}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Delivery / Transport', 'డెలివరీ / రవాణా', 'डिलीवरी / परिवहन')}</div><strong>{Number(equipment.delivery_available) === 1 ? `${pick('Yes', 'అవును', 'हाँ')} (₹${equipment.transport_charge || 0})` : pick('Farm Pickup Only', 'పికప్ మాత్రమే', 'केवल फार्म पिकअप')}</strong></div>
                <div className="card" style={{ background: '#f8fafc', padding: 10 }}><div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pick('Security Deposit', 'సెక్యూరిటీ డిపాజిట్', 'सुरक्षा जमा')}</div><strong>₹{Number(equipment.security_deposit || 0).toLocaleString()} ({pick('Refundable', 'తిరిగి ఇవ్వబడుతుంది', 'वापसी योग्य')})</strong></div>
              </div>

              {/* Rental Price Options */}
              <h3 style={{ marginTop: 18, marginBottom: 8 }}>{pick('Rental Pricing Options', 'అద్దె ధరల ఎంపికలు', 'किराया मूल्य विकल्प')}</h3>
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
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{pick('Equipment Owner', 'యంత్ర యజమాని', 'यंत्र मालिक')}</div>
                  <h3 style={{ margin: '2px 0' }}>{equipment.owner_name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: '#475569' }}>
                    {equipment.owner_verified ? (
                      <span className="badge badge-green"><ShieldCheck size={13} /> {pick('Verified Owner', 'ధృవీకరించబడిన యజమాని', 'सत्यापित मालिक')}</span>
                    ) : null}
                    <span>{equipment.village_name_en ? `${pickName(equipment.village_name_en, equipment.village_name_te)}, ` : ''}{pickName(equipment.mandal_name_en, equipment.mandal_name_te)}, {pickName(equipment.district_name_en, equipment.district_name_te)}</span>
                    <span>• {pick('Radius', 'పరిధి', 'दायरा')}: {equipment.service_radius_km} {pick('km', 'కి.మీ', 'किमी')}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <a href={`tel:${equipment.owner_mobile}`} className="btn btn-primary">
                    <PhoneCall size={16} />
                    <span>{pick('Call Owner', 'యజమానికి కాల్ చేయండి', 'मालिक को कॉल करें')}</span>
                  </a>
                  <a href={`https://wa.me/91${equipment.owner_mobile}?text=${waText}`} target="_blank" rel="noreferrer" className="btn btn-secondary">
                    <MessageCircle size={16} />
                    <span>{pick('WhatsApp Owner', 'వాట్సాప్ యజమాని', 'मालिक को व्हाट्सएप करें')}</span>
                  </a>
                </div>
              </div>

              <div style={{ marginTop: 14, fontSize: '0.9rem', color: '#334155' }}>
                <div><strong>{pick('Pickup Address', 'పికప్ చిరునామా', 'पिकअप पता')}:</strong> {equipment.pickup_address}</div>
                <div><strong>{pick('Available Dates', 'అందుబాటు తేదీలు', 'उपलब्ध तिथियाँ')}:</strong> {equipment.available_from_date || pick('Today', 'ఈరోజు', 'आज')} {pick('to', 'నుండి వరకు', 'से')} {equipment.available_to_date || pick('Open', 'తెరిచి ఉంది', 'खुला')} • {pick('Slots', 'స్లాట్లు', 'स्लॉट')}: {(equipment.available_time_slots || []).join(', ') || pick('Flexible', 'సౌకర్యవంతం', 'लचीला')}</div>
                {Array.isArray(equipment.blocked_dates) && equipment.blocked_dates.length > 0 && (
                  <div style={{ color: '#b45309', marginTop: 4 }}><strong>{pick('Owner Blocked Dates', 'యజమాని బ్లాక్ చేసిన తేదీలు', 'मालिक द्वारा ब्लॉक तिथियाँ')}:</strong> {equipment.blocked_dates.join(', ')}</div>
                )}
              </div>

              <div style={{ marginTop: 12 }}>
                <MapLocationPicker lat={equipment.latitude} lng={equipment.longitude} readOnly />
              </div>
            </div>

            {/* Reviews */}
            <div className="card">
              <h3 style={{ marginTop: 0 }}>{pick('Farmer Ratings & Reviews', 'రైతుల రేటింగ్‌లు & సమీక్షలు', 'किसान रेटिंग और समीक्षाएं')} ({reviews.length})</h3>
              {reviews.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>{pick('No reviews yet. Rent and complete a booking to leave the first review!', 'ఇంకా సమీక్షలు లేవు. మొదటి సమీక్ష రాయడానికి బుకింగ్ పూర్తి చేయండి!', 'अभी तक कोई समीक्षा नहीं है। पहली समीक्षा देने के लिए बुकिंग पूरी करें!')}</p>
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
            <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800 }}>{pick('Request Equipment Rental', 'యంత్ర అద్దె అభ్యర్థన', 'यंत्र किराए का अनुरोध करें')}</h2>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              {pick('Equipment ID', 'యంత్ర ID', 'यंत्र ID')}: <strong>#EQ-{equipment.equipment_id}</strong> • {pick('Safe overlap-checked booking', 'సురక్షిత బుకింగ్ నిర్ధారణ', 'सुरक्षित और सत्यापित बुकिंग')}
            </div>

            {bookedSlots.length > 0 && (
              <div className="alert alert-info" style={{ fontSize: '0.84rem' }}>
                <strong>{pick('Upcoming Reserved Slots', 'రాబోయే రిజర్వ్ చేసిన స్లాట్లు', 'आगामी आरक्षित स्लॉट')}:</strong>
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
                <h3 style={{ margin: '0 0 6px', color: '#14532d' }}>{pick('Booking Request Sent!', 'బుకింగ్ అభ్యర్థన పంపబడింది!', 'बुकिंग अनुरोध भेज दिया गया!')}</h3>
                <p style={{ margin: '0 0 12px', fontSize: '0.92rem' }}>
                  {pick('Booking Code', 'బుకింగ్ కోడ్', 'बुकिंग कोड')}: <strong>{bookingSuccess.bookingCode}</strong><br />
                  {pick('Status', 'స్థితి', 'स्थिति')}: <strong>{pick('REQUESTED (Awaiting Owner Confirmation)', 'అభ్యర్థించబడింది (యజమాని నిర్ధారణ కోసం వేచి ఉంది)', 'अनुरोधित (मालिक की पुष्टि की प्रतीक्षा है)')}</strong>
                </p>
                <Link to="/equipment-rental/my-bookings" className="btn btn-primary" style={{ width: '100%' }}>
                  {pick('Track in My Rentals Dashboard', 'నా అద్దెల డాష్‌బోర్డ్‌లో ట్రాక్ చేయండి', 'मेरे किराए डैशबोर्ड में ट्रैक करें')}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking}>
                <div className="input-group">
                  <label className="input-label">{pick('Required Rental Date', 'అవసరమైన అద్దె తేదీ', 'आवश्यक किराया तिथि')} *</label>
                  <input type="date" required className="input-control" min={new Date().toISOString().slice(0, 10)} value={rentalDate} onChange={(e) => setRentalDate(e.target.value)} />
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">{pick('Start Time', 'ప్రారంభ సమయం', 'शुरू होने का समय')} *</label>
                    <input type="time" required className="input-control" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('End Time', 'ముగింపు సమయం', 'समाप्ति समय')} *</label>
                    <input type="time" required className="input-control" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">{pick('Billing Basis', 'బిల్లింగ్ విధానం', 'बिलिंग आधार')} *</label>
                    <select className="input-control" value={durationUnit} onChange={(e) => setDurationUnit(e.target.value)}>
                      {pricingUnitsAvailable.map((p) => (
                        <option key={p.unit} value={p.unit}>{p.label} (₹{p.rate})</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">
                      {durationUnit === 'HOUR'
                        ? pick('No. of hours', 'గంటల సంఖ్య', 'घंटों की संख्या')
                        : durationUnit === 'DAY'
                        ? pick('No. of days', 'రోజుల సంఖ్య', 'दिनों की संख्या')
                        : durationUnit === 'ACRE'
                        ? pick('No. of acres', 'ఎకరాల సంఖ్య', 'एकड़ की संख्या')
                        : pick('No. of operations', 'పనుల సంఖ్య', 'कार्यों की संख्या')} *
                    </label>
                    <input type="number" step="0.5" min="0.5" required className="input-control" value={durationValue} onChange={(e) => setDurationValue(e.target.value)} />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">{pick('District', 'జిల్లా', 'जिला')}</label>
                    <select className="input-control" value={districtId} onChange={(e) => { setDistrictId(e.target.value); setMandalId(''); setVillageId(''); }}>
                      {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Mandal', 'మండలం', 'मंडल')}</label>
                    <select className="input-control" value={mandalId} onChange={(e) => { setMandalId(e.target.value); setVillageId(''); }}>
                      <option value="">{pick('Select Mandal', 'మండలం ఎంచుకోండి', 'मंडल चुनें')}</option>
                      {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te)}</option>)}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">{pick('Farm Location / Village Plot', 'పొలం ప్రాంతం / గ్రామం', 'खेत का स्थान / गाँव')} *</label>
                  <input required className="input-control" value={farmLocation} onChange={(e) => setFarmLocation(e.target.value)} placeholder={pick('e.g. Survey No. 45, Near Canal Bund, Tadikonda', 'ఉదా. సర్వే నం. 45, కాలువ కట్ట దగ్గర, తాడికొండ', 'उदा. सर्वे नंबर 45, नहर बांध के पास, ताडिकोंडा')} />
                </div>

                <div className="input-group">
                  <label className="input-label">{pick('Required Service / Work Type', 'అవసరమైన పని రకం', 'आवश्यक कार्य का प्रकार')}</label>
                  <input className="input-control" value={requiredService} onChange={(e) => setRequiredService(e.target.value)} placeholder={pick('e.g. Deep Ploughing / Paddy Harvesting / Spraying', 'ఉదా. లోతు దుక్కి / వరి కోత / పిచికారీ', 'उदा. गहरी जुताई / धान कटाई / छिड़काव')} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, opacity: Number(equipment.operator_available) === 1 ? 1 : 0.55 }}>
                    <input type="checkbox" disabled={Number(equipment.operator_available) !== 1} checked={operatorRequired} onChange={(e) => setOperatorRequired(e.target.checked)} />
                    <span>{pick('Operator Required', 'ఆపరేటర్ అవసరం', 'ऑपरेटर आवश्यक')} (+₹{equipment.operator_charge || 0})</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, opacity: Number(equipment.delivery_available) === 1 ? 1 : 0.55 }}>
                    <input type="checkbox" disabled={Number(equipment.delivery_available) !== 1} checked={transportRequired} onChange={(e) => setTransportRequired(e.target.checked)} />
                    <span>{pick('Transportation / Delivery Required', 'రవాణా / డెలివరీ అవసరం', 'परिवहन / डिलीवरी आवश्यक')} (+₹{equipment.transport_charge || 0})</span>
                  </label>
                </div>

                <div className="input-group">
                  <label className="input-label">{pick('Additional Instructions (Optional)', 'అదనపు సూచనలు (ఐచ్ఛికం)', 'अतिरिक्त निर्देश (वैकल्पिक)')}</label>
                  <textarea rows={2} className="input-control" value={additionalInstructions} onChange={(e) => setAdditionalInstructions(e.target.value)} placeholder={pick('Soil conditions, landmarks, preferred timing...', 'నేల స్థితి, గుర్తులు, సమయం...', 'मिट्टी की स्थिति, पहचान चिह्न, पसंदीदा समय...')} />
                </div>

                {/* REAL-TIME COST BREAKDOWN */}
                {costBreakdown && (
                  <div className="card" style={{ background: '#f8fafc', padding: 14, marginBottom: 14 }}>
                    <div style={{ fontWeight: 800, marginBottom: 8, fontSize: '0.94rem' }}>{pick('Rental Cost Breakdown', 'అద్దె ఖర్చు వివరాలు', 'किराया लागत विवरण')}</div>
                    <div style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{pick('Base Rental', 'ప్రాథమిక అద్దె', 'मूल किराया')} ({costBreakdown.dur} × ₹{costBreakdown.rate}):</span>
                        <strong>₹{costBreakdown.base.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{pick('Operator Charges', 'ఆపరేటర్ ఛార్జీలు', 'ऑपरेटर शुल्क')}:</span>
                        <strong>₹{costBreakdown.op.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{pick('Transportation Charges', 'రవాణా ఛార్జీలు', 'परिवहन शुल्क')}:</span>
                        <strong>₹{costBreakdown.tr.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid #cbd5e1', color: '#15803d', fontWeight: 800 }}>
                        <span>{pick('Total Rental Charges', 'మొత్తం అద్దె ఛార్జీలు', 'कुल किराया शुल्क')}:</span>
                        <span>₹{costBreakdown.totalRental.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0369a1', fontWeight: 700 }}>
                        <span>{pick('Refundable Security Deposit (Returned after return)', 'తిరిగి ఇచ్చే సెక్యూరిటీ డిపాజిట్', 'वापसी योग्य सुरक्षा जमा (वापसी के बाद लौटाया जाएगा)')}:</span>
                        <span>₹{costBreakdown.deposit.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px dashed #cbd5e1', fontSize: '1rem', fontWeight: 900 }}>
                        <span>{pick('Total Payable (Incl. Refundable Deposit)', 'మొత్తం చెల్లించాల్సింది (డిపాజిట్‌తో)', 'कुल देय राशि (सुरक्षा जमा सहित)')}:</span>
                        <span>₹{costBreakdown.grandTotal.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%', fontSize: '1rem' }}>
                  {submitting
                    ? pick('Submitting Request...', 'అభ్యర్థన పంపబడుతోంది...', 'अनुरोध भेजा जा रहा है...')
                    : user
                    ? pick('Submit Rental Request →', 'అద్దె అభ్యర్థన పంపండి →', 'किराया अनुरोध भेजें →')
                    : pick('Login to Submit Rental Request →', 'అద్దె అభ్యర్థన కోసం లాగిన్ అవ్వండి →', 'किराया अनुरोध भेजने के लिए लॉगिन करें →')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
