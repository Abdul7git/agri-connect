import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Store, Search, MapPin, Phone, CheckCircle2, Send, Scale, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';

const STORE_CAT_HI = {
  SEEDS: 'बीज',
  FERTILIZERS: 'उर्वरक',
  PESTICIDES: 'कीटनाशक',
  EQUIPMENT: 'कृषि उपकरण',
  Seeds: 'बीज',
  Fertilizers: 'उर्वरक',
  Pesticides: 'कीटनाशक',
  'Agricultural Equipment': 'कृषि उपकरण',
};

const STORE_PROD_HI = {
  'Guntur Teja (S17) Chilli Seeds': 'गुंटूर तेजा (S17) मिर्च के बीज',
  'BPT 5204 Sona Masoori Certified Seed': 'BPT 5204 सोना मसूरी प्रमाणित बीज',
  'BG-II Cotton Hybrid Seed': 'BG-II हाइब्रिड कपास के बीज',
  'Hybrid Yellow Maize Seeds': 'हाइब्रिड पीला मक्का बीज',
  'Neem Coated Urea (46% N)': 'नीम कोटेड यूरिया (46% N)',
  'DAP 18-46-0 Granular': 'DAP 18-46-0 दानेदार',
  'Water Soluble NPK 19-19-19': 'पानी में घुलनशील NPK 19-19-19',
  'Zinc Sulphate Monohydrate (33% Zn)': 'जिंक सल्फेट मोनोहाइड्रेट (33% Zn)',
  'Neem Biopesticide (Azadirachtin 1500 ppm)': 'नीम जैव कीटनाशक (एज़ाडिरैक्टिन 1500 ppm)',
  'Copper Oxychloride 50% WP Fungicide': 'कॉपर ऑक्सीक्लोराइड 50% WP फफूंदनाशक',
  '16L Heavy-Duty Battery Knapsack Sprayer': '16 लीटर हेवी-ड्यूटी बैटरी स्प्रेयर',
  '1-Acre Inline Drip Irrigation Kit (16mm)': '1-एकड़ इनलाइन ड्रिप सिंचाई किट (16mm)',
};

const HI_ENQUIRY_STATUS = {
  PENDING: 'लंबित',
  NEW: 'नई',
  RESPONDED: 'उत्तर दिया गया',
  QUOTED: 'भाव दिया गया',
  CONTACTED: 'संपर्क किया गया',
  CLOSED: 'बंद',
};

export default function AgriStorePage() {
  const { pick, pickName } = useLanguage();
  const { user, farmerProfile } = useAuth();
  const { districts, mandals } = useMasterData();
  const [searchParams] = useSearchParams();

  const [view, setView] = useState('PRODUCTS'); // PRODUCTS | SELLERS | ENQUIRIES
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [myEnquiries, setMyEnquiries] = useState([]);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    search: searchParams.get('search') || searchParams.get('q') || '',
    crop: '',
    brand: '',
    districtId: '',
    mandalId: '',
    minPrice: '',
    maxPrice: '',
    availableOnly: 'true',
    sort: 'nearest',
  });

  useEffect(() => {
    const cat = searchParams.get('category') || '';
    const q = searchParams.get('search') || searchParams.get('q') || '';
    setFilters((prev) => ({ ...prev, category: cat || prev.category, search: q }));
  }, [searchParams]);

  const [selectedProd, setSelectedProd] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [enqForm, setEnqForm] = useState({ requiredQuantity: '5', expectedPrice: '', messageText: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    apiRequest('/agri-store/categories').then((d) => setCategories(d.categories || [])).catch(() => {});
  }, []);

  const loadProducts = async () => {
    try {
      const qs = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null) qs.set(k, String(v));
      });
      const d = await apiRequest(`/agri-store/products?${qs.toString()}`);
      setProducts(d.products || []);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    if (view === 'PRODUCTS') loadProducts();
    if (view === 'SELLERS') {
      apiRequest(`/agri-store/sellers${filters.districtId ? `?districtId=${filters.districtId}` : ''}`)
        .then((d) => setSellers(d.sellers || []))
        .catch(() => {});
    }
    if (view === 'ENQUIRIES' && user) {
      apiRequest('/agri-store/enquiries/my').then((d) => setMyEnquiries(d.enquiries || [])).catch(() => {});
    }
  }, [view, filters]);

  const openDetail = async (id) => {
    const d = await apiRequest(`/agri-store/products/${id}`);
    setSelectedProd(d);
    setMsg('');
  };

  const sendEnquiry = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest('/agri-store/enquiries', {
        method: 'POST',
        body: {
          listingId: selectedProd.product.listing_id,
          requiredQuantity: Number(enqForm.requiredQuantity),
          expectedPrice: enqForm.expectedPrice ? Number(enqForm.expectedPrice) : null,
          messageText: enqForm.messageText,
        },
      });
      setMsg(
        pick(
          `Enquiry #${res.enquiryId} sent to ${selectedProd.product.seller_name}!`,
          `విచారణ #${res.enquiryId} ${selectedProd.product.seller_name}కు పంపబడింది!`,
          `पूछताछ #${res.enquiryId} ${selectedProd.product.seller_name} को भेज दी गई है!`
        )
      );
      setSelectedProd(null);
      setEnqForm({ requiredQuantity: '5', expectedPrice: '', messageText: '' });
    } catch (e) {
      setErr(e.message);
    }
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev));
  };

  const comparedProducts = products.filter((p) => compareIds.includes(p.listing_id));
  const filteredMandals = mandals.filter((m) => String(m.district_id) === String(filters.districtId));

  return (
    <div className="container" style={{ padding: '20px 16px 64px' }}>
      <div className="card" style={{ marginBottom: 18, background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)', borderColor: '#bfdbfe' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800 }}>
              <Store size={24} style={{ verticalAlign: 'middle', marginRight: 8, color: '#1d4ed8' }} />
              {pick('Agricultural Store (Verified Input Shops)', 'వ్యవసాయ దుకాణం (విత్తనాలు, ఎరువులు, మందులు)', 'कृषि इनपुट स्टोर (सत्यापित दुकानें)')}
            </h1>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              {pick(
                'Compare verified Seeds, Fertilizers, Pesticides & Equipment near your farm',
                'మీ సమీపంలోని లైసెన్స్ పొందిన దుకాణాల ధరలను పోల్చి విచారణ పంపండి',
                'अपने खेत के पास सत्यापित बीज, उर्वरक, कीटनाशक और उपकरणों की तुलना करें'
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setView('PRODUCTS')} className={`btn ${view === 'PRODUCTS' ? 'btn-primary' : 'btn-outline'}`}>{pick('Products', 'ఉత్పత్తులు', 'उत्पाद')}</button>
            <button type="button" onClick={() => setView('SELLERS')} className={`btn ${view === 'SELLERS' ? 'btn-primary' : 'btn-outline'}`}>{pick('Nearby Shops', 'సమీప దుకాణాలు', 'पास की दुकानें')}</button>
            {user && <button type="button" onClick={() => setView('ENQUIRIES')} className={`btn ${view === 'ENQUIRIES' ? 'btn-primary' : 'btn-outline'}`}>{pick('My Enquiries', 'నా విచారణలు', 'मेरी पूछताछ')}</button>}
          </div>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {view === 'PRODUCTS' && (
        <>
          {/* Category Pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <button type="button" onClick={() => setFilters({ ...filters, category: '' })} className={`btn ${filters.category === '' ? 'btn-primary' : 'btn-outline'}`}>
              {pick('All Inputs', 'అన్నీ', 'सभी उत्पाद')}
            </button>
            {categories.map((c) => (
              <button key={c.category_code} type="button" onClick={() => setFilters({ ...filters, category: c.category_code })} className={`btn ${filters.category === c.category_code ? 'btn-primary' : 'btn-outline'}`}>
                {pick(c.name_en, c.name_te, STORE_CAT_HI[c.category_code] || STORE_CAT_HI[c.name_en])}
              </button>
            ))}
          </div>

          {/* Search & Filters */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="grid-4">
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <Search size={18} color="var(--text-muted)" />
                <input className="input-control" placeholder={pick('Search crop, seed, brand...', 'పంట, విత్తనం, బ్రాండ్ వెతకండి...', 'फसल, बीज, ब्रांड खोजें...')} value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
              </div>
              <input className="input-control" placeholder={pick('Filter by Brand', 'బ్రాండ్ ద్వారా ఫిల్టర్', 'ब्रांड से फ़िल्टर करें')} value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })} />
              <select className="input-control" value={filters.districtId} onChange={(e) => setFilters({ ...filters, districtId: e.target.value, mandalId: '' })}>
                <option value="">{pick('All Districts', 'అన్ని జిల్లాలు', 'सभी जिले')}</option>
                {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
              </select>
              <select className="input-control" value={filters.mandalId} onChange={(e) => setFilters({ ...filters, mandalId: e.target.value })}>
                <option value="">{pick('All Mandals', 'అన్ని మండలాలు', 'सभी मंडल')}</option>
                {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te)}</option>)}
              </select>
              <input type="number" className="input-control" placeholder={pick('Min Price (₹)', 'కనీస ధర (₹)', 'न्यूनतम मूल्य (₹)')} value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
              <input type="number" className="input-control" placeholder={pick('Max Price (₹)', 'గరిష్ట ధర (₹)', 'अधिकतम मूल्य (₹)')} value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
              <select className="input-control" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                <option value="nearest">{pick('Sort: Nearest Seller', 'క్రమం: సమీప దుకాణం', 'क्रम: निकटतम विक्रेता')}</option>
                <option value="price_asc">{pick('Sort: Price Low to High', 'క్రమం: తక్కువ నుండి ఎక్కువ ధర', 'क्रम: कम से अधिक कीमत')}</option>
                <option value="price_desc">{pick('Sort: Price High to Low', 'క్రమం: ఎక్కువ నుండి తక్కువ ధర', 'क्रम: अधिक से कम कीमत')}</option>
                <option value="recent">{pick('Sort: Recently Added', 'క్రమం: కొత్తగా చేర్చినవి', 'क्रम: हाल ही में जोड़े गए')}</option>
              </select>
              <select className="input-control" value={filters.availableOnly} onChange={(e) => setFilters({ ...filters, availableOnly: e.target.value })}>
                <option value="true">{pick('In Stock Only', 'స్టాక్ ఉన్నవి మాత్రమే', 'केवल स्टॉक में उपलब्ध')}</option>
                <option value="false">{pick('Show All', 'అన్నీ చూపించు', 'सभी दिखाएं')}</option>
              </select>
            </div>
          </div>

          {/* Side-by-Side Price Comparison Bar */}
          {comparedProducts.length > 0 && (
            <div className="card" style={{ marginBottom: 16, background: 'var(--bg-mint)', borderColor: 'var(--green-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong><Scale size={16} /> {pick('Price Comparison', 'ధరల పోలిక', 'मूल्य तुलना')} ({comparedProducts.length}/3)</strong>
                <button type="button" onClick={() => setCompareIds([])} className="btn btn-outline" style={{ minHeight: 32, padding: '2px 10px' }}>{pick('Clear', 'క్లియర్', 'हटाएं')}</button>
              </div>
              <div className="grid-3">
                {comparedProducts.map((cp) => (
                  <div key={cp.listing_id} className="card" style={{ padding: 10 }}>
                    <strong>{pickName(cp.product_name_en, cp.product_name_te, STORE_PROD_HI[cp.product_name_en])}</strong>
                    <div>{cp.brand} • {cp.pack_size}</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green-primary)' }}>₹{cp.selling_price}</div>
                    <div style={{ fontSize: '0.84rem' }}>
                      {cp.seller_name} ({cp.distanceKm !== null ? `${cp.distanceKm} ${pick('km', 'కి.మీ', 'किमी')}` : pickName(cp.district_name_en, cp.district_name_te)})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Product Discovery Grid */}
          <div className="grid-3">
            {products.map((p) => (
              <div key={p.listing_id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <img
                  src={p.primary_image_url || '/crops/cat-commercial.svg'}
                  alt={p.product_name_en}
                  onError={(e) => {
                    e.currentTarget.src = '/crops/cat-commercial.svg';
                  }}
                  style={{ width: '100%', height: 155, objectFit: 'cover', borderRadius: 10, background: 'var(--bg-mint)' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-blue">{pick(p.category_name_en, p.category_name_te, STORE_CAT_HI[p.category_name_en] || STORE_CAT_HI[p.category_code])}</span>
                  <span className="badge badge-green"><CheckCircle2 size={12} /> {pick('Verified Shop', 'ధృవీకరించబడిన దుకాణం', 'सत्यापित दुकान')}</span>
                </div>
                <strong style={{ fontSize: '1.08rem' }}>{pickName(p.product_name_en, p.product_name_te, STORE_PROD_HI[p.product_name_en])}</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {p.brand} • {p.manufacturer} • {p.pack_size}
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--green-primary)' }}>₹{p.selling_price}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontSize: '0.78rem', color: '#334155' }}>
                  {p.crop_name && <span className="badge" style={{ background: '#f1f5f9' }}>{pick('Crop:', 'పంట:', 'फसल:')} {p.crop_name}</span>}
                  {p.variety_name && <span className="badge" style={{ background: '#f1f5f9' }}>{pick('Variety:', 'రకం:', 'किस्म:')} {p.variety_name}</span>}
                  {p.npk_composition && <span className="badge" style={{ background: '#f1f5f9' }}>NPK: {p.npk_composition}</span>}
                  {p.active_ingredient && <span className="badge" style={{ background: '#f1f5f9' }}>{p.active_ingredient}</span>}
                  {p.equipment_model && <span className="badge" style={{ background: '#f1f5f9' }}>{pick('Model:', 'మోడల్:', 'मॉडल:')} {p.equipment_model}</span>}
                  {p.batch_number && <span className="badge" style={{ background: '#f1f5f9' }}>{pick('Batch:', 'బ్యాచ్:', 'बैच:')} {p.batch_number}</span>}
                  {p.expiry_date && <span className="badge" style={{ background: '#f1f5f9' }}>{pick('Exp:', 'గడువు:', 'समाप्ति:')} {p.expiry_date}</span>}
                </div>
                {p.description_text && <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{p.description_text}</div>}
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <Store size={14} style={{ verticalAlign: 'middle' }} /> {p.seller_name} • {pickName(p.mandal_name_en, p.mandal_name_te)}, {pickName(p.district_name_en, p.district_name_te)}
                  {p.distanceKm !== null && ` (${p.distanceKm} ${pick('km', 'కి.మీ', 'किमी')})`}
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: p.available_stock > 0 ? '#15803d' : '#dc2626' }}>
                  {p.available_stock > 0
                    ? pick(`In Stock (${p.available_stock})`, `స్టాక్ ఉంది (${p.available_stock})`, `स्टॉक में (${p.available_stock})`)
                    : pick('Out of Stock', 'స్టాక్ లేదు', 'स्टॉक समाप्त')}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button type="button" onClick={() => openDetail(p.listing_id)} className="btn btn-primary" style={{ flex: 1 }}>{pick('Details & Enquire', 'వివరాలు & విచారణ', 'विवरण और पूछताछ')}</button>
                  <button type="button" onClick={() => toggleCompare(p.listing_id)} className="btn btn-outline" style={{ padding: '6px 10px' }} title={pick('Compare', 'పోల్చండి', 'तुलना करें')}>
                    <Scale size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {view === 'SELLERS' && (
        <div className="grid-2">
          {sellers.map((s) => (
            <div key={s.seller_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '1.15rem' }}>{s.business_name}</strong>
                <span className="badge badge-green">{pick('Verified Shop', 'ధృవీకరించబడిన దుకాణం', 'सत्यापित दुकान')}</span>
              </div>
              <div>{pick('Owner:', 'యజమాని:', 'मालिक:')} {s.owner_name} • {s.active_products_count} {pick('Approved Products', 'ఆమోదించబడిన ఉత్పత్తులు', 'स्वीकृत उत्पाद')}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <MapPin size={14} /> {s.shop_address}, {pickName(s.village_name_en, s.village_name_te)}, {pickName(s.mandal_name_en, s.mandal_name_te)}, {pickName(s.district_name_en, s.district_name_te)}
                {s.distanceKm !== null && ` (${s.distanceKm} ${pick('km away', 'కి.మీ దూరంలో', 'किमी दूर')})`}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <a href={`tel:${s.mobile_number}`} className="btn btn-secondary"><Phone size={16} /> {pick('Call', 'కాల్', 'कॉल करें')} {s.mobile_number}</a>
                <button type="button" onClick={() => { setFilters({ ...filters, search: s.business_name }); setView('PRODUCTS'); }} className="btn btn-primary">{pick('View Shop Catalog', 'దుకాణం ఉత్పత్తులు చూడండి', 'दुकान के उत्पाद देखें')}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'ENQUIRIES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('My Store Enquiries', 'నా దుకాణ విచారణలు', 'मेरी स्टोर पूछताछ')} ({myEnquiries.length})</h2>
          {myEnquiries.map((e) => (
            <div key={e.enquiry_id} className="card" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>#{e.enquiry_id} • {pickName(e.product_name_en, e.product_name_te, STORE_PROD_HI[e.product_name_en])} ({e.pack_size}) — {e.seller_name}</strong>
                <span className="badge badge-green">{pick(e.status, e.status, HI_ENQUIRY_STATUS[e.status] || e.status)}</span>
              </div>
              <div>{pick('Requested Qty:', 'కోరిన పరిమాణం:', 'मांगी गई मात्रा:')} {e.required_quantity} • {pick('Listed Price:', 'జాబితా ధర:', 'सूचीबद्ध कीमत:')} ₹{e.selling_price}</div>
              {e.seller_response_price && <div>{pick('Seller Quote:', 'విక్రేత ధర:', 'विक्रेता का भाव:')} <strong>₹{e.seller_response_price}</strong> — {e.seller_response_note}</div>}
              <a href={`tel:${e.seller_mobile}`} className="btn btn-secondary" style={{ marginTop: 8, minHeight: 36 }}><Phone size={15} /> {pick('Call Shop', 'దుకాణానికి కాల్ చేయండి', 'दुकान पर कॉल करें')}</a>
            </div>
          ))}
        </div>
      )}

      {/* Product Detail + Send Enquiry Modal */}
      {selectedProd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 16 }}>
          <div className="card" style={{ maxWidth: 640, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>{pickName(selectedProd.product.product_name_en, selectedProd.product.product_name_te, STORE_PROD_HI[selectedProd.product.product_name_en])}</h2>
              <button type="button" onClick={() => setSelectedProd(null)} className="btn btn-outline" style={{ minHeight: 36, padding: 6 }}><X size={18} /></button>
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>
              {selectedProd.product.brand} • {selectedProd.product.manufacturer} • {pick('Pack:', 'ప్యాక్:', 'पैक:')} {selectedProd.product.pack_size}
            </p>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-primary)', marginBottom: 10 }}>₹{selectedProd.product.selling_price}</div>
            {selectedProd.product.npk_composition && <div>{pick('NPK Composition:', 'NPK కూర్పు:', 'NPK संरचना:')} <strong>{selectedProd.product.npk_composition}</strong></div>}
            {selectedProd.product.active_ingredient && <div>{pick('Active Ingredient:', 'క్రియాశీల పదార్ధం:', 'सक्रिय तत्व:')} <strong>{selectedProd.product.active_ingredient}</strong> ({selectedProd.product.target_crop})</div>}
            {selectedProd.product.approved_label_info && <div className="alert alert-info" style={{ marginTop: 8 }}>{selectedProd.product.approved_label_info}</div>}

            <div className="card" style={{ background: 'var(--bg-mint)', margin: '12px 0' }}>
              <strong>{pick('Seller:', 'విక్రేత:', 'विक्रेता:')} {selectedProd.product.seller_name}</strong>
              <div>{selectedProd.product.shop_address}, {pickName(selectedProd.product.mandal_name_en, selectedProd.product.mandal_name_te)}</div>
              <a href={`tel:${selectedProd.product.seller_mobile}`} style={{ fontWeight: 800, color: 'var(--green-primary)' }}>📞 {selectedProd.product.seller_mobile}</a>
            </div>

            {user ? (
              <form onSubmit={sendEnquiry}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">{pick('Required Quantity *', 'అవసరమైన పరిమాణం *', 'आवश्यक मात्रा *')}</label>
                    <input type="number" min="1" required className="input-control" value={enqForm.requiredQuantity} onChange={(e) => setEnqForm({ ...enqForm, requiredQuantity: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Expected Price (Optional ₹)', 'ఆశించే ధర (ఐచ్ఛికం ₹)', 'अपेक्षित कीमत (वैकल्पिक ₹)')}</label>
                    <input type="number" className="input-control" value={enqForm.expectedPrice} onChange={(e) => setEnqForm({ ...enqForm, expectedPrice: e.target.value })} />
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">{pick('Message to Shop', 'దుకాణానికి సందేశం', 'दुकान को संदेश')}</label>
                  <input className="input-control" value={enqForm.messageText} onChange={(e) => setEnqForm({ ...enqForm, messageText: e.target.value })} placeholder={pick('Ask about pickup, batch expiry, or delivery', 'పికప్, బ్యాచ్ గడువు లేదా డెలివరీ గురించి అడగండి', 'पिकअप, बैच की समाप्ति तिथि या डिलीवरी के बारे में पूछें')} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={16} /> {pick('Send Enquiry to Seller', 'విక్రేతకు విచారణ పంపండి', 'विक्रेता को पूछताछ भेजें')}
                </button>
              </form>
            ) : (
              <div className="alert alert-info">{pick('Please login as Farmer to send an enquiry.', 'విచారణ పంపడానికి దయచేసి రైతుగా లాగిన్ అవ్వండి.', 'पूछताछ भेजने के लिए कृपया किसान के रूप में लॉगिन करें।')}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
