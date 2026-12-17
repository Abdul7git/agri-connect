import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Navigation,
  PlusCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Tractor,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';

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

function formatUnitLabel(unit, pick) {
  const map = {
    HOUR: pick('/hr', '/గం', '/घंटा'),
    DAY: pick('/day', '/రోజు', '/दिन'),
    ACRE: pick('/acre', '/ఎకరం', '/एकड़'),
    OPERATION: pick('/op', '/పని', '/कार्य'),
  };
  return map[unit] || pick('/unit', '/యూనిట్', '/यूनिट');
}

function EquipmentCard({ item, pick, pickName }) {
  const price = Number(item.effective_price || item.rate_per_hour || item.rate_per_day || item.rate_per_acre || item.rate_per_operation || 0);
  const unitLbl = formatUnitLabel(item.primary_pricing_unit, pick);
  return (
    <div
      className="card"
      style={{
        padding: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'transform 0.16s ease, box-shadow 0.16s ease',
      }}
    >
      <div>
        <div style={{ position: 'relative', height: 170, background: '#f1f5f9' }}>
          <img
            src={item.primary_photo_url || item.category_image_url || '/equipment/cat-tractors.jpg'}
            alt={item.equipment_name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <span
            className="badge badge-green"
            style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(21,128,61,0.92)', color: '#fff', fontSize: '0.74rem' }}
          >
            {item.listing_status === 'ACTIVE' ? pick('Available', 'అందుబాటులో ఉంది', 'उपलब्ध') : item.listing_status}
          </span>
          {item.owner_verified ? (
            <span
              className="badge"
              style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(255,255,255,0.95)', color: '#14532d', fontSize: '0.72rem', fontWeight: 800 }}
            >
              <ShieldCheck size={13} color="#15803d" />
              <span>{pick('Verified', 'ధృవీకరించబడింది', 'सत्यापित')}</span>
            </span>
          ) : null}
        </div>

        <div style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--green-primary)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            {pickName(item.category_name_en, item.category_name_te, EQ_CAT_HI[item.category_name_en])}
          </div>
          <h3 style={{ margin: '4px 0 4px', fontSize: '1.04rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>
            {item.equipment_name}
          </h3>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {item.brand} • {item.model} • <strong>{item.capacity_hp}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 10, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
            <div>
              <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#15803d' }}>₹{price.toLocaleString()}</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{unitLbl}</span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.84rem', fontWeight: 700, color: '#b45309' }}>
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              <span>{Number(item.avg_rating || 0) > 0 ? Number(item.avg_rating).toFixed(1) : pick('New', 'కొత్తది', 'नया')}</span>
              {item.reviews_count > 0 && <span style={{ color: '#64748b', fontWeight: 600 }}>({item.reviews_count})</span>}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8, fontSize: '0.8rem', color: '#475569' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={13} color="#15803d" />
              <span>{pickName(item.mandal_name_en, item.mandal_name_te)}, {pickName(item.district_name_en, item.district_name_te)}</span>
              {item.distance_km !== null && item.distance_km !== undefined && (
                <strong style={{ color: '#0369a1' }}> ({item.distance_km} {pick('km', 'కి.మీ', 'किमी')})</strong>
              )}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {Number(item.operator_available) === 1 && (
              <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>
                <UserCheck size={12} /> {pick('Operator', 'ఆపరేటర్', 'ऑपरेटर')}
              </span>
            )}
            {Number(item.delivery_available) === 1 && (
              <span className="badge badge-green" style={{ fontSize: '0.72rem' }}>
                <Truck size={12} /> {pick('Delivery', 'డెలివరీ', 'डिलीवरी')}
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding: '0 16px 14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Link to={`/equipment-rental/${item.equipment_id}`} className="btn btn-outline" style={{ minHeight: 38, fontSize: '0.84rem' }}>
          {pick('View Details', 'వివరాలు చూడండి', 'विवरण देखें')}
        </Link>
        <Link to={`/equipment-rental/${item.equipment_id}?book=1`} className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.84rem' }}>
          {pick('Request Rental', 'అద్దెకు అభ్యర్థించండి', 'किराए का अनुरोध करें')}
        </Link>
      </div>
    </div>
  );
}

export default function EquipmentMarketplacePage() {
  const { pick, pickName } = useLanguage();
  const { user } = useAuth();
  const { districts, mandals, villages } = useMasterData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [sections, setSections] = useState({ recentlyAdded: [], nearby: [], popular: [], recommended: [] });
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userCoords, setUserCoords] = useState({ lat: '', lng: '' });

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    categoryId: searchParams.get('categoryId') || '',
    districtId: searchParams.get('districtId') || '',
    mandalId: '',
    villageId: '',
    minPrice: '',
    maxPrice: '',
    pricingUnit: '',
    condition: '',
    operatorAvailable: false,
    deliveryAvailable: false,
    availableDate: '',
    sort: 'recent',
  });

  const filteredMandals = useMemo(
    () => mandals.filter((m) => !filters.districtId || String(m.district_id) === String(filters.districtId)),
    [mandals, filters.districtId]
  );
  const filteredVillages = useMemo(
    () => villages.filter((v) => !filters.mandalId || String(v.mandal_id) === String(filters.mandalId)),
    [villages, filters.mandalId]
  );

  const loadSections = async (lat = userCoords.lat, lng = userCoords.lng) => {
    const qs = lat && lng ? `?lat=${lat}&lng=${lng}` : '';
    const d = await apiRequest(`/equipment-rental/listings/home-sections${qs}`);
    setCategories(d.categories || []);
    setSections(d.sections || { recentlyAdded: [], nearby: [], popular: [], recommended: [] });
  };

  const loadListings = async (override = filters, lat = userCoords.lat, lng = userCoords.lng) => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (override.search.trim()) p.set('search', override.search.trim());
      if (override.categoryId) p.set('categoryId', override.categoryId);
      if (override.districtId) p.set('districtId', override.districtId);
      if (override.mandalId) p.set('mandalId', override.mandalId);
      if (override.villageId) p.set('villageId', override.villageId);
      if (override.minPrice) p.set('minPrice', override.minPrice);
      if (override.maxPrice) p.set('maxPrice', override.maxPrice);
      if (override.pricingUnit) p.set('pricingUnit', override.pricingUnit);
      if (override.condition) p.set('condition', override.condition);
      if (override.operatorAvailable) p.set('operatorAvailable', 'true');
      if (override.deliveryAvailable) p.set('deliveryAvailable', 'true');
      if (override.availableDate) p.set('availableDate', override.availableDate);
      if (override.sort) p.set('sort', override.sort);
      if (lat && lng) {
        p.set('lat', lat);
        p.set('lng', lng);
      }
      const d = await apiRequest(`/equipment-rental/listings?${p.toString()}`);
      setListings(d.equipment || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSections().catch(() => {});
  }, []);

  useEffect(() => {
    loadListings(filters).catch(() => {});
  }, [filters.categoryId, filters.districtId, filters.mandalId, filters.villageId, filters.pricingUnit, filters.condition, filters.operatorAvailable, filters.deliveryAvailable, filters.availableDate, filters.sort]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadListings(filters);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = pos.coords.latitude.toFixed(5);
      const lng = pos.coords.longitude.toFixed(5);
      setUserCoords({ lat, lng });
      const next = { ...filters, sort: 'nearby' };
      setFilters(next);
      loadSections(lat, lng);
      loadListings(next, lat, lng);
    });
  };

  const clearFilters = () => {
    const empty = {
      search: '', categoryId: '', districtId: '', mandalId: '', villageId: '',
      minPrice: '', maxPrice: '', pricingUnit: '', condition: '',
      operatorAvailable: false, deliveryAvailable: false, availableDate: '', sort: 'recent',
    };
    setFilters(empty);
    setSearchParams({});
    loadListings(empty);
  };

  const hasActiveFilter = Boolean(
    filters.search || filters.categoryId || filters.districtId || filters.mandalId ||
    filters.villageId || filters.minPrice || filters.maxPrice || filters.pricingUnit ||
    filters.condition || filters.operatorAvailable || filters.deliveryAvailable || filters.availableDate
  );

  return (
    <div style={{ background: '#f6faf6', paddingBottom: 60 }}>
      <div className="container" style={{ paddingTop: 18 }}>
        {/* HERO BANNER WITH TWO MAIN ENTRY POINTS + SEARCH */}
        <div
          className="card"
          style={{
            background: 'linear-gradient(130deg, #0d3b20 0%, #15803d 55%, #22c55e 100%)',
            color: '#fff',
            padding: '26px 28px',
            marginBottom: 20,
            border: 'none',
            boxShadow: '0 16px 36px rgba(15, 81, 50, 0.18)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ maxWidth: 680 }}>
              <span style={{ background: '#fde047', color: '#111827', padding: '4px 12px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 800 }}>
                🚜 {pick('AgriConnect Farm Machinery Rental Marketplace', 'రైతుల యంత్ర అద్దె వేదిక', 'एग्रीकनेक्ट कृषि यंत्र किराया बाज़ार')}
              </span>
              <h1 style={{ margin: '10px 0 6px', fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)', fontWeight: 900 }}>
                {pick('Rent Farm Equipment Near Your Village', 'వ్యవసాయ యంత్రాలు అద్దెకు తీసుకోండి & అద్దెకు ఇవ్వండి', 'अपने गाँव के पास कृषि यंत्र किराए पर लें')}
              </h1>
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: '0.96rem', lineHeight: 1.5 }}>
                {pick(
                  'Compare hourly, daily & per-acre rates from verified farmers & owners across Guntur, Krishna & Bapatla.',
                  'ట్రాక్టర్లు, రోటవేటర్లు, కంబైన్ హార్వెస్టర్లు, డ్రోన్ స్ప్రేయర్లు నేరుగా యజమానుల నుండి బుక్ చేసుకోండి.',
                  'गुंटूर, कृष्णा और बापटला के सत्यापित किसानों व मालिकों से प्रति घंटा, दिन और एकड़ की दरें तुलना कर सीधे बुक करें।'
                )}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href="#browse-machinery" className="btn" style={{ background: '#ffffff', color: '#14532d', fontWeight: 800 }}>
                <Tractor size={18} />
                <span>{pick('Rent Equipment', 'యంత్రం అద్దెకు తీసుకోండి', 'यंत्र किराए पर लें')}</span>
              </a>
              <Link to={user ? '/equipment-rental/list' : '/login'} className="btn" style={{ background: '#fde047', color: '#111827', fontWeight: 800 }}>
                <PlusCircle size={18} />
                <span>{pick('List Equipment for Rent', 'యంత్రం అద్దెకు పెట్టండి', 'यंत्र किराए पर दें')}</span>
              </Link>
              {user && (
                <>
                  <Link to="/equipment-rental/my-bookings" className="btn" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
                    {pick('My Rentals', 'నా అద్దెలు', 'मेरे किराए')}
                  </Link>
                  <Link to="/equipment-rental/owner" className="btn" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
                    {pick('Owner Portal', 'యజమాని పోర్టల్', 'मालिक पोर्टल')}
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Search & Quick Location Bar */}
          <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr) auto auto', gap: 10, marginTop: 20 }}>
            <div style={{ position: 'relative' }}>
              <Search size={18} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                className="input-control"
                style={{ paddingLeft: 38, color: '#0f172a', background: '#ffffff' }}
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                placeholder={pick(
                  'Search Tractor, Rotavator, Drone, Harvester, Brand...',
                  'ట్రాక్టర్, హార్వెస్టర్, డ్రోన్ వెతకండి...',
                  'ट्रैक्टर, रोटावेटर, ड्रोन, हार्वेस्टर, ब्रांड खोजें...'
                )}
              />
            </div>

            <select
              className="input-control"
              style={{ color: '#0f172a', background: '#ffffff' }}
              value={filters.districtId}
              onChange={(e) => setFilters((p) => ({ ...p, districtId: e.target.value, mandalId: '', villageId: '' }))}
            >
              <option value="">{pick('All Districts', 'అన్ని జిల్లాలు', 'सभी जिले')}</option>
              {districts.map((d) => (
                <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>
              ))}
            </select>

            <button type="button" onClick={handleUseGps} className="btn" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }}>
              <Navigation size={16} />
              <span>{pick('Nearby GPS', 'సమీప GPS', 'नज़दीकी GPS')}</span>
            </button>

            <button type="submit" className="btn" style={{ background: '#111827', color: '#fff', fontWeight: 800 }}>
              {pick('Search', 'వెతకండి', 'खोजें')}
            </button>
          </form>
        </div>

        {/* EQUIPMENT CATEGORIES GRID (IMAGE-BASED CARDS) */}
        <section style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>
              {pick('Browse Equipment Categories', 'యంత్ర వర్గాలు (Categories)', 'कृषि यंत्र श्रेणियाँ देखें')}
            </h2>
            {filters.categoryId && (
              <button type="button" onClick={() => setFilters((p) => ({ ...p, categoryId: '' }))} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem' }}>
                {pick('Show All Categories', 'అన్ని వర్గాలు చూపండి', 'सभी श्रेणियाँ दिखाएं')}
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
            {categories.map((c) => {
              const active = String(filters.categoryId) === String(c.category_id);
              return (
                <button
                  key={c.category_id}
                  type="button"
                  onClick={() => setFilters((p) => ({ ...p, categoryId: active ? '' : String(c.category_id) }))}
                  style={{
                    background: active ? '#ecfdf5' : '#ffffff',
                    border: active ? '2px solid #15803d' : '1px solid var(--border-subtle)',
                    borderRadius: 16,
                    padding: 8,
                    cursor: 'pointer',
                    textAlign: 'center',
                    boxShadow: active ? '0 8px 18px rgba(21,128,61,0.14)' : '0 2px 8px rgba(15,23,42,0.04)',
                    transition: 'transform 0.14s ease',
                  }}
                >
                  <img
                    src={c.image_url}
                    alt={c.name_en}
                    style={{ width: '100%', height: 92, objectFit: 'cover', borderRadius: 10, display: 'block' }}
                  />
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a', marginTop: 6 }}>
                    {pickName(c.name_en, c.name_te, EQ_CAT_HI[c.name_en])}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                    {Number(c.active_listings_count || 0)} {pick('available', 'అందుబాటులో', 'उपलब्ध')}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* FILTERS & BROWSE RESULTS */}
        <section id="browse-machinery" style={{ marginBottom: 28 }}>
          <div className="card" style={{ marginBottom: 16, padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '1rem' }}>
                <SlidersHorizontal size={18} color="var(--green-primary)" />
                <span>{pick('Filter Machinery', 'యంత్రాలను ఫిల్టర్ చేయండి', 'यंत्र फ़िल्टर करें')}</span>
              </div>
              {hasActiveFilter && (
                <button type="button" onClick={clearFilters} className="btn btn-outline" style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.8rem' }}>
                  <X size={14} /> {pick('Clear Filters', 'ఫిల్టర్లు క్లియర్ చేయండి', 'फ़िल्टर हटाएं')}
                </button>
              )}
            </div>

            <div className="grid-4" style={{ gap: 10 }}>
              <select className="input-control" value={filters.categoryId} onChange={(e) => setFilters((p) => ({ ...p, categoryId: e.target.value }))}>
                <option value="">{pick('All Categories', 'అన్ని వర్గాలు', 'सभी श्रेणियाँ')}</option>
                {categories.map((c) => <option key={c.category_id} value={c.category_id}>{pickName(c.name_en, c.name_te, EQ_CAT_HI[c.name_en])}</option>)}
              </select>

              <select className="input-control" value={filters.mandalId} onChange={(e) => setFilters((p) => ({ ...p, mandalId: e.target.value, villageId: '' }))}>
                <option value="">{pick('All Mandals', 'అన్ని మండలాలు', 'सभी मंडल')}</option>
                {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te)}</option>)}
              </select>

              <select className="input-control" value={filters.villageId} onChange={(e) => setFilters((p) => ({ ...p, villageId: e.target.value }))}>
                <option value="">{pick('All Villages', 'అన్ని గ్రామాలు', 'सभी गाँव')}</option>
                {filteredVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pickName(v.village_name_en, v.village_name_te)}</option>)}
              </select>

              <select className="input-control" value={filters.pricingUnit} onChange={(e) => setFilters((p) => ({ ...p, pricingUnit: e.target.value }))}>
                <option value="">{pick('Any Rental Duration / Unit', 'ఏదైనా అద్దె యూనిట్', 'कोई भी किराया अवधि / इकाई')}</option>
                <option value="HOUR">{pick('Per Hour', 'గంటకు', 'प्रति घंटा')}</option>
                <option value="DAY">{pick('Per Day', 'రోజుకు', 'प्रति दिन')}</option>
                <option value="ACRE">{pick('Per Acre', 'ఎకరానికి', 'प्रति एकड़')}</option>
                <option value="OPERATION">{pick('Per Operation', 'పనికి', 'प्रति कार्य')}</option>
              </select>

              <input type="number" className="input-control" value={filters.minPrice} onChange={(e) => setFilters((p) => ({ ...p, minPrice: e.target.value }))} placeholder={pick('Min Price (₹)', 'కనీస ధర (₹)', 'न्यूनतम कीमत (₹)')} />
              <input type="number" className="input-control" value={filters.maxPrice} onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))} placeholder={pick('Max Price (₹)', 'గరిష్ట ధర (₹)', 'अधिकतम कीमत (₹)')} />

              <select className="input-control" value={filters.condition} onChange={(e) => setFilters((p) => ({ ...p, condition: e.target.value }))}>
                <option value="">{pick('Any Condition', 'ఏదైనా స్థితి', 'कोई भी स्थिति')}</option>
                <option value="EXCELLENT">{pick('Excellent', 'అద్భుతం', 'उत्कृष्ट')}</option>
                <option value="GOOD">{pick('Good', 'మంచిది', 'अच्छा')}</option>
                <option value="FAIR">{pick('Fair', 'సాధారణం', 'ठीक')}</option>
              </select>

              <input type="date" className="input-control" value={filters.availableDate} onChange={(e) => setFilters((p) => ({ ...p, availableDate: e.target.value }))} title={pick('Filter by available date', 'అందుబాటు తేదీ ద్వారా ఫిల్టర్ చేయండి', 'उपलब्ध तिथि से फ़िल्टर करें')} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                  <input type="checkbox" checked={filters.operatorAvailable} onChange={(e) => setFilters((p) => ({ ...p, operatorAvailable: e.target.checked }))} />
                  <span>{pick('Operator Available', 'ఆపరేటర్ అందుబాటులో', 'ऑपरेटर उपलब्ध')}</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                  <input type="checkbox" checked={filters.deliveryAvailable} onChange={(e) => setFilters((p) => ({ ...p, deliveryAvailable: e.target.checked }))} />
                  <span>{pick('Delivery Available', 'డెలివరీ అందుబాటులో', 'डिलीवरी उपलब्ध')}</span>
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{pick('Sort:', 'క్రమం:', 'क्रम:')}</span>
                <select className="input-control" style={{ width: 'auto', minHeight: 36 }} value={filters.sort} onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}>
                  <option value="recent">{pick('Recently Added', 'ఇటీవల చేర్చినవి', 'हाल ही में जोड़े गए')}</option>
                  <option value="popular">{pick('Most Popular', 'అత్యంత ప్రజాదరణ', 'सबसे लोकप्रिय')}</option>
                  <option value="recommended">{pick('Top Rated / Recommended', 'ఉత్తమ రేటింగ్', 'शीर्ष रेटेड / अनुशंसित')}</option>
                  <option value="nearby">{pick('Nearest First', 'సమీపంలోనివి ముందు', 'सबसे नज़दीकी पहले')}</option>
                  <option value="price_asc">{pick('Price: Low to High', 'ధర: తక్కువ నుండి ఎక్కువ', 'कीमत: कम से अधिक')}</option>
                  <option value="price_desc">{pick('Price: High to Low', 'ధర: ఎక్కువ నుండి తక్కువ', 'कीमत: अधिक से कम')}</option>
                </select>
                <button type="button" onClick={() => loadListings(filters)} className="btn btn-primary" style={{ minHeight: 36, padding: '4px 14px' }}>{pick('Apply', 'వర్తింపజేయండి', 'लागू करें')}</button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
              {hasActiveFilter
                ? `${pick('Matching Equipment', 'సరిపోలిన యంత్రాలు', 'मेल खाने वाले यंत्र')} (${listings.length})`
                : `${pick('All Available Farm Equipment', 'అందుబాటులో ఉన్న అన్ని వ్యవసాయ యంత్రాలు', 'सभी उपलब्ध कृषि यंत्र')} (${listings.length})`}
            </h2>
          </div>

          {loading ? (
            <div className="card">{pick('Loading farm equipment...', 'వ్యవసాయ యంత్రాలు లోడ్ అవుతున్నాయి...', 'कृषि यंत्र लोड हो रहे हैं...')}</div>
          ) : listings.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              <Tractor size={40} color="#94a3b8" />
              <h3>{pick('No matching machinery found', 'సరిపోలిన యంత్రాలు కనుగొనబడలేదు', 'कोई मेल खाने वाला यंत्र नहीं मिला')}</h3>
              <p style={{ color: 'var(--text-secondary)' }}>{pick('Try clearing some filters or search in another district.', 'దయచేసి కొన్ని ఫిల్టర్లను తొలగించి లేదా మరొక జిల్లాలో ప్రయత్నించండి.', 'कुछ फ़िल्टर हटाकर या किसी अन्य जिले में खोजकर देखें।')}</p>
              <button type="button" onClick={clearFilters} className="btn btn-primary">{pick('Reset Filters', 'ఫిల్టర్లు రీసెట్ చేయండి', 'फ़िल्टर रीसेट करें')}</button>
            </div>
          ) : (
            <div className="grid-4" style={{ gap: 16 }}>
              {listings.map((item) => (
                <EquipmentCard key={item.equipment_id} item={item} pick={pick} pickName={pickName} />
              ))}
            </div>
          )}
        </section>

        {/* CURATED DISCOVERY SECTIONS */}
        {!hasActiveFilter && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            {[
              { title: pick('Available Nearby Equipment', 'సమీపంలో అందుబాటులో ఉన్న యంత్రాలు', 'आस-पास उपलब्ध यंत्र'), list: sections.nearby },
              { title: pick('Popular Equipment', 'ప్రజాదరణ పొందిన యంత్రాలు', 'लोकप्रिय कृषि यंत्र'), list: sections.popular },
              { title: pick('Recommended High-Rated Equipment', 'అధిక రేటింగ్ పొందిన యంత్రాలు', 'उच्च रेटिंग वाले अनुशंसित यंत्र'), list: sections.recommended },
              { title: pick('Recently Added Machinery', 'ఇటీవల చేర్చిన యంత్రాలు', 'हाल ही में जोड़े गए यंत्र'), list: sections.recentlyAdded },
            ].map(
              (sec) =>
                sec.list &&
                sec.list.length > 0 && (
                  <section key={sec.title}>
                    <h2 style={{ margin: '0 0 12px', fontSize: '1.22rem', fontWeight: 800 }}>{sec.title}</h2>
                    <div className="grid-3" style={{ gap: 16 }}>
                      {sec.list.slice(0, 3).map((item) => (
                        <EquipmentCard key={`${sec.title}-${item.equipment_id}`} item={item} pick={pick} pickName={pickName} />
                      ))}
                    </div>
                  </section>
                )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
