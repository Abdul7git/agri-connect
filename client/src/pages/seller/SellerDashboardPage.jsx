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
  { id: 'DASHBOARD', label: 'Dashboard', te: 'డాష్‌బోర్డ్', hi: 'डैशबोर्ड', icon: LayoutDashboard },
  { id: 'PROFILE', label: 'My Shop Profile', te: 'నా దుకాణం', hi: 'मेरी दुकान प्रोफ़ाइल', icon: Store },
  { id: 'ADD_PRODUCT', label: 'Add New Product', te: 'కొత్త ఉత్పత్తి', hi: 'नया उत्पाद जोड़ें', icon: PlusCircle },
  { id: 'PRODUCTS', label: 'Manage Products', te: 'ఉత్పత్తుల నిర్వహణ', hi: 'उत्पाद प्रबंधन', icon: Package },
  { id: 'INVENTORY', label: 'Inventory Management', te: 'స్టాక్ & బ్యాచ్‌లు', hi: 'इन्वेंट्री प्रबंधन', icon: Boxes },
  { id: 'ENQUIRIES', label: 'Farmer Enquiries', te: 'రైతు విచారణలు', hi: 'किसान पूछताछ', icon: MessageSquare },
  { id: 'ORDERS', label: 'Orders', te: 'ఆర్డర్లు', hi: 'ऑर्डर', icon: ShoppingBag },
  { id: 'REPORTS', label: 'Sales Reports', te: 'అమ్మకాల నివేదికలు', hi: 'बिक्री रिपोर्ट', icon: BarChart3 },
  { id: 'LICENCES', label: 'Licence Management', te: 'లైసెన్స్‌లు', hi: 'लाइसेंस प्रबंधन', icon: ShieldCheck },
  { id: 'NOTIFICATIONS', label: 'Notifications', te: 'సమాచారం', hi: 'सूचनाएं', icon: Bell },
  { id: 'SETTINGS', label: 'Settings', te: 'సెట్టింగ్‌లు', hi: 'सेटिंग्स', icon: Settings },
];

const CATEGORIES = [
  {
    code: 'SEEDS',
    en: 'Seeds',
    te: 'విత్తనాలు',
    hi: 'बीज (Seeds)',
    desc: 'Paddy, Cotton, Chilli, Maize, Groundnut & Vegetable Seeds',
    descTe: 'వరి, పత్తి, మిర్చి, మొక్కజొన్న, వేరుశనగ & కూరగాయల విత్తనాలు',
    descHi: 'धान, कपास, मिर्च, मक्का, मूंगफली और सब्जियों के बीज',
  },
  {
    code: 'FERTILIZERS',
    en: 'Fertilizers',
    te: 'ఎరువులు',
    hi: 'उर्वरक / खाद',
    desc: 'Urea, DAP, NPK, Potash, Organic, Biofertilizers & Micronutrients',
    descTe: 'యూరియా, DAP, NPK, పొటాష్, సేంద్రీయ, బయోఎరువులు & సూక్ష్మపోషకాలు',
    descHi: 'यूरिया, डीएपी, एनपीके, पोटाश, जैविक खाद और सूक्ष्म पोषक तत्व',
  },
  {
    code: 'PESTICIDES',
    en: 'Pesticides',
    te: 'పురుగుమందులు',
    hi: 'कीटनाशक',
    desc: 'CIBRC Insecticides, Fungicides, Herbicides & Biopesticides',
    descTe: 'CIBRC పురుగుమందులు, శిలీంధ్రనాశకాలు, కలుపు మందులు & జీవ పురుగుమందులు',
    descHi: 'CIBRC कीटनाशक, फफूंदनाशक, खरपतवारनाशी और जैव कीटनाशक',
  },
  {
    code: 'EQUIPMENT',
    en: 'Agricultural Equipment',
    te: 'వ్యవసాయ పరికరాలు',
    hi: 'कृषि उपकरण',
    desc: 'Sprayers, Drip Irrigation, Water Pumps, Tools & Accessories',
    descTe: 'స్ప్రేయర్లు, డ్రిప్ ఇరిగేషన్, వాటర్ పంపులు, పరికరాలు & ఉపకరణాలు',
    descHi: 'स्प्रेयर, ड्रिप सिंचाई, वाटर पंप, औज़ार और सहायक उपकरण',
  },
];

const PACK_CHIPS_BY_CAT = {
  SEEDS: ['500 g', '1 kg', '5 kg', '10 kg', '25 kg', '50 kg'],
  FERTILIZERS: ['1 kg', '5 kg', '25 kg', '45 kg', '50 kg', '1 L'],
  PESTICIDES: ['100 ml', '250 ml', '500 ml', '1 L', '100 g', '500 g'],
  EQUIPMENT: ['1 Unit', '1 Set', '1 Kit', '16 L', '20 L', '1 HP', '2 HP'],
};

export default function SellerDashboardPage() {
  const { pick, pickName } = useLanguage();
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

  // Simplified Add Product form state
  const [showAdvancedProd, setShowAdvancedProd] = useState(false);
  const [prodSubmitting, setProdSubmitting] = useState(false);
  const initialProdForm = {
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
  };
  const [prodForm, setProdForm] = useState(initialProdForm);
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

  const submitProductForm = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setProdSubmitting(true);
    try {
      const payload = {
        ...prodForm,
        manufacturer: (prodForm.manufacturer || prodForm.brand).trim(),
        registeredUses: prodForm.registeredUses || prodForm.approvedLabelInfo || '',
      };
      const fd = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, String(v));
      });
      for (const img of prodImages) fd.append('images', img);
      await apiRequest('/agri-seller/products', { method: 'POST', body: fd, isFormData: true });
      setMsg(pick('Product added and is now live in the store!', 'ఉత్పత్తి జోడించబడింది మరియు స్టోర్‌లో ప్రత్యక్షమైంది!', 'उत्पाद जोड़ दिया गया है और अब स्टोर में लाइव है!'));
      setProdForm(initialProdForm);
      setShowAdvancedProd(false);
      setProdImages([]);
      setSection('PRODUCTS');
    } catch (err) {
      setError(err.message);
    } finally {
      setProdSubmitting(false);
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
    setMsg(pick('Product price updated!', 'ఉత్పత్తి ధర నవీకరించబడింది!', 'उत्पाद की कीमत अपडेट हो गई!'));
    loadSectionData();
  };

  const deleteProduct = async (id) => {
    await apiRequest(`/agri-seller/products/${id}`, { method: 'DELETE' });
    setMsg(pick('Product removed / archived.', 'ఉత్పత్తి తొలగించబడింది / ఆర్కైవ్ చేయబడింది.', 'उत्पाद हटाया / संग्रहित किया गया।'));
    loadSectionData();
  };

  const submitInventory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/agri-seller/inventory', { method: 'POST', body: invForm });
      setMsg(pick('Inventory updated successfully!', 'స్టాక్ విజయవంతంగా నవీకరించబడింది!', 'इन्वेंट्री सफलतापूर्वक अपडेट हो गई!'));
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
      setMsg(
        enqForm.convertToOrder
          ? pick('Enquiry converted to Confirmed Order and stock deducted!', 'విచారణ ఆర్డర్‌గా మార్చబడింది మరియు స్టాక్ తగ్గించబడింది!', 'पूछताछ की पुष्टि ऑर्डर में बदल दी गई और स्टॉक घटा दिया गया!')
          : pick('Enquiry response sent!', 'విచారణకు స్పందన పంపబడింది!', 'पूछताछ का जवाब भेज दिया गया!')
      );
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
    setMsg(pick('Shop profile updated!', 'దుకాణం వివరాలు నవీకరించబడ్డాయి!', 'दुकान की प्रोफ़ाइल अपडेट हो गई!'));
    loadSectionData();
  };

  const submitNewLicence = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(licForm).forEach(([k, v]) => fd.append(k, String(v)));
    if (licFile) fd.append('document', licFile);
    await apiRequest('/agri-seller/licences', { method: 'POST', body: fd, isFormData: true });
    setMsg(pick('New licence submitted for Admin verification!', 'కొత్త లైసెన్స్ అడ్మిన్ ధృవీకరణకు పంపబడింది!', 'नया लाइसेंस एडमिन सत्यापन के लिए जमा किया गया!'));
    setLicFile(null);
    loadSectionData();
  };

  const sellerProfile = dash?.sellerProfile;
  const approvalStatus = dash?.approvalStatus || 'PENDING';
  const stats = dash?.stats || {};

  const statusLabel = (s) => {
    const map = {
      APPROVED: pick('APPROVED', 'ఆమోదించబడింది', 'स्वीकृत'),
      PENDING: pick('PENDING', 'పెండింగ్', 'लंबित'),
      REJECTED: pick('REJECTED', 'తిరస్కరించబడింది', 'अस्वीकृत'),
      SUSPENDED: pick('SUSPENDED', 'సస్పెండ్ చేయబడింది', 'निलंबित'),
      VERIFIED: pick('VERIFIED', 'ధృవీకరించబడింది', 'सत्यापित'),
      ACTIVE: pick('ACTIVE', 'యాక్టివ్', 'सक्रिय'),
      INACTIVE: pick('INACTIVE', 'నిష్క్రియం', 'निष्क्रिय'),
      New: pick('New', 'కొత్తది', 'नया'),
      Viewed: pick('Viewed', 'చూడబడింది', 'देखा गया'),
      Responded: pick('Responded', 'స్పందించారు', 'उत्तर दिया गया'),
      Negotiating: pick('Negotiating', 'చర్చలు జరుగుతున్నాయి', 'मोलभाव जारी'),
      Converted: pick('Converted', 'ఆర్డర్‌గా మార్చబడింది', 'ऑर्डर में बदला गया'),
      Closed: pick('Closed', 'మూసివేయబడింది', 'बंद'),
      CONFIRMED: pick('CONFIRMED', 'నిర్ధారించబడింది', 'पुष्ट'),
      COMPLETED: pick('COMPLETED', 'పూర్తయింది', 'पूर्ण'),
      CANCELLED: pick('CANCELLED', 'రద్దు చేయబడింది', 'रद्द'),
    };
    return map[s] || s;
  };

  const catLabel = (code) => {
    const found = CATEGORIES.find((c) => c.code === code);
    return found ? pick(found.en, found.te, found.hi) : code;
  };

  return (
    <div className="container" style={{ padding: '20px 16px 64px' }}>
      {/* Header Banner */}
      <div className="card" style={{ marginBottom: 18, background: 'linear-gradient(135deg, #e8f5e9 0%, #ffffff 100%)', borderColor: 'var(--green-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
              <Store size={24} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--green-primary)' }} />
              {sellerProfile?.business_name || user?.full_name || pick('Agri Input Seller Portal', 'వ్యవసాయ ఇన్‌పుట్ విక్రేత పోర్టల్', 'कृषि इनपुट विक्रेता पोर्टल')}
            </h1>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {sellerProfile
                ? `${sellerProfile.owner_name} • ${pickName(sellerProfile.village_name_en, sellerProfile.village_name_te)}, ${pickName(sellerProfile.mandal_name_en, sellerProfile.mandal_name_te)}, ${pickName(sellerProfile.district_name_en, sellerProfile.district_name_te)}`
                : pick('Complete your shop profile', 'మీ దుకాణం ప్రొఫైల్ పూర్తి చేయండి', 'अपनी दुकान की प्रोफ़ाइल पूरी करें')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setSection('ADD_PRODUCT')} className="btn btn-primary">
              <PlusCircle size={18} />
              <span>{pick('Add New Product', 'కొత్త ఉత్పత్తిని జోడించండి', 'नया उत्पाद जोड़ें')}</span>
            </button>
            <span className={`badge ${approvalStatus === 'APPROVED' ? 'badge-green' : 'badge-amber'}`} style={{ padding: '8px 14px', fontSize: '0.9rem' }}>
              {approvalStatus === 'APPROVED' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              {pick('Shop Status:', 'దుకాణ స్థితి:', 'दुकान की स्थिति:')} {statusLabel(approvalStatus)}
            </span>
          </div>
        </div>
      </div>

      {approvalStatus !== 'APPROVED' && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <strong>{pick('Verification in progress:', 'ధృవీకరణ జరుగుతోంది:', 'सत्यापन प्रगति पर है:')}</strong>{' '}
          {pick('Your shop & licences are currently', 'మీ దుకాణం & లైసెన్స్‌లు ప్రస్తుతం', 'आपकी दुकान और लाइसेंस वर्तमान में')}{' '}
          <strong>{statusLabel(approvalStatus)}</strong>
          {pick(
            '. Products can be uploaded once Admin approves your shop registration. You can review your profile and licences meanwhile.',
            '. అడ్మిన్ మీ దుకాణాన్ని ఆమోదించిన తర్వాత ఉత్పత్తులను అప్‌లోడ్ చేయవచ్చు. ఈలోగా మీరు మీ ప్రొఫైల్ మరియు లైసెన్స్‌లను చూడవచ్చు.',
            ' हैं। एडमिन द्वारा आपकी दुकान का पंजीकरण स्वीकृत होने के बाद आप उत्पाद अपलोड कर सकते हैं। इस बीच आप अपनी प्रोफ़ाइल और लाइसेंस की समीक्षा कर सकते हैं।'
          )}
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
              <span>{pick(m.label, m.te, m.hi)}</span>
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
              {pick('Add New Product', 'కొత్త ఉత్పత్తి జోడించండి', 'नया उत्पाद जोड़ें')}
            </div>
            <div style={{ fontSize: '0.82rem', opacity: 0.92 }}>
              {pick('Seeds, Fertilizers, Pesticides, Tools', 'విత్తనాలు, ఎరువులు, పురుగుమందులు, పరికరాలు', 'बीज, उर्वरक, कीटनाशक, उपकरण')}
            </div>
          </button>
          {[
            { label: pick('Total Products', 'మొత్తం ఉత్పత్తులు', 'कुल उत्पाद'), val: stats.totalProducts || 0, nav: 'PRODUCTS' },
            { label: pick('Active Products', 'యాక్టివ్ ఉత్పత్తులు', 'सक्रिय उत्पाद'), val: stats.activeProducts || 0, nav: 'PRODUCTS' },
            { label: pick('Inactive Products', 'నిష్క్రియ ఉత్పత్తులు', 'निष्क्रिय उत्पाद'), val: stats.inactiveProducts || 0, nav: 'PRODUCTS' },
            { label: pick('Pending Approval', 'ఆమోదం కోసం వేచి ఉన్నవి', 'अनुमोदन लंबित'), val: stats.pendingApproval || 0, nav: 'PRODUCTS' },
            { label: pick('Total Farmer Enquiries', 'మొత్తం రైతు విచారణలు', 'कुल किसान पूछताछ'), val: stats.totalFarmerEnquiries || 0, nav: 'ENQUIRIES' },
            { label: pick('Orders Received', 'వచ్చిన ఆర్డర్లు', 'प्राप्त ऑर्डर'), val: stats.ordersReceived || 0, nav: 'ORDERS' },
            { label: pick('Low Stock Products', 'తక్కువ స్టాక్ ఉత్పత్తులు', 'कम स्टॉक उत्पाद'), val: stats.lowStockProducts || 0, nav: 'INVENTORY' },
            { label: pick('Expiring Batches (45d)', 'గడువు ముగిసే బ్యాచ్‌లు (45రో)', 'समाप्त होने वाले बैच (45 दिन)'), val: stats.expiringBatches || 0, nav: 'INVENTORY' },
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
          <h2 style={{ marginTop: 0 }}>{pick('My Shop Profile', 'నా దుకాణం ప్రొఫైల్', 'मेरी दुकान की प्रोफ़ाइल')}</h2>
          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">{pick('Business Name', 'వ్యాపారం పేరు', 'व्यापार का नाम')}</label>
              <input className="input-control" value={profileEdit.businessName} onChange={(e) => setProfileEdit({ ...profileEdit, businessName: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Owner Name', 'యజమాని పేరు', 'मालिक का नाम')}</label>
              <input className="input-control" value={profileEdit.ownerName} onChange={(e) => setProfileEdit({ ...profileEdit, ownerName: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Email', 'ఇమెయిల్', 'ईमेल')}</label>
              <input className="input-control" value={profileEdit.email} onChange={(e) => setProfileEdit({ ...profileEdit, email: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('GST Number', 'GST నంబర్', 'जीएसटी (GST) नंबर')}</label>
              <input className="input-control" value={profileEdit.gstNumber} onChange={(e) => setProfileEdit({ ...profileEdit, gstNumber: e.target.value })} />
            </div>
          </div>
          <div className="input-group">
            <label className="input-label">{pick('Shop Address', 'దుకాణం చిరునామా', 'दुकान का पता')}</label>
            <input className="input-control" value={profileEdit.shopAddress} onChange={(e) => setProfileEdit({ ...profileEdit, shopAddress: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">{pick('Update Profile', 'ప్రొఫైల్ నవీకరించండి', 'प्रोफ़ाइल अपडेट करें')}</button>
        </form>
      )}

      {/* 3. SIMPLIFIED ADD NEW PRODUCT FORM */}
      {section === 'ADD_PRODUCT' && (
        <form onSubmit={submitProductForm} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <div>
              <h2 style={{ margin: 0 }}>{pick('Add New Product', 'కొత్త ఉత్పత్తిని జోడించండి', 'नया उत्पाद जोड़ें')}</h2>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                {pick('Fill the basic details below to list your product right away.', 'మీ ఉత్పత్తిని వెంటనే జాబితా చేయడానికి ప్రాథమిక వివరాలను నమోదు చేయండి.', 'अपना उत्पाद तुरंत सूचीबद्ध करने के लिए नीचे बुनियादी विवरण भरें।')}
              </div>
            </div>
            <span className="badge badge-green">{pick('Quick 1-Step Form', 'సులభ 1-దశ ఫారమ్', 'सरल 1-चरण फ़ॉर्म')}</span>
          </div>

          {/* Category Quick Pills */}
          <div className="input-group" style={{ marginBottom: 14 }}>
            <label className="input-label">{pick('Category *', 'వర్గం *', 'श्रेणी *')}</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
              {CATEGORIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setProdForm({ ...prodForm, categoryCode: c.code })}
                  className={`btn ${prodForm.categoryCode === c.code ? 'btn-primary' : 'btn-outline'}`}
                  style={{ minHeight: 44, padding: '8px 12px', fontSize: '0.9rem', justifyContent: 'flex-start' }}
                >
                  <span>{pick(c.en, c.te, c.hi)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Core Required Fields */}
          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">
                {prodForm.categoryCode === 'EQUIPMENT'
                  ? pick('Equipment Name *', 'పరికరం పేరు *', 'उपकरण का नाम *')
                  : pick('Product Name *', 'ఉత్పత్తి పేరు *', 'उत्पाद का नाम *')}
              </label>
              <input
                className="input-control"
                value={prodForm.productNameEn}
                onChange={(e) => setProdForm({ ...prodForm, productNameEn: e.target.value })}
                placeholder={
                  prodForm.categoryCode === 'EQUIPMENT'
                    ? pick('e.g. Battery Sprayer 16L / Drip Kit / Water Pump', 'ఉదా. బ్యాటరీ స్ప్రేయర్ 16L / డ్రిప్ కిట్ / వాటర్ పంప్', 'उदा. बैटरी स्प्रेयर 16L / ड्रिप किट / वाटर पंप')
                    : prodForm.categoryCode === 'FERTILIZERS'
                    ? pick('e.g. NPK 19-19-19 / Urea / DAP', 'ఉదా. NPK 19-19-19 / యూరియా / DAP', 'उदा. NPK 19-19-19 / यूरिया / डीएपी')
                    : prodForm.categoryCode === 'PESTICIDES'
                    ? pick('e.g. Neem Oil / Imidacloprid 17.8%', 'ఉదా. వేప నూనె / ఇమిడాక్లోప్రిడ్ 17.8%', 'उदा. नीम तेल / इमिडाक्लोप्रिड 17.8%')
                    : pick('e.g. BPT 5204 Paddy Seeds / Hybrid Chilli Seeds', 'ఉదా. BPT 5204 వరి విత్తనాలు / హైబ్రిడ్ మిర్చి విత్తనాలు', 'उदा. BPT 5204 धान बीज / हाइब्रिड मिर्च बीज')
                }
                required
              />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Brand *', 'బ్రాండ్ *', 'ब्रांड *')}</label>
              <input
                className="input-control"
                value={prodForm.brand}
                onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                placeholder={
                  prodForm.categoryCode === 'EQUIPMENT'
                    ? pick('e.g. Kisankraft, Neptune, Honda, Stihl', 'ఉదా. కిసాన్‌క్రాఫ్ట్, నెప్ట్యూన్, హోండా, స్టిల్', 'उदा. किसानक्राफ्ट, नेप्च्यून, होंडा, स्टिहल')
                    : prodForm.categoryCode === 'FERTILIZERS'
                    ? pick('e.g. IFFCO, Coromandel, Zuari', 'ఉదా. ఇఫ్కో, కోరమాండల్, జువారీ', 'उदा. इफको, कोरोमंडल, जुआरी')
                    : prodForm.categoryCode === 'PESTICIDES'
                    ? pick('e.g. Bayer, Syngenta, UPL', 'ఉదా. బేయర్, సింజెంటా, UPL', 'उदा. बायर, सिंजेंटा, UPL')
                    : pick('e.g. Mahyco, Nuziveedu, Pioneer', 'ఉదా. మహికో, నూజివీడు, పయనీర్', 'उदा. महिको, नुज़ीवीडु, पायनियर')
                }
                required
              />
            </div>
          </div>

          <div className="grid-3">
            <div className="input-group">
              <label className="input-label">
                {prodForm.categoryCode === 'EQUIPMENT'
                  ? pick('Unit / Capacity / Size *', 'యూనిట్ / సామర్థ్యం *', 'इकाई / क्षमता / आकार *')
                  : pick('Pack Size *', 'ప్యాక్ సైజు *', 'पैक आकार *')}
              </label>
              <input
                className="input-control"
                value={prodForm.packSize}
                onChange={(e) => setProdForm({ ...prodForm, packSize: e.target.value })}
                placeholder={
                  prodForm.categoryCode === 'EQUIPMENT'
                    ? pick('e.g. 1 Unit / 16 L / 2 HP / 1 Acre Kit', 'ఉదా. 1 యూనిట్ / 16 L / 2 HP / 1 ఎకరం కిట్', 'उदा. 1 यूनिट / 16 लीटर / 2 HP / 1 एकड़ किट')
                    : pick('e.g. 500 g / 1 L / 50 kg', 'ఉదా. 500 గ్రా / 1 లీ / 50 కిలో', 'उदा. 500 ग्राम / 1 लीटर / 50 किलो')
                }
                required
              />
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>
                {(PACK_CHIPS_BY_CAT[prodForm.categoryCode] || PACK_CHIPS_BY_CAT.SEEDS).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setProdForm({ ...prodForm, packSize: sz })}
                    className={`badge ${prodForm.packSize === sz ? 'badge-green' : 'badge-gray'}`}
                    style={{ border: 'none', cursor: 'pointer', padding: '4px 8px' }}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">{pick('Selling Price (₹) *', 'అమ్మకపు ధర (₹) *', 'बिक्री मूल्य (₹) *')}</label>
              <input
                type="number"
                min="1"
                step="0.01"
                className="input-control"
                value={prodForm.sellingPrice}
                onChange={(e) => setProdForm({ ...prodForm, sellingPrice: e.target.value })}
                placeholder={prodForm.categoryCode === 'EQUIPMENT' ? '₹ 3200' : '₹ 500'}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">{pick('Available Stock *', 'అందుబాటులో ఉన్న స్టాక్ *', 'उपलब्ध स्टॉक *')}</label>
              <input
                type="number"
                min="0"
                className="input-control"
                value={prodForm.availableStock}
                onChange={(e) => setProdForm({ ...prodForm, availableStock: e.target.value })}
                placeholder={prodForm.categoryCode === 'EQUIPMENT' ? '10' : '50'}
                required
              />
            </div>
          </div>

          {/* Equipment-specific inline fields (Model & Warranty) */}
          {prodForm.categoryCode === 'EQUIPMENT' && (
            <div className="grid-2" style={{ marginBottom: 4 }}>
              <div className="input-group">
                <label className="input-label">{pick('Model Number / Type', 'మోడల్ నంబర్ / రకం', 'मॉडल नंबर / प्रकार')}</label>
                <input
                  className="input-control"
                  value={prodForm.equipmentModel}
                  onChange={(e) => setProdForm({ ...prodForm, equipmentModel: e.target.value })}
                  placeholder={pick('e.g. KK-BS-16 / 2-Stroke Brush Cutter', 'ఉదా. KK-BS-16 / 2-స్ట్రోక్ బ్రష్ కట్టర్', 'उदा. KK-BS-16 / ब्रश कटर')}
                />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Warranty (Months)', 'వారంటీ (నెలలు)', 'वारंटी (महीने)')}</label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  className="input-control"
                  value={prodForm.warrantyMonths}
                  onChange={(e) => setProdForm({ ...prodForm, warrantyMonths: e.target.value })}
                  placeholder="12"
                />
              </div>
            </div>
          )}

          {/* Pesticide regulatory required fields */}
          {prodForm.categoryCode === 'PESTICIDES' && (
            <div className="card" style={{ background: '#fffbeb', borderColor: '#fde68a', marginBottom: 14, padding: 14 }}>
              <div style={{ fontWeight: 700, marginBottom: 8, color: '#92400e' }}>
                {pick('Pesticide Label Requirements', 'పురుగుమందు లేబుల్ వివరాలు', 'कीटनाशक लेबल आवश्यक विवरण')}
              </div>
              <div className="grid-2">
                <div className="input-group">
                  <label className="input-label">{pick('Active Ingredient *', 'క్రియాశీల పదార్థం *', 'सक्रिय तत्व *')}</label>
                  <input className="input-control" value={prodForm.activeIngredient} onChange={(e) => setProdForm({ ...prodForm, activeIngredient: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">{pick('Target Crop *', 'లక్ష్య పంట *', 'लक्षित फसल *')}</label>
                  <input className="input-control" value={prodForm.targetCrop} onChange={(e) => setProdForm({ ...prodForm, targetCrop: e.target.value })} required />
                </div>
              </div>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">{pick('Approved Label Directions & Safety Info *', 'ఆమోదిత లేబుల్ సూచనలు & భద్రతా సమాచారం *', 'स्वीकृत लेबल निर्देश और सुरक्षा जानकारी *')}</label>
                <textarea
                  rows={2}
                  className="input-control"
                  value={prodForm.approvedLabelInfo}
                  onChange={(e) => setProdForm({ ...prodForm, approvedLabelInfo: e.target.value })}
                  placeholder={pick('State approved CIBRC label usage & precautions', 'ఆమోదిత CIBRC లేబుల్ వినియోగం & జాగ్రత్తలు తెలపండి', 'स्वीकृत CIBRC लेबल उपयोग और सावधानियां लिखें')}
                  required
                />
              </div>
            </div>
          )}

          {/* Product Images */}
          <div className="input-group">
            <label className="input-label">{pick('Product Photos (Optional, up to 5)', 'ఉత్పత్తి ఫోటోలు (ఐచ్ఛికం, గరిష్టంగా 5)', 'उत्पाद की तस्वीरें (वैकल्पिक, अधिकतम 5)')}</label>
            <input type="file" multiple accept="image/*" className="input-control" onChange={(e) => setProdImages(Array.from(e.target.files || []).slice(0, 5))} />
            {prodImages.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                {prodImages.map((f, i) => (
                  <img key={i} src={URL.createObjectURL(f)} alt="Preview" style={{ width: 76, height: 76, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-subtle)' }} />
                ))}
              </div>
            )}
          </div>

          {/* Collapsible Optional Fields */}
          <div style={{ marginBottom: 14 }}>
            <button
              type="button"
              onClick={() => setShowAdvancedProd((v) => !v)}
              className="btn btn-outline"
              style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.86rem' }}
            >
              {showAdvancedProd
                ? pick('Hide Optional Details ▲', 'ఐచ్ఛిక వివరాలను దాచండి ▲', 'वैकल्पिक विवरण छिपाएं ▲')
                : prodForm.categoryCode === 'EQUIPMENT'
                ? pick('+ Add Optional Details (Manufacturer, Description, Stock Alert)', '+ ఐచ్ఛిక వివరాలు జోడించండి (తయారీదారు, వివరణ, స్టాక్ అలర్ట్)', '+ वैकल्पिक विवरण जोड़ें (निर्माता, विवरण, स्टॉक अलर्ट)')
                : pick('+ Add Optional Details (Manufacturer, Batch, Expiry, Specs)', '+ ఐచ్ఛిక వివరాలు జోడించండి (తయారీదారు, బ్యాచ్, గడువు)', '+ वैकल्पिक विवरण जोड़ें (निर्माता, बैच, समाप्ति तिथि, अन्य)')}
            </button>

            {showAdvancedProd && (
              <div className="card" style={{ marginTop: 10, background: '#f8fafc', padding: 14 }}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">{pick('Manufacturer (defaults to Brand)', 'తయారీదారు (ఖాళీగా ఉంటే బ్రాండ్)', 'निर्माता (खाली रहने पर ब्रांड ही रहेगा)')}</label>
                    <input className="input-control" value={prodForm.manufacturer} onChange={(e) => setProdForm({ ...prodForm, manufacturer: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Product Name (Telugu)', 'ఉత్పత్తి పేరు (తెలుగు)', 'उत्पाद का नाम (तेलुगु)')}</label>
                    <input className="input-control" value={prodForm.productNameTe} onChange={(e) => setProdForm({ ...prodForm, productNameTe: e.target.value })} />
                  </div>
                </div>

                {prodForm.categoryCode === 'SEEDS' && (
                  <div className="grid-3">
                    <div className="input-group"><label className="input-label">{pick('Crop Name', 'పంట పేరు', 'फसल का नाम')}</label><input className="input-control" value={prodForm.cropName} onChange={(e) => setProdForm({ ...prodForm, cropName: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Seed Variety', 'విత్తన రకం', 'बीज की किस्म')}</label><input className="input-control" value={prodForm.varietyName} onChange={(e) => setProdForm({ ...prodForm, varietyName: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Seed Class', 'విత్తన తరగతి', 'बीज श्रेणी')}</label><input className="input-control" value={prodForm.seedClass} onChange={(e) => setProdForm({ ...prodForm, seedClass: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Germination %', 'మొలకెత్తే శాతం %', 'अंकुरण %')}</label><input type="number" className="input-control" value={prodForm.germinationPct} onChange={(e) => setProdForm({ ...prodForm, germinationPct: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Purity %', 'స్వచ్ఛత %', 'शुद्धता %')}</label><input type="number" className="input-control" value={prodForm.purityPct} onChange={(e) => setProdForm({ ...prodForm, purityPct: e.target.value })} /></div>
                  </div>
                )}

                {prodForm.categoryCode === 'FERTILIZERS' && (
                  <div className="grid-2">
                    <div className="input-group"><label className="input-label">{pick('NPK Composition (e.g. 19-19-19)', 'NPK కూర్పు (ఉదా. 19-19-19)', 'NPK संरचना (उदा. 19-19-19)')}</label><input className="input-control" value={prodForm.npkComposition} onChange={(e) => setProdForm({ ...prodForm, npkComposition: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Fertilizer Type', 'ఎరువు రకం', 'उर्वरक प्रकार')}</label><input className="input-control" value={prodForm.productType} onChange={(e) => setProdForm({ ...prodForm, productType: e.target.value })} /></div>
                  </div>
                )}

                {prodForm.categoryCode === 'PESTICIDES' && (
                  <div className="grid-2">
                    <div className="input-group"><label className="input-label">{pick('Formulation (EC/WP/SC)', 'ఫార్ములేషన్ (EC/WP/SC)', 'फॉर्मूलेशन (EC/WP/SC)')}</label><input className="input-control" value={prodForm.formulation} onChange={(e) => setProdForm({ ...prodForm, formulation: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Registered Uses', 'నమోదిత ఉపయోగాలు', 'पंजीकृत उपयोग')}</label><input className="input-control" value={prodForm.registeredUses} onChange={(e) => setProdForm({ ...prodForm, registeredUses: e.target.value })} /></div>
                  </div>
                )}

                {prodForm.categoryCode !== 'EQUIPMENT' && (
                  <div className="grid-4">
                    <div className="input-group"><label className="input-label">{pick('Batch Number', 'బ్యాచ్ నంబర్', 'बैच नंबर')}</label><input className="input-control" value={prodForm.batchNumber} onChange={(e) => setProdForm({ ...prodForm, batchNumber: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Mfg Date', 'తయారీ తేదీ', 'निर्माण तिथि')}</label><input type="date" className="input-control" value={prodForm.mfgDate} onChange={(e) => setProdForm({ ...prodForm, mfgDate: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Expiry Date', 'గడువు తేదీ', 'समाप्ति तिथि')}</label><input type="date" className="input-control" value={prodForm.expiryDate} onChange={(e) => setProdForm({ ...prodForm, expiryDate: e.target.value })} /></div>
                    <div className="input-group"><label className="input-label">{pick('Low Stock Alert', 'తక్కువ స్టాక్ అలర్ట్', 'कम स्टॉक चेतावनी')}</label><input type="number" className="input-control" value={prodForm.lowStockThreshold} onChange={(e) => setProdForm({ ...prodForm, lowStockThreshold: e.target.value })} /></div>
                  </div>
                )}

                {prodForm.categoryCode === 'EQUIPMENT' && (
                  <div className="input-group" style={{ maxWidth: 260 }}>
                    <label className="input-label">{pick('Low Stock Alert', 'తక్కువ స్టాక్ అలర్ట్', 'कम स्टॉक चेतावनी')}</label>
                    <input type="number" className="input-control" value={prodForm.lowStockThreshold} onChange={(e) => setProdForm({ ...prodForm, lowStockThreshold: e.target.value })} />
                  </div>
                )}

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{pick('Description', 'వివరణ', 'विवरण')}</label>
                  <textarea rows={2} className="input-control" value={prodForm.descriptionText} onChange={(e) => setProdForm({ ...prodForm, descriptionText: e.target.value })} />
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={prodSubmitting}>
              <PlusCircle size={18} />
              <span>
                {prodSubmitting
                  ? pick('Saving Product...', 'సేవ్ అవుతోంది...', 'उत्पाद सहेजा जा रहा है...')
                  : pick('Add Product Now', 'ఇప్పుడే ఉత్పత్తిని జోడించండి', 'अभी उत्पाद जोड़ें')}
              </span>
            </button>
            <button type="button" onClick={() => setSection('DASHBOARD')} className="btn btn-outline">
              {pick('Cancel', 'రద్దు', 'रद्द करें')}
            </button>
          </div>
        </form>
      )}

      {/* 4. MANAGE PRODUCTS */}
      {section === 'PRODUCTS' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>{pick('Manage Store Products', 'దుకాణ ఉత్పత్తుల నిర్వహణ', 'दुकान के उत्पाद प्रबंधित करें')} ({products.length})</h2>
            <button type="button" onClick={() => setSection('ADD_PRODUCT')} className="btn btn-primary">{pick('+ Add Product', '+ ఉత్పత్తిని జోడించండి', '+ उत्पाद जोड़ें')}</button>
          </div>
          {products.map((p) => (
            <div key={p.listing_id} className="card" style={{ marginBottom: 10, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <div>
                  <strong>{pickName(p.product_name_en, p.product_name_te)}</strong> ({p.brand} • {p.pack_size})
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {catLabel(p.category_code)} • {pick('Price:', 'ధర:', 'कीमत:')} ₹{p.selling_price} • {pick('Stock:', 'స్టాక్:', 'स्टॉक:')} {p.available_stock}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`badge ${p.approval_status === 'APPROVED' ? 'badge-green' : 'badge-amber'}`}>{statusLabel(p.approval_status)}</span>
                  <span className="badge badge-blue">{p.is_active ? statusLabel('ACTIVE') : statusLabel('INACTIVE')}</span>
                  <button type="button" onClick={() => { setEditProdId(p.listing_id); setEditProdPrice(String(p.selling_price)); }} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px' }}><Edit3 size={14} /> {pick('Price', 'ధర', 'कीमत')}</button>
                  <button type="button" onClick={() => toggleProductActive(p)} className="btn btn-secondary" style={{ minHeight: 34, padding: '4px 10px' }}>{p.is_active ? pick('Deactivate', 'నిష్క్రియం చేయండి', 'निष्क्रिय करें') : pick('Activate', 'యాక్టివేట్ చేయండి', 'सक्रिय करें')}</button>
                  <button type="button" onClick={() => deleteProduct(p.listing_id)} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px', color: 'var(--danger-red)' }}><Trash2 size={14} /></button>
                </div>
              </div>
              {editProdId === p.listing_id && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input type="number" className="input-control" style={{ maxWidth: 160 }} value={editProdPrice} onChange={(e) => setEditProdPrice(e.target.value)} />
                  <button type="button" onClick={() => saveEditPrice(p.listing_id)} className="btn btn-primary">{pick('Save Price', 'ధర సేవ్ చేయండి', 'कीमत सहेजें')}</button>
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
              <div className="card" style={{ background: '#fef2f2' }}><strong>{pick('Out of Stock:', 'స్టాక్ అయిపోయింది:', 'स्टॉक समाप्त:')} {inventory.alerts.outOfStock.length}</strong></div>
              <div className="card" style={{ background: '#fffbeb' }}><strong>{pick('Low Stock:', 'తక్కువ స్టాక్:', 'कम स्टॉक:')} {inventory.alerts.lowStock.length}</strong></div>
              <div className="card" style={{ background: '#fffbeb' }}><strong>{pick('Expiring (45d):', 'గడువు ముగిసేవి (45రో):', 'समाप्त होने वाले (45 दिन):')} {inventory.alerts.expiringSoon.length}</strong></div>
              <div className="card" style={{ background: '#fef2f2' }}><strong>{pick('Expired Batches:', 'గడువు ముగిసిన బ్యాచ్‌లు:', 'समाप्त बैच:')} {inventory.alerts.expired.length}</strong></div>
            </div>
          )}

          <form onSubmit={submitInventory} className="card">
            <h3 style={{ marginTop: 0 }}>{pick('Add Stock / Batch / Adjustment (Negative Stock Blocked)', 'స్టాక్ / బ్యాచ్ / సర్దుబాటు జోడించండి (నెగటివ్ స్టాక్ నిరోధించబడింది)', 'स्टॉक / बैच / समायोजन जोड़ें (नेगेटिव स्टॉक अवरुद्ध)')}</h3>
            <div className="grid-3">
              <select className="input-control" value={invForm.listingId} onChange={(e) => setInvForm({ ...invForm, listingId: e.target.value })} required>
                <option value="">{pick('-- Select Product --', '-- ఉత్పత్తిని ఎంచుకోండి --', '-- उत्पाद चुनें --')}</option>
                {products.map((p) => <option key={p.listing_id} value={p.listing_id}>{pickName(p.product_name_en, p.product_name_te)} ({pick('Stock:', 'స్టాక్:', 'स्टॉक:')} {p.available_stock})</option>)}
              </select>
              <select className="input-control" value={invForm.movementType} onChange={(e) => setInvForm({ ...invForm, movementType: e.target.value })}>
                <option value="ADD_STOCK">{pick('Add New Stock (+)', 'కొత్త స్టాక్ జోడించండి (+)', 'नया स्टॉक जोड़ें (+)')}</option>
                <option value="ADJUSTMENT">{pick('Stock Adjustment (+/-)', 'స్టాక్ సర్దుబాటు (+/-)', 'स्टॉक समायोजन (+/-)')}</option>
                <option value="EXPIRED_WRITE_OFF">{pick('Expired Batch Write-off (-)', 'గడువు ముగిసిన బ్యాచ్ తొలగింపు (-)', 'समाप्त बैच राइट-ऑफ़ (-)')}</option>
              </select>
              <input type="number" className="input-control" placeholder={pick('Quantity (+/-)', 'పరిమాణం (+/-)', 'मात्रा (+/-)')} value={invForm.qtyDelta} onChange={(e) => setInvForm({ ...invForm, qtyDelta: e.target.value })} required />
              <input className="input-control" placeholder={pick('New Batch No.', 'కొత్త బ్యాచ్ నం.', 'नया बैच नंबर')} value={invForm.batchNumber} onChange={(e) => setInvForm({ ...invForm, batchNumber: e.target.value })} />
              <input type="date" className="input-control" value={invForm.expiryDate} onChange={(e) => setInvForm({ ...invForm, expiryDate: e.target.value })} />
              <input className="input-control" placeholder={pick('Reason / Notes', 'కారణం / గమనికలు', 'कारण / नोट्स')} value={invForm.notes} onChange={(e) => setInvForm({ ...invForm, notes: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 10 }}>{pick('Record Stock Movement', 'స్టాక్ మార్పును నమోదు చేయండి', 'स्टॉक गतिविधि दर्ज करें')}</button>
          </form>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>{pick('Stock Movement History', 'స్టాక్ మార్పుల చరిత్ర', 'स्टॉक गतिविधि इतिहास')}</h3>
            {inventory?.movements?.map((m) => (
              <div key={m.inventory_log_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.9rem' }}>
                <strong>{pickName(m.product_name_en, m.product_name_te)}</strong> • {m.movement_type} ({m.qty_delta > 0 ? `+${m.qty_delta}` : m.qty_delta}) → {pick('Balance:', 'బ్యాలెన్స్:', 'शेष:')} <strong>{m.balance_after}</strong> • {m.notes || ''} ({m.created_at})
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. FARMER ENQUIRIES */}
      {section === 'ENQUIRIES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Farmer Enquiries', 'రైతు విచారణలు', 'किसान पूछताछ')} ({enquiries.length})</h2>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} className="card" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong>#{e.enquiry_id} • {pickName(e.product_name_en, e.product_name_te)} ({e.pack_size})</strong>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {pick('Farmer:', 'రైతు:', 'किसान:')} {e.farmer_name} ({e.farmer_mobile}) • {pick('Qty:', 'పరిమాణం:', 'मात्रा:')} {e.required_quantity} • {pick('Stock:', 'స్టాక్:', 'स्टॉक:')} {e.available_stock}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="badge badge-green">{statusLabel(e.status)}</span>
                  <button type="button" onClick={() => setEnqRespondId(e.enquiry_id)} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 12px' }}>{pick('Respond / Convert', 'స్పందించండి / ఆర్డర్‌గా మార్చండి', 'जवाब दें / ऑर्डर में बदलें')}</button>
                </div>
              </div>
              {e.message_text && <p style={{ margin: '6px 0' }}>"{e.message_text}"</p>}

              {enqRespondId === e.enquiry_id && (
                <form onSubmit={submitEnquiryResponse} style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="grid-3">
                    <select className="input-control" value={enqForm.status} onChange={(ev) => setEnqForm({ ...enqForm, status: ev.target.value })}>
                      {['New', 'Viewed', 'Responded', 'Negotiating', 'Converted', 'Closed'].map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                    </select>
                    <input type="number" className="input-control" placeholder={pick('Quoted Price (₹)', 'కోట్ చేసిన ధర (₹)', 'प्रस्तावित कीमत (₹)')} value={enqForm.sellerResponsePrice} onChange={(ev) => setEnqForm({ ...enqForm, sellerResponsePrice: ev.target.value })} />
                    <input className="input-control" placeholder={pick('Availability & pickup note', 'లభ్యత & పికప్ గమనిక', 'उपलब्धता और पिकअप नोट')} value={enqForm.sellerResponseNote} onChange={(ev) => setEnqForm({ ...enqForm, sellerResponseNote: ev.target.value })} />
                  </div>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '8px 0' }}>
                    <input type="checkbox" checked={enqForm.convertToOrder} onChange={(ev) => setEnqForm({ ...enqForm, convertToOrder: ev.target.checked, status: ev.target.checked ? 'Converted' : enqForm.status })} />
                    {pick('Convert to Confirmed Order & deduct stock automatically', 'నిర్ధారిత ఆర్డర్‌గా మార్చండి & స్టాక్ స్వయంచాలకంగా తగ్గించండి', 'पुष्ट ऑर्डर में बदलें और स्टॉक स्वतः घटाएं')}
                  </label>
                  <button type="submit" className="btn btn-primary">{pick('Send Response', 'స్పందన పంపండి', 'जवाब भेजें')}</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 7. ORDERS */}
      {section === 'ORDERS' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Store Orders', 'దుకాణ ఆర్డర్లు', 'दुकान के ऑर्डर')} ({orders.length})</h2>
          {orders.map((o) => (
            <div key={o.order_id} className="card" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{o.order_number} — {o.farmer_name} ({o.farmer_mobile})</strong>
                <span className="badge badge-green">₹{o.total_amount} • {statusLabel(o.order_status)}</span>
              </div>
              {o.items?.map((it) => (
                <div key={it.order_item_id} style={{ fontSize: '0.88rem' }}>{pickName(it.product_name_en, it.product_name_te)} ({it.pack_size}) × {it.quantity} = ₹{it.line_total}</div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* 8. SALES REPORTS */}
      {section === 'REPORTS' && reports && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Sales Reports', 'అమ్మకాల నివేదికలు', 'बिक्री रिपोर्ट')}</h2>
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="card" style={{ background: 'var(--bg-mint)' }}><strong>{pick('Total Orders:', 'మొత్తం ఆర్డర్లు:', 'कुल ऑर्डर:')} {reports.totals?.totalOrders || 0}</strong></div>
            <div className="card" style={{ background: 'var(--bg-mint)' }}><strong>{pick('Total Revenue:', 'మొత్తం ఆదాయం:', 'कुल आय:')} ₹{reports.totals?.totalRevenue || 0}</strong></div>
          </div>
          {reports.byCategory?.map((c) => (
            <div key={c.categoryName} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{pickName(c.categoryName, c.categoryName)}:</strong> {c.itemsSold} {pick('items', 'వస్తువులు', 'आइटम')} • ₹{c.revenue}
            </div>
          ))}
        </div>
      )}

      {/* 9. LICENCE MANAGEMENT */}
      {section === 'LICENCES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Regulatory Licences', 'నియంత్రణ లైసెన్స్‌లు', 'नियामक लाइसेंस')}</h2>
          {(dash?.sellerLicences || []).map((l) => (
            <div key={l.licence_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>{l.licence_type} — {l.licence_number}</strong>
                <span className={`badge ${l.verification_status === 'VERIFIED' ? 'badge-green' : 'badge-amber'}`}>{statusLabel(l.verification_status)} • {pick('Valid until', 'చెల్లుబాటు తేదీ', 'वैधता तिथि')} {l.valid_until}</span>
              </div>
            </div>
          ))}
          <form onSubmit={submitNewLicence} style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
            <h3>{pick('Add / Renew Licence', 'లైసెన్స్ జోడించండి / పునరుద్ధరించండి', 'लाइसेंस जोड़ें / नवीनीकरण करें')}</h3>
            <div className="grid-3">
              <select className="input-control" value={licForm.licenceType} onChange={(e) => setLicForm({ ...licForm, licenceType: e.target.value })}>
                <option value="SEED">{pick('Seed Licence', 'విత్తన లైసెన్స్', 'बीज लाइसेंस')}</option>
                <option value="FERTILIZER">{pick('Fertilizer Licence', 'ఎరువుల లైసెన్స్', 'उर्वरक लाइसेंस')}</option>
                <option value="PESTICIDE">{pick('Pesticide Licence', 'పురుగుమందుల లైసెన్స్', 'कीटनाशक लाइसेंस')}</option>
                <option value="GENERAL">{pick('General', 'సాధారణ', 'सामान्य')}</option>
              </select>
              <input className="input-control" placeholder={pick('Licence Number', 'లైసెన్స్ నంబర్', 'लाइसेंस नंबर')} value={licForm.licenceNumber} onChange={(e) => setLicForm({ ...licForm, licenceNumber: e.target.value })} required />
              <input type="date" className="input-control" value={licForm.validUntil} onChange={(e) => setLicForm({ ...licForm, validUntil: e.target.value })} required />
            </div>
            <input type="file" accept="image/*,application/pdf" className="input-control" style={{ margin: '10px 0' }} onChange={(e) => setLicFile(e.target.files?.[0] || null)} />
            <button type="submit" className="btn btn-primary">{pick('Upload Licence', 'లైసెన్స్ అప్‌లోడ్ చేయండి', 'लाइसेंस अपलोड करें')}</button>
          </form>
        </div>
      )}

      {/* 10. NOTIFICATIONS */}
      {section === 'NOTIFICATIONS' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Seller Notifications', 'విక్రేత సమాచారం', 'विक्रेता सूचनाएं')}</h2>
          {notifications.length === 0 ? <p>{pick('No store notifications yet.', 'ఇంకా దుకాణ సమాచారం ఏమీ లేదు.', 'अभी तक दुकान की कोई सूचना नहीं है।')}</p> : notifications.map((n) => (
            <div key={n.seller_notif_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
              <strong>{pick(n.title_en, n.title_te || n.title_en, n.title_hi || n.title_en)}</strong>
              <div>{pick(n.body_en, n.body_te || n.body_en, n.body_hi || n.body_en)}</div>
            </div>
          ))}
        </div>
      )}

      {/* 11. SETTINGS */}
      {section === 'SETTINGS' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Shop Settings & Compliance', 'దుకాణం సెట్టింగ్‌లు & నిబంధనలు', 'दुकान सेटिंग्स और अनुपालन')}</h2>
          <p>{pick('All Seeds, Fertilizers, and Pesticide batches remain strictly subject to valid licence expiry checks and Admin approval before appearing in the Farmer Store.', 'అన్ని విత్తనాలు, ఎరువులు మరియు పురుగుమందుల బ్యాచ్‌లు రైతు దుకాణంలో కనిపించే ముందు చెల్లుబాటు అయ్యే లైసెన్స్ గడువు తనిఖీలు మరియు అడ్మిన్ ఆమోదానికి లోబడి ఉంటాయి.', 'सभी बीज, उर्वरक और कीटनाशक बैच किसान स्टोर में दिखने से पहले वैध लाइसेंस समाप्ति जांच और एडमिन अनुमोदन के अधीन हैं।')}</p>
        </div>
      )}

      <SellerProductAdsStrip titleOverride={pick('Live Seller Product Ads Preview', 'ప్రత్యక్ష దుకాణ ప్రకటనలు (Live Store Ads)', 'लाइव विक्रेता उत्पाद विज्ञापन पूर्वावलोकन')} />
    </div>
  );
}
