import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, Store, PlusCircle, Package, Boxes, MessageSquare, ShoppingBag,
  BarChart3, ShieldCheck, Bell, Settings, AlertTriangle, CheckCircle2, Trash2, Edit3,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import SellerProductAdsStrip from '../../components/SellerProductAdsStrip';

const MENU = [
  { id: 'DASHBOARD', label: 'Dashboard', te: 'డాష్‌బోర్డ్', icon: LayoutDashboard },
  { id: 'PROFILE', label: 'My Shop Profile', te: 'నా దుకాణం', icon: Store },
  { id: 'ADD_PRODUCT', label: 'Add New Product', te: 'కొత్త ఉత్పత్తి', icon: PlusCircle },
  { id: 'PRODUCTS', label: 'Manage Products', te: 'ఉత్పత్తుల నిర్వహణ', icon: Package },
  { id: 'INVENTORY', label: 'Inventory Management', te: 'స్టాక్ & బ్యాచ్‌లు', icon: Boxes },
  { id: 'ENQUIRIES', label: 'Farmer Enquiries', te: 'రైతు విచారణలు', icon: MessageSquare },
  { id: 'ORDERS', label: 'Orders', te: 'ఆర్డర్లు', icon: ShoppingBag },
  { id: 'REPORTS', label: 'Sales Reports', te: 'అమ్మకాల నివేదికలు', icon: BarChart3 },
  { id: 'LICENCES', label: 'Licence Management', te: 'లైసెన్స్‌లు', icon: ShieldCheck },
  { id: 'NOTIFICATIONS', label: 'Notifications', te: 'సమాచారం', icon: Bell },
  { id: 'SETTINGS', label: 'Settings', te: 'సెట్టింగ్‌లు', icon: Settings },
];

const CATEGORIES = [
  { code: 'SEEDS', en: 'Seeds (విత్తనాలు)', desc: 'Paddy, Cotton, Chilli, Maize, Groundnut & Vegetable Seeds' },
  { code: 'FERTILIZERS', en: 'Fertilizers (ఎరువులు)', desc: 'Urea, DAP, NPK, Potash, Organic, Biofertilizers & Micronutrients' },
  { code: 'PESTICIDES', en: 'Pesticides (పురుగుమందులు)', desc: 'CIBRC Insecticides, Fungicides, Herbicides & Biopesticides' },
  { code: 'EQUIPMENT', en: 'Agricultural Equipment (పరికరాలు)', desc: 'Sprayers, Drip Irrigation, Water Pumps, Tools & Accessories' },
];

export default function SellerDashboardPage() {
  const { lang } = useLanguage();
  const { user, refreshMe } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section') || 'DASHBOARD';
  const setSection = (id) => {
    setError('');
    setMsg('');
    setSearchParams(id === 'DASHBOARD' ? {} : { section: id });
  };

  const [dash, setDash] = useState(null);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reports, setReports] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // 7-Step Add Product Wizard state
  const [step, setStep] = useState(1);
  const [prodForm, setProdForm] = useState({
    categoryCode: 'SEEDS',
    productNameEn: '',
    productNameTe: '',
    cropName: '',
    varietyName: '',
    brand: '',
    manufacturer: '',
    seedClass: 'F1 Hybrid',
    germinationPct: '',
    purityPct: '',
    npkComposition: '',
    productType: '',
    activeIngredient: '',
    formulation: '',
    targetCrop: '',
    registeredUses: '',
    approvedLabelInfo: '',
    equipmentModel: '',
    warrantyMonths: '',
    packSize: '',
    additionalPacksJson: '',
    sellingPrice: '',
    availableStock: '',
    lowStockThreshold: '10',
    descriptionText: '',
    batchNumber: '',
    mfgDate: '',
    expiryDate: '',
    licenceId: '',
  });
  const [prodImages, setProdImages] = useState([]);

  // Inventory form
  const [invForm, setInvForm] = useState({
    listingId: '',
    movementType: 'ADD_STOCK',
    qtyDelta: '',
    batchNumber: '',
    mfgDate: '',
    expiryDate: '',
    notes: '',
  });

  // Profile / Licence edit forms
  const [profileEdit, setProfileEdit] = useState({ businessName: '', ownerName: '', email: '', gstNumber: '', shopAddress: '' });
  const [licForm, setLicForm] = useState({ licenceType: 'SEED', licenceNumber: '', validUntil: '2028-12-31', issuingAuthority: 'Dept of Agriculture AP' });
  const [licFile, setLicFile] = useState(null);

  // Quick edit product price
  const [editProdId, setEditProdId] = useState(null);
  const [editProdPrice, setEditProdPrice] = useState('');

  // Enquiry response draft
  const [enqRespondId, setEnqRespondId] = useState(null);
  const [enqForm, setEnqForm] = useState({ status: 'Responded', sellerResponsePrice: '', sellerResponseNote: '', availabilityConfirmed: true, convertToOrder: false });

  const loadDashboard = async () => {
    try {
      const d = await apiRequest('/agri-seller/dashboard');
      setDash(d);
      if (d.sellerProfile) {
        setProfileEdit({
          businessName: d.sellerProfile.business_name || '',
          ownerName: d.sellerProfile.owner_name || '',
          email: d.sellerProfile.email || '',
          gstNumber: d.sellerProfile.gst_number || '',
          shopAddress: d.sellerProfile.shop_address || '',
        });
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const loadSectionData = async () => {
    try {
      await loadDashboard();
      if (section === 'PRODUCTS' || section === 'INVENTORY') {
        const p = await apiRequest('/agri-seller/products');
        setProducts(p.products || []);
        if (p.products?.[0] && !invForm.listingId) {
          setInvForm((prev) => ({ ...prev, listingId: String(p.products[0].listing_id) }));
        }
      }
      if (section === 'INVENTORY') setInventory(await apiRequest('/agri-seller/inventory'));
      if (section === 'ENQUIRIES') setEnquiries((await apiRequest('/agri-seller/enquiries')).enquiries || []);
      if (section === 'ORDERS') setOrders((await apiRequest('/agri-seller/orders')).orders || []);
      if (section === 'REPORTS') setReports(await apiRequest('/agri-seller/reports'));
      if (section === 'NOTIFICATIONS') setNotifications((await apiRequest('/agri-seller/notifications')).notifications || []);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadSectionData();
  }, [section]);

  const submitProductWizard = async () => {
    setError('');
    setMsg('');
    try {
      const fd = new FormData();
      Object.entries(prodForm).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, String(v));
      });
      for (const img of prodImages) fd.append('images', img);
      await apiRequest('/agri-seller/products', { method: 'POST', body: fd, isFormData: true });
      setMsg('Product uploaded and submitted for Admin approval!');
      setStep(1);
      setProdImages([]);
      setSection('PRODUCTS');
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleProductActive = async (p) => {
    await apiRequest(`/agri-seller/products/${p.listing_id}`, {
      method: 'PUT',
      body: { isActive: !p.is_active },
    });
    loadSectionData();
  };

  const saveEditPrice = async (id) => {
    await apiRequest(`/agri-seller/products/${id}`, {
      method: 'PUT',
      body: { sellingPrice: Number(editProdPrice) },
    });
    setEditProdId(null);
    setMsg('Product price updated!');
    loadSectionData();
  };

  const deleteProduct = async (id) => {
    await apiRequest(`/agri-seller/products/${id}`, { method: 'DELETE' });
    setMsg('Product removed / archived.');
    loadSectionData();
  };

  const submitInventory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/agri-seller/inventory', { method: 'POST', body: invForm });
      setMsg('Inventory updated successfully!');
      setInvForm((p) => ({ ...p, qtyDelta: '', batchNumber: '', notes: '' }));
      loadSectionData();
    } catch (e) {
      setError(e.message);
    }
  };

  const submitEnquiryResponse = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(`/agri-seller/enquiries/${enqRespondId}`, {
        method: 'PUT',
        body: {
          ...enqForm,
          sellerResponsePrice: enqForm.sellerResponsePrice ? Number(enqForm.sellerResponsePrice) : null,
        },
      });
      setMsg(enqForm.convertToOrder ? 'Enquiry converted to Confirmed Order and stock deducted!' : 'Enquiry response sent!');
      setEnqRespondId(null);
      loadSectionData();
    } catch (e) {
      setError(e.message);
    }
  };

  const submitProfileUpdate = async (e) => {
    e.preventDefault();
    await apiRequest('/agri-seller/profile', { method: 'PUT', body: profileEdit });
    await refreshMe();
    setMsg('Shop profile updated!');
    loadSectionData();
  };

  const submitNewLicence = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(licForm).forEach(([k, v]) => fd.append(k, String(v)));
    if (licFile) fd.append('document', licFile);
    await apiRequest('/agri-seller/licences', { method: 'POST', body: fd, isFormData: true });
    setMsg('New licence submitted for Admin verification!');
    setLicFile(null);
    loadSectionData();
  };

  const sellerProfile = dash?.sellerProfile;
  const approvalStatus = dash?.approvalStatus || 'PENDING';
  const stats = dash?.stats || {};

  return (
    <div className="container" style={{ padding: '20px 16px 64px', maxWidth: 1220 }}>
      {/* Header Banner */}
      <div className="card" style={{ marginBottom: 18, background: 'linear-gradient(135deg, #e8f5e9 0%, #ffffff 100%)', borderColor: 'var(--green-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
              <Store size={24} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--green-primary)' }} />
              {sellerProfile?.business_name || user?.full_name || 'Agri Input Seller Portal'}
            </h1>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {sellerProfile
                ? `${sellerProfile.owner_name} • ${sellerProfile.village_name_en}, ${sellerProfile.mandal_name_en}, ${sellerProfile.district_name_en}`
                : 'Complete your shop profile'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setSection('ADD_PRODUCT')} className="btn btn-primary">
              <PlusCircle size={18} />
              <span>{lang === 'te' ? 'కొత్త ఉత్పత్తిని జోడించండి' : 'Add New Product'}</span>
            </button>
            <span className={`badge ${approvalStatus === 'APPROVED' ? 'badge-green' : 'badge-amber'}`} style={{ padding: '8px 14px', fontSize: '0.9rem' }}>
              {approvalStatus === 'APPROVED' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              Shop Status: {approvalStatus}
            </span>
          </div>
        </div>
      </div>

      {approvalStatus !== 'APPROVED' && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <strong>Verification in progress:</strong> Your shop & licences are currently <strong>{approvalStatus}</strong>. Products can be uploaded once Admin approves your shop registration. You can review your profile and licences meanwhile.
        </div>
      )}

      {msg && <div className="alert alert-success">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* 11-Item Seller Navigation Bar */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {MENU.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSection(m.id)}
              className={`btn ${section === m.id ? 'btn-primary' : 'btn-outline'}`}
              style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.88rem' }}
            >
              <Icon size={16} />
              <span>{lang === 'te' ? m.te : m.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. DASHBOARD */}
      {section === 'DASHBOARD' && (
        <div className="grid-4">
          <button
            type="button"
            onClick={() => setSection('ADD_PRODUCT')}
            className="farmer-big-card primary-cta"
            style={{ textAlign: 'left', alignItems: 'flex-start', cursor: 'pointer' }}
          >
            <PlusCircle size={26} />
            <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>
              {lang === 'te' ? 'కొత్త ఉత్పత్తి జోడించండి' : 'Add New Product'}
            </div>
            <div style={{ fontSize: '0.82rem', opacity: 0.92 }}>
              {lang === 'te' ? 'విత్తనాలు, ఎరువులు, పురుగుమందులు, పరికరాలు' : 'Seeds, Fertilizers, Pesticides, Tools'}
            </div>
          </button>
          {[
            { label: 'Total Products', val: stats.totalProducts || 0, nav: 'PRODUCTS' },
            { label: 'Active Products', val: stats.activeProducts || 0, nav: 'PRODUCTS' },
            { label: 'Inactive Products', val: stats.inactiveProducts || 0, nav: 'PRODUCTS' },
            { label: 'Pending Approval', val: stats.pendingApproval || 0, nav: 'PRODUCTS' },
            { label: 'Total Farmer Enquiries', val: stats.totalFarmerEnquiries || 0, nav: 'ENQUIRIES' },
            { label: 'Orders Received', val: stats.ordersReceived || 0, nav: 'ORDERS' },
            { label: 'Low Stock Products', val: stats.lowStockProducts || 0, nav: 'INVENTORY' },
            { label: 'Expiring Batches (45d)', val: stats.expiringBatches || 0, nav: 'INVENTORY' },
          ].map((k) => (
            <button key={k.label} type="button" onClick={() => setSection(k.nav)} className="card" style={{ textAlign: 'left', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{k.label}</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 800, color: 'var(--green-primary)', marginTop: 4 }}>{k.val}</div>
            </button>
          ))}
        </div>
      )}

      {/* 2. MY SHOP PROFILE */}
      {section === 'PROFILE' && (
        <form onSubmit={submitProfileUpdate} className="card">
          <h2 style={{ marginTop: 0 }}>My Shop Profile</h2>
          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Business Name</label>
              <input className="input-control" value={profileEdit.businessName} onChange={(e) => setProfileEdit({ ...profileEdit, businessName: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Owner Name</label>
              <input className="input-control" value={profileEdit.ownerName} onChange={(e) => setProfileEdit({ ...profileEdit, ownerName: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input className="input-control" value={profileEdit.email} onChange={(e) => setProfileEdit({ ...profileEdit, email: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">GST Number</label>
              <input className="input-control" value={profileEdit.gstNumber} onChange={(e) => setProfileEdit({ ...profileEdit, gstNumber: e.target.value })} />
            </div>
          </div>
          <div className="input-group">
            <label className="input-label">Shop Address</label>
            <input className="input-control" value={profileEdit.shopAddress} onChange={(e) => setProfileEdit({ ...profileEdit, shopAddress: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">Update Profile</button>
        </form>
      )}

      {/* 3. ADD NEW PRODUCT (7-STEP WIZARD) */}
      {section === 'ADD_PRODUCT' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0 }}>Add New Agricultural Input Product</h2>
            <span className="badge badge-green">Step {step} of 7</span>
          </div>

          {step === 1 && (
            <div>
              <h3>Step 1: Select Product Category</h3>
              <div className="grid-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => { setProdForm({ ...prodForm, categoryCode: c.code }); setStep(2); }}
                    className={`farmer-big-card ${prodForm.categoryCode === c.code ? 'primary-cta' : ''}`}
                    style={{ textAlign: 'left', alignItems: 'flex-start' }}
                  >
                    <strong style={{ fontSize: '1.1rem' }}>{c.en}</strong>
                    <span style={{ fontSize: '0.85rem', opacity: 0.9 }}>{c.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3>Step 2: Enter {prodForm.categoryCode} Information</h3>
              <div className="grid-2">
                <div className="input-group">
                  <label className="input-label">Product Name (English) *</label>
                  <input className="input-control" value={prodForm.productNameEn} onChange={(e) => setProdForm({ ...prodForm, productNameEn: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Product Name (Telugu)</label>
                  <input className="input-control" value={prodForm.productNameTe} onChange={(e) => setProdForm({ ...prodForm, productNameTe: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Brand *</label>
                  <input className="input-control" value={prodForm.brand} onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Manufacturer *</label>
                  <input className="input-control" value={prodForm.manufacturer} onChange={(e) => setProdForm({ ...prodForm, manufacturer: e.target.value })} required />
                </div>
              </div>

              {prodForm.categoryCode === 'SEEDS' && (
                <div className="grid-3">
                  <div className="input-group"><label className="input-label">Crop Name</label><input className="input-control" value={prodForm.cropName} onChange={(e) => setProdForm({ ...prodForm, cropName: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Seed Variety</label><input className="input-control" value={prodForm.varietyName} onChange={(e) => setProdForm({ ...prodForm, varietyName: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Seed Class (Hybrid/Certified)</label><input className="input-control" value={prodForm.seedClass} onChange={(e) => setProdForm({ ...prodForm, seedClass: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Germination %</label><input type="number" className="input-control" value={prodForm.germinationPct} onChange={(e) => setProdForm({ ...prodForm, germinationPct: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Purity %</label><input type="number" className="input-control" value={prodForm.purityPct} onChange={(e) => setProdForm({ ...prodForm, purityPct: e.target.value })} /></div>
                </div>
              )}

              {prodForm.categoryCode === 'FERTILIZERS' && (
                <div className="grid-2">
                  <div className="input-group"><label className="input-label">NPK Composition (e.g. 19-19-19)</label><input className="input-control" value={prodForm.npkComposition} onChange={(e) => setProdForm({ ...prodForm, npkComposition: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Fertilizer Type (Complex/Organic/Bio)</label><input className="input-control" value={prodForm.productType} onChange={(e) => setProdForm({ ...prodForm, productType: e.target.value })} /></div>
                </div>
              )}

              {prodForm.categoryCode === 'PESTICIDES' && (
                <div className="grid-2">
                  <div className="input-group"><label className="input-label">Active Ingredient *</label><input className="input-control" value={prodForm.activeIngredient} onChange={(e) => setProdForm({ ...prodForm, activeIngredient: e.target.value })} required /></div>
                  <div className="input-group"><label className="input-label">Formulation (EC/WP/SC)</label><input className="input-control" value={prodForm.formulation} onChange={(e) => setProdForm({ ...prodForm, formulation: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Target Crop *</label><input className="input-control" value={prodForm.targetCrop} onChange={(e) => setProdForm({ ...prodForm, targetCrop: e.target.value })} required /></div>
                  <div className="input-group"><label className="input-label">Registered Uses *</label><input className="input-control" value={prodForm.registeredUses} onChange={(e) => setProdForm({ ...prodForm, registeredUses: e.target.value })} required /></div>
                </div>
              )}

              {prodForm.categoryCode === 'EQUIPMENT' && (
                <div className="grid-2">
                  <div className="input-group"><label className="input-label">Model Number</label><input className="input-control" value={prodForm.equipmentModel} onChange={(e) => setProdForm({ ...prodForm, equipmentModel: e.target.value })} /></div>
                  <div className="input-group"><label className="input-label">Warranty (Months)</label><input type="number" className="input-control" value={prodForm.warrantyMonths} onChange={(e) => setProdForm({ ...prodForm, warrantyMonths: e.target.value })} /></div>
                </div>
              )}

              <div className="input-group">
                <label className="input-label">Description</label>
                <textarea rows={2} className="input-control" value={prodForm.descriptionText} onChange={(e) => setProdForm({ ...prodForm, descriptionText: e.target.value })} />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setStep(1)} className="btn btn-outline">Back</button>
                <button type="button" onClick={() => setStep(3)} className="btn btn-primary" disabled={!prodForm.productNameEn || !prodForm.brand || !prodForm.manufacturer}>Next</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h3>Step 3: Upload Product Images (up to 5)</h3>
              <input type="file" multiple accept="image/*" className="input-control" onChange={(e) => setProdImages(Array.from(e.target.files || []).slice(0, 5))} />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '12px 0' }}>
                {prodImages.map((f, i) => (
                  <img key={i} src={URL.createObjectURL(f)} alt="Preview" style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 10 }} />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setStep(2)} className="btn btn-outline">Back</button>
                <button type="button" onClick={() => setStep(4)} className="btn btn-primary">Next</button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h3>Step 4: Price, Pack Size & Initial Stock</h3>
              <div className="grid-2">
                <div className="input-group"><label className="input-label">Pack Size * (e.g. 500g / 1 Litre / 50 KG)</label><input className="input-control" value={prodForm.packSize} onChange={(e) => setProdForm({ ...prodForm, packSize: e.target.value })} required /></div>
                <div className="input-group"><label className="input-label">Selling Price (₹) *</label><input type="number" className="input-control" value={prodForm.sellingPrice} onChange={(e) => setProdForm({ ...prodForm, sellingPrice: e.target.value })} required /></div>
                <div className="input-group"><label className="input-label">Available Stock *</label><input type="number" className="input-control" value={prodForm.availableStock} onChange={(e) => setProdForm({ ...prodForm, availableStock: e.target.value })} required /></div>
                <div className="input-group"><label className="input-label">Low Stock Alert Threshold</label><input type="number" className="input-control" value={prodForm.lowStockThreshold} onChange={(e) => setProdForm({ ...prodForm, lowStockThreshold: e.target.value })} /></div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setStep(3)} className="btn btn-outline">Back</button>
                <button type="button" onClick={() => setStep(5)} className="btn btn-primary" disabled={!prodForm.packSize || !prodForm.sellingPrice || prodForm.availableStock === ''}>Next</button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h3>Step 5: Batch & Regulatory Licence Information</h3>
              <div className="grid-3">
                <div className="input-group"><label className="input-label">Batch Number</label><input className="input-control" value={prodForm.batchNumber} onChange={(e) => setProdForm({ ...prodForm, batchNumber: e.target.value })} /></div>
                <div className="input-group"><label className="input-label">Manufacturing Date</label><input type="date" className="input-control" value={prodForm.mfgDate} onChange={(e) => setProdForm({ ...prodForm, mfgDate: e.target.value })} /></div>
                <div className="input-group"><label className="input-label">Expiry / Validity Date</label><input type="date" className="input-control" value={prodForm.expiryDate} onChange={(e) => setProdForm({ ...prodForm, expiryDate: e.target.value })} /></div>
              </div>
              {prodForm.categoryCode === 'PESTICIDES' && (
                <div className="input-group">
                  <label className="input-label">Approved Label Directions & Safety Info *</label>
                  <textarea rows={2} className="input-control" value={prodForm.approvedLabelInfo} onChange={(e) => setProdForm({ ...prodForm, approvedLabelInfo: e.target.value })} placeholder="State approved CIBRC label usage, waiting period & precautions" />
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setStep(4)} className="btn btn-outline">Back</button>
                <button type="button" onClick={() => setStep(6)} className="btn btn-primary">Next: Preview</button>
              </div>
            </div>
          )}

          {step === 6 && (
            <div>
              <h3>Step 6: Preview Product Before Submission</h3>
              <div className="card" style={{ background: 'var(--bg-mint)', marginBottom: 14 }}>
                <strong style={{ fontSize: '1.15rem' }}>{prodForm.productNameEn} ({prodForm.brand})</strong>
                <div>Category: {prodForm.categoryCode} • Pack Size: {prodForm.packSize}</div>
                <div>Selling Price: <strong>₹{prodForm.sellingPrice}</strong> • Stock: {prodForm.availableStock}</div>
                {prodForm.batchNumber && <div>Batch: {prodForm.batchNumber} (Exp: {prodForm.expiryDate || 'N/A'})</div>}
                {prodForm.activeIngredient && <div>Active Ingredient: {prodForm.activeIngredient} • Target Crop: {prodForm.targetCrop}</div>}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setStep(5)} className="btn btn-outline">Back</button>
                <button type="button" onClick={() => setStep(7)} className="btn btn-primary">Proceed to Submit</button>
              </div>
            </div>
          )}

          {step === 7 && (
            <div>
              <h3>Step 7: Submit Product for Regulatory & Admin Approval</h3>
              <p>Submitting confirms the batch details and licences match original manufacturer packaging.</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setStep(6)} className="btn btn-outline">Back</button>
                <button type="button" onClick={submitProductWizard} className="btn btn-primary btn-lg">Submit Product Now</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. MANAGE PRODUCTS */}
      {section === 'PRODUCTS' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>Manage Store Products ({products.length})</h2>
            <button type="button" onClick={() => setSection('ADD_PRODUCT')} className="btn btn-primary">+ Add Product</button>
          </div>
          {products.map((p) => (
            <div key={p.listing_id} className="card" style={{ marginBottom: 10, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <div>
                  <strong>{p.product_name_en}</strong> ({p.brand} • {p.pack_size})
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {p.category_code} • Price: ₹{p.selling_price} • Stock: {p.available_stock}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`badge ${p.approval_status === 'APPROVED' ? 'badge-green' : 'badge-amber'}`}>{p.approval_status}</span>
                  <span className="badge badge-blue">{p.is_active ? 'ACTIVE' : 'INACTIVE'}</span>
                  <button type="button" onClick={() => { setEditProdId(p.listing_id); setEditProdPrice(String(p.selling_price)); }} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px' }}><Edit3 size={14} /> Price</button>
                  <button type="button" onClick={() => toggleProductActive(p)} className="btn btn-secondary" style={{ minHeight: 34, padding: '4px 10px' }}>{p.is_active ? 'Deactivate' : 'Activate'}</button>
                  <button type="button" onClick={() => deleteProduct(p.listing_id)} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px', color: 'var(--danger-red)' }}><Trash2 size={14} /></button>
                </div>
              </div>
              {editProdId === p.listing_id && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input type="number" className="input-control" style={{ maxWidth: 160 }} value={editProdPrice} onChange={(e) => setEditProdPrice(e.target.value)} />
                  <button type="button" onClick={() => saveEditPrice(p.listing_id)} className="btn btn-primary">Save Price</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 5. INVENTORY MANAGEMENT */}
      {section === 'INVENTORY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {inventory?.alerts && (
            <div className="grid-4">
              <div className="card" style={{ background: '#fef2f2' }}><strong>Out of Stock: {inventory.alerts.outOfStock.length}</strong></div>
              <div className="card" style={{ background: '#fffbeb' }}><strong>Low Stock: {inventory.alerts.lowStock.length}</strong></div>
              <div className="card" style={{ background: '#fffbeb' }}><strong>Expiring (45d): {inventory.alerts.expiringSoon.length}</strong></div>
              <div className="card" style={{ background: '#fef2f2' }}><strong>Expired Batches: {inventory.alerts.expired.length}</strong></div>
            </div>
          )}

          <form onSubmit={submitInventory} className="card">
            <h3 style={{ marginTop: 0 }}>Add Stock / Batch / Adjustment (Negative Stock Blocked)</h3>
            <div className="grid-3">
              <select className="input-control" value={invForm.listingId} onChange={(e) => setInvForm({ ...invForm, listingId: e.target.value })} required>
                <option value="">-- Select Product --</option>
                {products.map((p) => <option key={p.listing_id} value={p.listing_id}>{p.product_name_en} (Stock: {p.available_stock})</option>)}
              </select>
              <select className="input-control" value={invForm.movementType} onChange={(e) => setInvForm({ ...invForm, movementType: e.target.value })}>
                <option value="ADD_STOCK">Add New Stock (+)</option>
                <option value="ADJUSTMENT">Stock Adjustment (+/-)</option>
                <option value="EXPIRED_WRITE_OFF">Expired Batch Write-off (-)</option>
              </select>
              <input type="number" className="input-control" placeholder="Quantity (+/-)" value={invForm.qtyDelta} onChange={(e) => setInvForm({ ...invForm, qtyDelta: e.target.value })} required />
              <input className="input-control" placeholder="New Batch No." value={invForm.batchNumber} onChange={(e) => setInvForm({ ...invForm, batchNumber: e.target.value })} />
              <input type="date" className="input-control" value={invForm.expiryDate} onChange={(e) => setInvForm({ ...invForm, expiryDate: e.target.value })} />
              <input className="input-control" placeholder="Reason / Notes" value={invForm.notes} onChange={(e) => setInvForm({ ...invForm, notes: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 10 }}>Record Stock Movement</button>
          </form>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Stock Movement History</h3>
            {inventory?.movements?.map((m) => (
              <div key={m.inventory_log_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.9rem' }}>
                <strong>{m.product_name_en}</strong> • {m.movement_type} ({m.qty_delta > 0 ? `+${m.qty_delta}` : m.qty_delta}) → Balance: <strong>{m.balance_after}</strong> • {m.notes || ''} ({m.created_at})
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. FARMER ENQUIRIES */}
      {section === 'ENQUIRIES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Farmer Enquiries ({enquiries.length})</h2>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} className="card" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong>#{e.enquiry_id} • {e.product_name_en} ({e.pack_size})</strong>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Farmer: {e.farmer_name} ({e.farmer_mobile}) • Qty: {e.required_quantity} • Stock: {e.available_stock}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="badge badge-green">{e.status}</span>
                  <button type="button" onClick={() => setEnqRespondId(e.enquiry_id)} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 12px' }}>Respond / Convert</button>
                </div>
              </div>
              {e.message_text && <p style={{ margin: '6px 0' }}>"{e.message_text}"</p>}

              {enqRespondId === e.enquiry_id && (
                <form onSubmit={submitEnquiryResponse} style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="grid-3">
                    <select className="input-control" value={enqForm.status} onChange={(ev) => setEnqForm({ ...enqForm, status: ev.target.value })}>
                      {['New', 'Viewed', 'Responded', 'Negotiating', 'Converted', 'Closed'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input type="number" className="input-control" placeholder="Quoted Price (₹)" value={enqForm.sellerResponsePrice} onChange={(ev) => setEnqForm({ ...enqForm, sellerResponsePrice: ev.target.value })} />
                    <input className="input-control" placeholder="Availability & pickup note" value={enqForm.sellerResponseNote} onChange={(ev) => setEnqForm({ ...enqForm, sellerResponseNote: ev.target.value })} />
                  </div>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '8px 0' }}>
                    <input type="checkbox" checked={enqForm.convertToOrder} onChange={(ev) => setEnqForm({ ...enqForm, convertToOrder: ev.target.checked, status: ev.target.checked ? 'Converted' : enqForm.status })} />
                    Convert to Confirmed Order & deduct stock automatically
                  </label>
                  <button type="submit" className="btn btn-primary">Send Response</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 7. ORDERS */}
      {section === 'ORDERS' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Store Orders ({orders.length})</h2>
          {orders.map((o) => (
            <div key={o.order_id} className="card" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{o.order_number} — {o.farmer_name} ({o.farmer_mobile})</strong>
                <span className="badge badge-green">₹{o.total_amount} • {o.order_status}</span>
              </div>
              {o.items?.map((it) => (
                <div key={it.order_item_id} style={{ fontSize: '0.88rem' }}>{it.product_name_en} ({it.pack_size}) × {it.quantity} = ₹{it.line_total}</div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* 8. SALES REPORTS */}
      {section === 'REPORTS' && reports && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Sales Reports</h2>
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="card" style={{ background: 'var(--bg-mint)' }}><strong>Total Orders: {reports.totals?.totalOrders || 0}</strong></div>
            <div className="card" style={{ background: 'var(--bg-mint)' }}><strong>Total Revenue: ₹{reports.totals?.totalRevenue || 0}</strong></div>
          </div>
          {reports.byCategory?.map((c) => (
            <div key={c.categoryName} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{c.categoryName}:</strong> {c.itemsSold} items • ₹{c.revenue}
            </div>
          ))}
        </div>
      )}

      {/* 9. LICENCE MANAGEMENT */}
      {section === 'LICENCES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Regulatory Licences</h2>
          {(dash?.sellerLicences || []).map((l) => (
            <div key={l.licence_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{l.licence_type} — {l.licence_number}</strong>
                <span className={`badge ${l.verification_status === 'VERIFIED' ? 'badge-green' : 'badge-amber'}`}>{l.verification_status} • Valid until {l.valid_until}</span>
              </div>
            </div>
          ))}
          <form onSubmit={submitNewLicence} style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
            <h3>Add / Renew Licence</h3>
            <div className="grid-3">
              <select className="input-control" value={licForm.licenceType} onChange={(e) => setLicForm({ ...licForm, licenceType: e.target.value })}>
                <option value="SEED">Seed Licence</option><option value="FERTILIZER">Fertilizer Licence</option><option value="PESTICIDE">Pesticide Licence</option><option value="GENERAL">General</option>
              </select>
              <input className="input-control" placeholder="Licence Number" value={licForm.licenceNumber} onChange={(e) => setLicForm({ ...licForm, licenceNumber: e.target.value })} required />
              <input type="date" className="input-control" value={licForm.validUntil} onChange={(e) => setLicForm({ ...licForm, validUntil: e.target.value })} required />
            </div>
            <input type="file" accept="image/*,application/pdf" className="input-control" style={{ margin: '10px 0' }} onChange={(e) => setLicFile(e.target.files?.[0] || null)} />
            <button type="submit" className="btn btn-primary">Upload Licence</button>
          </form>
        </div>
      )}

      {/* 10. NOTIFICATIONS */}
      {section === 'NOTIFICATIONS' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Seller Notifications</h2>
          {notifications.length === 0 ? <p>No store notifications yet.</p> : notifications.map((n) => (
            <div key={n.seller_notif_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
              <strong>{n.title_en}</strong>
              <div>{n.body_en}</div>
            </div>
          ))}
        </div>
      )}

      {/* 11. SETTINGS */}
      {section === 'SETTINGS' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Shop Settings & Compliance</h2>
          <p>All Seeds, Fertilizers, and Pesticide batches remain strictly subject to valid licence expiry checks and Admin approval before appearing in the Farmer Store.</p>
        </div>
      )}

      <SellerProductAdsStrip titleOverride={lang === 'te' ? 'ప్రత్యక్ష దుకాణ ప్రకటనలు (Live Store Ads)' : 'Live Seller Product Ads Preview'} />
    </div>
  );
}
