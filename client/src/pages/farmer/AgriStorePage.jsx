import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Store, Search, MapPin, Phone, CheckCircle2, Send, Scale, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';

export default function AgriStorePage() {
  const { lang, pick } = useLanguage();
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
      setMsg(`Enquiry #${res.enquiryId} sent to ${selectedProd.product.seller_name}!`);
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
              {pick('Agricultural Store (Verified Input Shops)', 'వ్యవసాయ దుకాణం (విత్తనాలు, ఎరువులు, మందులు)')}
            </h1>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              {pick('Compare verified Seeds, Fertilizers, Pesticides & Equipment near your farm', 'మీ సమీపంలోని లైసెన్స్ పొందిన దుకాణాల ధరలను పోల్చి విచారణ పంపండి')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setView('PRODUCTS')} className={`btn ${view === 'PRODUCTS' ? 'btn-primary' : 'btn-outline'}`}>Products</button>
            <button type="button" onClick={() => setView('SELLERS')} className={`btn ${view === 'SELLERS' ? 'btn-primary' : 'btn-outline'}`}>Nearby Shops</button>
            {user && <button type="button" onClick={() => setView('ENQUIRIES')} className={`btn ${view === 'ENQUIRIES' ? 'btn-primary' : 'btn-outline'}`}>My Enquiries</button>}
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
              All Inputs
            </button>
            {categories.map((c) => (
              <button key={c.category_code} type="button" onClick={() => setFilters({ ...filters, category: c.category_code })} className={`btn ${filters.category === c.category_code ? 'btn-primary' : 'btn-outline'}`}>
                {pick(c.name_en, c.name_te)}
              </button>
            ))}
          </div>

          {/* Search & Filters */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="grid-4">
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <Search size={18} color="var(--text-muted)" />
                <input className="input-control" placeholder="Search crop, seed, brand..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
              </div>
              <input className="input-control" placeholder="Filter by Brand" value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })} />
              <select className="input-control" value={filters.districtId} onChange={(e) => setFilters({ ...filters, districtId: e.target.value, mandalId: '' })}>
                <option value="">All Districts</option>
                {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>)}
              </select>
              <select className="input-control" value={filters.mandalId} onChange={(e) => setFilters({ ...filters, mandalId: e.target.value })}>
                <option value="">All Mandals</option>
                {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pick(m.mandal_name_en, m.mandal_name_te)}</option>)}
              </select>
              <input type="number" className="input-control" placeholder="Min Price (₹)" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
              <input type="number" className="input-control" placeholder="Max Price (₹)" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
              <select className="input-control" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                <option value="nearest">Sort: Nearest Seller</option>
                <option value="price_asc">Sort: Price Low to High</option>
                <option value="price_desc">Sort: Price High to Low</option>
                <option value="recent">Sort: Recently Added</option>
              </select>
              <select className="input-control" value={filters.availableOnly} onChange={(e) => setFilters({ ...filters, availableOnly: e.target.value })}>
                <option value="true">In Stock Only</option>
                <option value="false">Show All</option>
              </select>
            </div>
          </div>

          {/* Side-by-Side Price Comparison Bar */}
          {comparedProducts.length > 0 && (
            <div className="card" style={{ marginBottom: 16, background: 'var(--bg-mint)', borderColor: 'var(--green-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong><Scale size={16} /> Price Comparison ({comparedProducts.length}/3)</strong>
                <button type="button" onClick={() => setCompareIds([])} className="btn btn-outline" style={{ minHeight: 32, padding: '2px 10px' }}>Clear</button>
              </div>
              <div className="grid-3">
                {comparedProducts.map((cp) => (
                  <div key={cp.listing_id} className="card" style={{ padding: 10 }}>
                    <strong>{pick(cp.product_name_en, cp.product_name_te)}</strong>
                    <div>{cp.brand} • {cp.pack_size}</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green-primary)' }}>₹{cp.selling_price}</div>
                    <div style={{ fontSize: '0.84rem' }}>{cp.seller_name} ({cp.distanceKm !== null ? `${cp.distanceKm} km` : cp.district_name_en})</div>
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
                  <span className="badge badge-blue">{pick(p.category_name_en, p.category_name_te)}</span>
                  <span className="badge badge-green"><CheckCircle2 size={12} /> Verified Shop</span>
                </div>
                <strong style={{ fontSize: '1.08rem' }}>{pick(p.product_name_en, p.product_name_te)}</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {p.brand} • {p.manufacturer} • {p.pack_size}
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--green-primary)' }}>₹{p.selling_price}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontSize: '0.78rem', color: '#334155' }}>
                  {p.crop_name && <span className="badge" style={{ background: '#f1f5f9' }}>Crop: {p.crop_name}</span>}
                  {p.variety_name && <span className="badge" style={{ background: '#f1f5f9' }}>Variety: {p.variety_name}</span>}
                  {p.npk_composition && <span className="badge" style={{ background: '#f1f5f9' }}>NPK: {p.npk_composition}</span>}
                  {p.active_ingredient && <span className="badge" style={{ background: '#f1f5f9' }}>{p.active_ingredient}</span>}
                  {p.equipment_model && <span className="badge" style={{ background: '#f1f5f9' }}>Model: {p.equipment_model}</span>}
                  {p.batch_number && <span className="badge" style={{ background: '#f1f5f9' }}>Batch: {p.batch_number}</span>}
                  {p.expiry_date && <span className="badge" style={{ background: '#f1f5f9' }}>Exp: {p.expiry_date}</span>}
                </div>
                {p.description_text && <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{p.description_text}</div>}
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <Store size={14} style={{ verticalAlign: 'middle' }} /> {p.seller_name} • {p.mandal_name_en}, {p.district_name_en}
                  {p.distanceKm !== null && ` (${p.distanceKm} km)`}
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: p.available_stock > 0 ? '#15803d' : '#dc2626' }}>
                  {p.available_stock > 0 ? `In Stock (${p.available_stock})` : 'Out of Stock'}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button type="button" onClick={() => openDetail(p.listing_id)} className="btn btn-primary" style={{ flex: 1 }}>Details & Enquire</button>
                  <button type="button" onClick={() => toggleCompare(p.listing_id)} className="btn btn-outline" style={{ padding: '6px 10px' }} title="Compare">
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
                <span className="badge badge-green">Verified Shop</span>
              </div>
              <div>Owner: {s.owner_name} • {s.active_products_count} Approved Products</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <MapPin size={14} /> {s.shop_address}, {s.village_name_en}, {s.mandal_name_en}, {s.district_name_en}
                {s.distanceKm !== null && ` (${s.distanceKm} km away)`}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <a href={`tel:${s.mobile_number}`} className="btn btn-secondary"><Phone size={16} /> Call {s.mobile_number}</a>
                <button type="button" onClick={() => { setFilters({ ...filters, search: s.business_name }); setView('PRODUCTS'); }} className="btn btn-primary">View Shop Catalog</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'ENQUIRIES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>My Store Enquiries ({myEnquiries.length})</h2>
          {myEnquiries.map((e) => (
            <div key={e.enquiry_id} className="card" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>#{e.enquiry_id} • {e.product_name_en} ({e.pack_size}) — {e.seller_name}</strong>
                <span className="badge badge-green">{e.status}</span>
              </div>
              <div>Requested Qty: {e.required_quantity} • Listed Price: ₹{e.selling_price}</div>
              {e.seller_response_price && <div>Seller Quote: <strong>₹{e.seller_response_price}</strong> — {e.seller_response_note}</div>}
              <a href={`tel:${e.seller_mobile}`} className="btn btn-secondary" style={{ marginTop: 8, minHeight: 36 }}><Phone size={15} /> Call Shop</a>
            </div>
          ))}
        </div>
      )}

      {/* Product Detail + Send Enquiry Modal */}
      {selectedProd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 16 }}>
          <div className="card" style={{ maxWidth: 640, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>{selectedProd.product.product_name_en}</h2>
              <button type="button" onClick={() => setSelectedProd(null)} className="btn btn-outline" style={{ minHeight: 36, padding: 6 }}><X size={18} /></button>
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>
              {selectedProd.product.brand} • {selectedProd.product.manufacturer} • Pack: {selectedProd.product.pack_size}
            </p>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-primary)', marginBottom: 10 }}>₹{selectedProd.product.selling_price}</div>
            {selectedProd.product.npk_composition && <div>NPK Composition: <strong>{selectedProd.product.npk_composition}</strong></div>}
            {selectedProd.product.active_ingredient && <div>Active Ingredient: <strong>{selectedProd.product.active_ingredient}</strong> ({selectedProd.product.target_crop})</div>}
            {selectedProd.product.approved_label_info && <div className="alert alert-info" style={{ marginTop: 8 }}>{selectedProd.product.approved_label_info}</div>}

            <div className="card" style={{ background: 'var(--bg-mint)', margin: '12px 0' }}>
              <strong>Seller: {selectedProd.product.seller_name}</strong>
              <div>{selectedProd.product.shop_address}, {selectedProd.product.mandal_name_en}</div>
              <a href={`tel:${selectedProd.product.seller_mobile}`} style={{ fontWeight: 800, color: 'var(--green-primary)' }}>📞 {selectedProd.product.seller_mobile}</a>
            </div>

            {user ? (
              <form onSubmit={sendEnquiry}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">Required Quantity *</label>
                    <input type="number" min="1" required className="input-control" value={enqForm.requiredQuantity} onChange={(e) => setEnqForm({ ...enqForm, requiredQuantity: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Expected Price (Optional ₹)</label>
                    <input type="number" className="input-control" value={enqForm.expectedPrice} onChange={(e) => setEnqForm({ ...enqForm, expectedPrice: e.target.value })} />
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">Message to Shop</label>
                  <input className="input-control" value={enqForm.messageText} onChange={(e) => setEnqForm({ ...enqForm, messageText: e.target.value })} placeholder="Ask about pickup, batch expiry, or delivery" />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={16} /> Send Enquiry to Seller
                </button>
              </form>
            ) : (
              <div className="alert alert-info">Please login as Farmer to send an enquiry.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
