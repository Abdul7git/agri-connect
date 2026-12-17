import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  KeyRound,
  Lock,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Store,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMasterData } from '../context/MasterDataContext';
import { apiRequest } from '../utils/api';
import MapLocationPicker from '../components/MapLocationPicker';

export default function LoginOnboardingPage() {
  const { lang, pick, pickName, t } = useLanguage();
  const { loginWithResponse } = useAuth();
  const { districts, mandals, villages, products } = useMasterData();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialRole =
    searchParams.get('role') === 'BUYER'
      ? 'BUYER'
      : searchParams.get('role') === 'AGRI_SELLER'
      ? 'AGRI_SELLER'
      : 'FARMER';
  const [mode, setMode] = useState('OTP'); // OTP | ADMIN_PASS | FARMER_PROFILE | BUYER_PROFILE | SELLER_PROFILE
  const [otpRequired, setOtpRequired] = useState(false);
  const [role, setRole] = useState(initialRole);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [farmerForm, setFarmerForm] = useState({
    fullName: '',
    farmerCategory: 'INDIVIDUAL',
    fpoOrCoopName: '',
    districtId: '',
    mandalId: '',
    villageId: '',
    totalLandAcres: '',
    latitude: 16.3067,
    longitude: 80.4365,
    sharePhoneWithBuyers: true,
    shareWhatsappWithBuyers: true,
  });

  const [buyerForm, setBuyerForm] = useState({
    fullName: '',
    businessName: '',
    buyerCategory: 'WHOLESALER',
    gstOrLicenseNo: '',
    districtId: '',
    addressLine: '',
    preferredProductIds: [],
  });

  const [sellerForm, setSellerForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    businessType: 'RETAILER',
    gstNumber: '',
    districtId: '',
    mandalId: '',
    villageId: '',
    shopAddress: '',
    latitude: 16.2379,
    longitude: 80.6444,
    seedLicenceNo: '',
    seedLicenceValidUntil: '2027-12-31',
    fertilizerLicenceNo: '',
    fertilizerLicenceValidUntil: '2027-12-31',
    pesticideLicenceNo: '',
    pesticideLicenceValidUntil: '2027-12-31',
  });
  const [sellerShopPhoto, setSellerShopPhoto] = useState(null);
  const [sellerLicenceDocs, setSellerLicenceDocs] = useState([]);

  useEffect(() => {
    apiRequest('/auth/config')
      .then((cfg) => setOtpRequired(Boolean(cfg?.otpRequired)))
      .catch(() => setOtpRequired(false));
  }, []);

  useEffect(() => {
    if (districts.length > 0 && !farmerForm.districtId) {
      setFarmerForm((prev) => ({ ...prev, districtId: String(districts[0].district_id) }));
      setBuyerForm((prev) => ({ ...prev, districtId: String(districts[0].district_id) }));
      setSellerForm((prev) => ({ ...prev, districtId: String(districts[0].district_id) }));
    }
  }, [districts]);

  const filteredMandals = mandals.filter((m) => String(m.district_id) === String(farmerForm.districtId));
  const filteredVillages = villages.filter((v) => String(v.mandal_id) === String(farmerForm.mandalId));
  const sellerMandals = mandals.filter((m) => String(m.district_id) === String(sellerForm.districtId));
  const sellerVillages = villages.filter((v) => String(v.mandal_id) === String(sellerForm.mandalId));

  const completeAuthNavigation = (data) => {
    loginWithResponse(data);
    if (data.needsProfileCompletion) {
      if (data.user.role === 'BUYER') setMode('BUYER_PROFILE');
      else if (data.user.role === 'AGRI_SELLER') setMode('SELLER_PROFILE');
      else setMode('FARMER_PROFILE');
    } else {
      const target =
        data.user.role === 'FARMER'
          ? '/farmer'
          : data.user.role === 'BUYER'
          ? '/buyer'
          : data.user.role === 'AGRI_SELLER'
          ? '/seller'
          : '/admin';
      navigate(target);
    }
  };

  const handleDirectLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/direct-login', {
        method: 'POST',
        body: { mobileNumber: mobile.trim(), role, preferredLanguage: lang },
      });
      completeAuthNavigation(data);
    } catch (err) {
      if (err.message?.includes('OTP')) {
        setOtpRequired(true);
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/request-otp', {
        method: 'POST',
        body: { mobileNumber: mobile.trim(), purpose: 'LOGIN' },
      });
      setOtpSent(true);
      setDevOtpHint(data.devOtp || '');
      if (data.devOtp) setOtp(data.devOtp);
      setSuccessMsg(pick(data.en, data.te, data.hi || 'OTP आपके मोबाइल नंबर पर भेजा गया है'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/verify-otp', {
        method: 'POST',
        body: { mobileNumber: mobile.trim(), otp: otp.trim(), role, preferredLanguage: lang },
      });
      completeAuthNavigation(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminPasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login-password', {
        method: 'POST',
        body: { mobileNumber: mobile.trim(), password },
      });
      loginWithResponse(data);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteFarmerProfile = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/register-farmer', {
        method: 'POST',
        body: {
          fullName: farmerForm.fullName,
          farmerCategory: farmerForm.farmerCategory,
          fpoOrCoopName: farmerForm.fpoOrCoopName || null,
          districtId: Number(farmerForm.districtId),
          mandalId: Number(farmerForm.mandalId),
          villageId: Number(farmerForm.villageId),
          totalLandAcres: farmerForm.totalLandAcres ? Number(farmerForm.totalLandAcres) : null,
          latitude: farmerForm.latitude,
          longitude: farmerForm.longitude,
          preferredLanguage: lang,
          consent: {
            sharePhoneWithBuyers: farmerForm.sharePhoneWithBuyers,
            shareWhatsappWithBuyers: farmerForm.shareWhatsappWithBuyers,
            shareExactFarmGps: true,
          },
        },
      });
      loginWithResponse(data);
      navigate('/farmer');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteBuyerProfile = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/register-buyer', {
        method: 'POST',
        body: {
          fullName: buyerForm.fullName,
          businessName: buyerForm.businessName,
          buyerCategory: buyerForm.buyerCategory,
          gstOrLicenseNo: buyerForm.gstOrLicenseNo || null,
          districtId: Number(buyerForm.districtId),
          addressLine: buyerForm.addressLine,
          preferredProductIds: buyerForm.preferredProductIds,
          preferredLanguage: lang,
        },
      });
      loginWithResponse(data);
      navigate('/buyer');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSellerProfile = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(sellerForm).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') fd.append(k, String(v));
      });
      fd.append('preferredLanguage', lang === 'en' ? 'en' : 'te');
      if (sellerShopPhoto) fd.append('shopPhoto', sellerShopPhoto);
      for (const docFile of sellerLicenceDocs) fd.append('licenceDocs', docFile);

      const data = await apiRequest('/agri-seller/register', { method: 'POST', body: fd, isFormData: true });
      loginWithResponse(data);
      navigate('/seller');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (num, targetRole) => {
    setMobile(num);
    setRole(targetRole);
    setOtpSent(false);
    setDevOtpHint('');
    setError('');
  };

  const roleCards = [
    {
      id: 'FARMER',
      icon: <Sprout size={20} />,
      title: pick('Farmer', 'రైతు', 'किसान'),
      sub: pick('Sell Crops & Livestock', 'పంట & పశువుల అమ్మకం', 'फसल और पशुधन बेचें'),
    },
    {
      id: 'BUYER',
      icon: <ShoppingBag size={20} />,
      title: pick('Buyer / Trader', 'కొనుగోలుదారు', 'खरीदार / व्यापारी'),
      sub: pick('Source Direct from Farms', 'రైతుల నుండి నేరుగా కొనుగోలు', 'सीधे खेतों से खरीदें'),
    },
    {
      id: 'AGRI_SELLER',
      icon: <Store size={20} />,
      title: pick('Agri Seller', 'అగ్రి సెల్లర్', 'कृषि विक्रेता'),
      sub: pick('Seeds, Inputs & Tools Store', 'విత్తనాలు & ఎరువుల దుకాణం', 'बीज, उर्वरक और उपकरण स्टोर'),
    },
  ];

  const isOnboardingStep = ['FARMER_PROFILE', 'BUYER_PROFILE', 'SELLER_PROFILE'].includes(mode);

  return (
    <div className="container" style={{ padding: '28px 16px 60px' }}>
      <div className="login-split-shell">
        {/* LEFT BRAND & TRUST PANEL */}
        <aside className="login-hero-pane">
          <img
            src="/home/hero-seeds.jpg"
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.16,
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 22 }}>
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: 20,
                  padding: '12px 24px',
                  boxShadow: '0 14px 30px rgba(0,0,0,0.22)',
                  border: '2px solid rgba(255,255,255,0.85)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                  maxWidth: '100%',
                }}
              >
                <img
                  src="/logo.jpg"
                  alt="AgriConnect"
                  style={{
                    height: 136,
                    width: 'auto',
                    maxWidth: '100%',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </div>
              <div style={{ fontSize: '0.84rem', opacity: 0.92, fontWeight: 700, letterSpacing: '0.02em' }}>
                {pick('Farmers • Buyers • Agri Suppliers', 'గుంటూరు • కృష్ణా • బాపట్ల', 'किसान • खरीदार • कृषि विक्रेता')}
              </div>
            </div>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.28)',
                padding: '5px 12px',
                borderRadius: 999,
                fontSize: '0.78rem',
                fontWeight: 700,
                marginBottom: 14,
              }}
            >
              <ShieldCheck size={14} />
              <span>{pick('Zero Commission • Direct Farm Trade', 'జీరో కమిషన్ • నేరుగా వాణిజ్యం', 'शून्य कमीशन • सीधा कृषि व्यापार')}</span>
            </span>

            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(1.45rem, 2.2vw, 1.9rem)', fontWeight: 800, lineHeight: 1.2 }}>
              {isOnboardingStep
                ? pick('Complete Your Profile to Get Started', 'మీ ఖాతా ప్రొఫైల్‌ను పూర్తి చేయండి', 'शुरू करने के लिए अपनी प्रोफ़ाइल पूरी करें')
                : pick('Trusted Digital Marketplace for Indian Agriculture', 'రైతులు & కొనుగోలుదారుల విశ్వసనీయ డిజిటల్ వేదిక', 'भारतीय कृषि के लिए विश्वसनीय डिजिटल बाज़ार')}
            </h2>
            <p style={{ margin: '0 0 24px', fontSize: '0.94rem', color: 'rgba(255,255,255,0.86)', lineHeight: 1.55 }}>
              {pick(
                'List produce or dairy livestock in 2 simple steps, discover verified local traders, and connect directly via call or WhatsApp.',
                'పంటలు, పాడి పశువులు మరియు వ్యవసాయ ఇన్‌పుట్‌లను నేరుగా ఫోన్ & వాట్సాప్ ద్వారా కొనుగోలు చేయండి లేదా అమ్మండి.',
                '2 आसान चरणों में फसल या दुधारू पशु सूचीबद्ध करें, सत्यापित स्थानीय व्यापारियों को खोजें और कॉल या व्हाट्सएप से सीधे जुड़ें।'
              )}
            </p>

            <div style={{ display: 'grid', gap: 12 }}>
              {[
                {
                  icon: <Sprout size={18} color="#fde047" />,
                  title: pick('2-Step Crop & Livestock Listing', '2-దశల్లో పంట & పశువుల అమ్మకం', '2 चरणों में फसल और पशुधन सूचीकरण'),
                  desc: pick('Dedicated breed, yield, photos & location publishing', 'జాతి, పాల దిగుబడి, ధర & ఫోటోలతో వేగవంతమైన నమోదు', 'नस्ल, उपज, फ़ोटो और लोकेशन के साथ त्वरित प्रकाशन'),
                },
                {
                  icon: <ShieldCheck size={18} color="#86efac" />,
                  title: pick('Field-Verified Profiles', 'ధృవీకరించిన రైతులు & వ్యాపారులు', 'फ़ील्ड-सत्यापित प्रोफ़ाइल'),
                  desc: pick('Local coordinator verification & price benchmarks', 'గుంటూరు, కృష్ణా, బాపట్ల కోఆర్డినేటర్ పర్యవేక్షణ', 'स्थानीय समन्वयक सत्यापन और बाज़ार भाव मार्गदर्शन'),
                },
                {
                  icon: <Bot size={18} color="#bae6fd" />,
                  title: pick('AI Crop Advisory & Certified Store', 'AI పంట డాక్టర్ & అగ్రి స్టోర్', 'AI फसल सलाह और प्रमाणित स्टोर'),
                  desc: pick('Photo pest scan, weather alerts & licensed input dealers', 'తెగుళ్ల గుర్తింపు & విత్తనాలు, ఎరువుల విచారణలు', 'फ़ोटो कीट जांच, मौसम अलर्ट और लाइसेंस प्राप्त विक्रेता'),
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: 14,
                    padding: '10px 12px',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.14)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {feat.icon}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{feat.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>{feat.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              marginTop: 22,
              paddingTop: 14,
              borderTop: '1px solid rgba(255,255,255,0.18)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              fontSize: '0.78rem',
              color: 'rgba(255,255,255,0.82)',
              fontWeight: 600,
            }}
          >
            <span>🔒 {pick('Single account across Web & Mobile', 'ఒకే ఖాతా — వెబ్ & మొబైల్', 'वेब और मोबाइल के लिए एक ही खाता')}</span>
            <span>📞 {pick('Helpline: 1800-180-1551', 'రైతు హెల్ప్‌లైన్: 1800-180-1551', 'किसान हेल्पलाइन: 1800-180-1551')}</span>
          </div>
        </aside>

        {/* RIGHT FORM PANEL */}
        <section className="login-form-pane">
          {error && <div className="alert alert-error">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}

          {mode === 'OTP' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 18 }}>
                <div>
                  <h1 style={{ margin: '0 0 4px', fontSize: '1.65rem', fontWeight: 800, color: '#111827' }}>
                    {otpRequired
                      ? pick('Sign in with Mobile OTP', 'మొబైల్ OTP లాగిన్', 'मोबाइल OTP से लॉगिन करें')
                      : pick('Sign in to AgriConnect', 'AgriConnect కు స్వాగతం', 'AgriConnect में लॉगिन करें')}
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: '#4b5563' }}>
                    {pick(
                      'Choose your account type and enter your 10-digit mobile number.',
                      'మీ ఖాతా రకాన్ని ఎంచుకుని 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి',
                      'अपना खाता प्रकार चुनें और 10 अंकों का मोबाइल नंबर दर्ज करें।'
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobile('9000000001');
                    setPassword('AgriDemo@123');
                    setError('');
                    setMode('ADMIN_PASS');
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid #d1d5db',
                    background: '#f9fafb',
                    color: '#374151',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Lock size={13} />
                  <span>{pick('Staff Login', 'అడ్మిన్', 'स्टाफ लॉगिन')}</span>
                </button>
              </div>

              {/* Role Selection Cards */}
              <div style={{ marginBottom: 20 }}>
                <div className="input-label" style={{ marginBottom: 8, fontSize: '0.88rem', color: '#374151' }}>
                  {t('auth.chooseRole')}
                </div>
                <div className="grid-3" style={{ gap: 10 }}>
                  {roleCards.map((rc) => {
                    const active = role === rc.id;
                    return (
                      <button
                        key={rc.id}
                        type="button"
                        onClick={() => setRole(rc.id)}
                        className={`login-role-card ${active ? 'active' : ''}`}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <span
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 10,
                              background: active ? '#15803d' : '#e2e8f0',
                              color: active ? '#ffffff' : '#334155',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {rc.icon}
                          </span>
                          {active && <CheckCircle2 size={18} color="#15803d" />}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#111827', marginTop: 2 }}>{rc.title}</div>
                        <div style={{ fontSize: '0.74rem', color: '#4b5563', fontWeight: 600, lineHeight: 1.25 }}>{rc.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile / OTP Form */}
              <form onSubmit={!otpRequired ? handleDirectLogin : otpSent ? handleVerifyOtp : handleRequestOtp}>
                <div className="input-group">
                  <label className="input-label" style={{ fontSize: '0.9rem' }}>{t('auth.enterMobile')}</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <span
                      className="input-control"
                      style={{
                        width: 74,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        background: '#f1f5f2',
                        color: '#14532d',
                      }}
                    >
                      🇮🇳 +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9848011111"
                      className="input-control"
                      style={{ fontSize: '1.08rem', fontWeight: 700, letterSpacing: '0.04em' }}
                      disabled={otpRequired && otpSent}
                    />
                  </div>
                </div>

                {otpRequired && otpSent && (
                  <div className="input-group">
                    <label className="input-label">{t('auth.enterOtp')}</label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="input-control"
                      style={{ fontSize: '1.4rem', letterSpacing: 6, textAlign: 'center', fontWeight: 800 }}
                    />
                    {devOtpHint && (
                      <div className="alert alert-info" style={{ marginTop: 10, marginBottom: 0 }}>
                        {pick('Dev OTP:', 'డెమో OTP:', 'डेमो OTP:')} <strong>{devOtpHint}</strong>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || mobile.length !== 10}
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', borderRadius: 12, fontSize: '1.02rem' }}
                >
                  <Phone size={18} />
                  <span>
                    {loading
                      ? t('common.loading')
                      : !otpRequired
                      ? pick('Sign In / Continue', 'లాగిన్ / కొనసాగించండి', 'लॉगिन करें / आगे बढ़ें')
                      : otpSent
                      ? t('auth.verifyOtp')
                      : t('auth.sendOtp')}
                  </span>
                  <ArrowRight size={18} />
                </button>

                {otpRequired && otpSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp('');
                    }}
                    className="btn btn-outline"
                    style={{ width: '100%', marginTop: 10 }}
                  >
                    {pick('Change Mobile Number', 'మొబైల్ నంబర్ మార్చండి', 'मोबाइल नंबर बदलें')}
                  </button>
                )}
              </form>

              {/* Quick Demo Accounts */}
              <div
                style={{
                  marginTop: 22,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div style={{ fontSize: '0.78rem', color: '#475569', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  {pick('Quick Demo Fill', 'త్వరిత డెమో ఖాతాలు', 'त्वरित डेमो खाते')}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('9848011111', 'FARMER')}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
                  >
                    🌾 {pick('Farmer', 'రైతు', 'किसान')} • 9848011111
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('9912011111', 'BUYER')}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
                  >
                    🛒 {pick('Buyer', 'కొనుగోలుదారు', 'खरीदार')} • 9912011111
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('9701011111', 'AGRI_SELLER')}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
                  >
                    🏪 {pick('Seller', 'విక్రేత', 'विक्रेता')} • 9701011111
                  </button>
                </div>
              </div>
            </div>
          )}

          {mode === 'ADMIN_PASS' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: '#ecfdf5', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>
                    {pick('Admin & Coordinator Portal', 'అడ్మిన్ & కోఆర్డినేటర్ పోర్టల్', 'एडमिन और समन्वयक पोर्टल')}
                  </h1>
                  <div style={{ fontSize: '0.86rem', color: '#64748b' }}>
                    {pick('Authorized staff password authentication', 'అధికృత సిబ్బంది పాస్‌వర్డ్ లాగిన్', 'अधिकृत स्टाफ पासवर्ड प्रमाणीकरण')}
                  </div>
                </div>
              </div>

              <form onSubmit={handleAdminPasswordLogin}>
                <div className="input-group">
                  <label className="input-label">{pick('Mobile Number', 'మొబైల్ నంబర్', 'मोबाइल नंबर')}</label>
                  <input type="tel" className="input-control" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
                </div>
                <div className="input-group">
                  <label className="input-label">{pick('Password', 'పాస్‌వర్డ్', 'पासवर्ड')}</label>
                  <input type="password" className="input-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: 12 }}>
                  <KeyRound size={18} />
                  <span>{pick('Login to Dashboard', 'డాష్‌బోర్డ్‌కు లాగిన్ అవ్వండి', 'डैशबोर्ड में लॉगिन करें')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('OTP');
                  }}
                  className="btn btn-outline"
                  style={{ width: '100%', marginTop: 10, borderRadius: 12 }}
                >
                  {pick('Back to Farmer / Buyer Login', 'రైతు / కొనుగోలుదారు లాగిన్‌కు తిరిగి వెళ్ళండి', 'किसान / खरीदार लॉगिन पर वापस जाएं')}
                </button>
              </form>
            </div>
          )}

          {mode === 'FARMER_PROFILE' && (
            <div>
              <div className="grid-3" style={{ marginBottom: 16 }}>
                <button type="button" onClick={() => setMode('FARMER_PROFILE')} className="btn btn-primary">
                  <Sprout size={18} /> {t('auth.roleFarmer')}
                </button>
                <button type="button" onClick={() => setMode('BUYER_PROFILE')} className="btn btn-outline">
                  <ShoppingBag size={18} /> {t('auth.roleBuyer')}
                </button>
                <button type="button" onClick={() => setMode('SELLER_PROFILE')} className="btn btn-outline">
                  <Store size={18} /> {pick('Agri Input Seller', 'విక్రేత (Agri Seller)', 'कृषि सामग्री विक्रेता')}
                </button>
              </div>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 800 }}>{t('auth.farmerOnboarding')}</h1>
              <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
                {pick('Complete your simple farm profile once.', 'మీ వివరాలు ఒక్కసారి నమోదు చేస్తే సరిపోతుంది.', 'एक बार अपनी सरल कृषि प्रोफ़ाइल पूरी करें।')}
              </p>

              <form onSubmit={handleCompleteFarmerProfile}>
                <div className="input-group">
                  <label className="input-label">{t('auth.fullName')}</label>
                  <input
                    type="text"
                    required
                    className="input-control"
                    placeholder={pick('e.g. Ramarao', 'ఉదా: రామారావు', 'उदा. रामाराव')}
                    value={farmerForm.fullName}
                    onChange={(e) => setFarmerForm({ ...farmerForm, fullName: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">{t('auth.farmerCategory')}</label>
                  <div className="grid-2">
                    {[
                      { id: 'INDIVIDUAL', en: 'Individual Farmer', te: 'సొంత రైతు', hi: 'व्यक्तिगत किसान' },
                      { id: 'TENANT', en: 'Tenant Farmer', te: 'కౌలు రైతు', hi: 'बटाईदार / किराएदार किसान' },
                      { id: 'FPO', en: 'FPO', te: 'రైతు ఉత్పత్తిదారుల సంఘం (FPO)', hi: 'किसान उत्पादक संगठन (FPO)' },
                      { id: 'COOPERATIVE', en: 'Cooperative', te: 'సహకార సంఘం', hi: 'सहकारी समिति' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFarmerForm({ ...farmerForm, farmerCategory: cat.id })}
                        className={`btn ${farmerForm.farmerCategory === cat.id ? 'btn-primary' : 'btn-outline'}`}
                      >
                        {farmerForm.farmerCategory === cat.id && <CheckCircle2 size={16} />}
                        <span>{pick(cat.en, cat.te, cat.hi)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid-3">
                  <div className="input-group">
                    <label className="input-label">{t('auth.district')}</label>
                    <select
                      className="input-control"
                      required
                      value={farmerForm.districtId}
                      onChange={(e) => setFarmerForm({ ...farmerForm, districtId: e.target.value, mandalId: '', villageId: '' })}
                    >
                      <option value="">--</option>
                      {districts.map((d) => (
                        <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te, d.district_name_hi)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.mandal')}</label>
                    <select
                      className="input-control"
                      required
                      value={farmerForm.mandalId}
                      onChange={(e) => setFarmerForm({ ...farmerForm, mandalId: e.target.value, villageId: '' })}
                    >
                      <option value="">--</option>
                      {filteredMandals.map((m) => (
                        <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te, m.mandal_name_hi)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.village')}</label>
                    <select
                      className="input-control"
                      required
                      value={farmerForm.villageId}
                      onChange={(e) => {
                        const v = filteredVillages.find((item) => String(item.village_id) === e.target.value);
                        setFarmerForm({
                          ...farmerForm,
                          villageId: e.target.value,
                          latitude: v?.latitude || farmerForm.latitude,
                          longitude: v?.longitude || farmerForm.longitude,
                        });
                      }}
                    >
                      <option value="">--</option>
                      {filteredVillages.map((v) => (
                        <option key={v.village_id} value={v.village_id}>{pickName(v.village_name_en, v.village_name_te, v.village_name_hi)}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">{pick('Total Farm Land (Acres)', 'మొత్తం పొలం (ఎకరాలు)', 'कुल कृषि भूमि (एकड़)')}</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="input-control"
                    value={farmerForm.totalLandAcres}
                    onChange={(e) => setFarmerForm({ ...farmerForm, totalLandAcres: e.target.value })}
                    placeholder="5"
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">{t('auth.useGps')}</label>
                  <MapLocationPicker
                    lat={farmerForm.latitude}
                    lng={farmerForm.longitude}
                    onChange={({ lat, lng }) => setFarmerForm({ ...farmerForm, latitude: lat, longitude: lng })}
                  />
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                  {loading ? t('common.loading') : t('common.save')}
                </button>
              </form>
            </div>
          )}

          {mode === 'BUYER_PROFILE' && (
            <div>
              <div className="grid-3" style={{ marginBottom: 16 }}>
                <button type="button" onClick={() => setMode('FARMER_PROFILE')} className="btn btn-outline">
                  <Sprout size={18} /> {t('auth.roleFarmer')}
                </button>
                <button type="button" onClick={() => setMode('BUYER_PROFILE')} className="btn btn-primary">
                  <ShoppingBag size={18} /> {t('auth.roleBuyer')}
                </button>
                <button type="button" onClick={() => setMode('SELLER_PROFILE')} className="btn btn-outline">
                  <Store size={18} /> {pick('Agri Input Seller', 'విక్రేత (Agri Seller)', 'कृषि सामग्री विक्रेता')}
                </button>
              </div>
              <h1 style={{ margin: '0 0 16px', fontSize: '1.45rem', fontWeight: 800 }}>{t('auth.buyerOnboarding')}</h1>
              <form onSubmit={handleCompleteBuyerProfile}>
                <div className="input-group">
                  <label className="input-label">{t('auth.fullName')}</label>
                  <input type="text" required className="input-control" value={buyerForm.fullName} onChange={(e) => setBuyerForm({ ...buyerForm, fullName: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">{t('auth.businessName')}</label>
                  <input type="text" required className="input-control" value={buyerForm.businessName} onChange={(e) => setBuyerForm({ ...buyerForm, businessName: e.target.value })} />
                </div>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">{t('auth.buyerCategory')}</label>
                    <select className="input-control" value={buyerForm.buyerCategory} onChange={(e) => setBuyerForm({ ...buyerForm, buyerCategory: e.target.value })}>
                      <option value="WHOLESALER">{pick('Wholesaler', 'హోల్‌సేలర్', 'थोक व्यापारी')}</option>
                      <option value="RETAILER">{pick('Retailer', 'రిటైలర్', 'खुदरा विक्रेता')}</option>
                      <option value="MILLER">{pick('Miller / Rice Mill', 'మిల్లర్ / రైస్ మిల్', 'मिलर / राइस मिल')}</option>
                      <option value="EXPORTER">{pick('Exporter', 'ఎగుమతిదారు', 'निर्यातक')}</option>
                      <option value="AGGREGATOR">{pick('Aggregator', 'అగ్రిగేటర్', 'एग्रीगेटर / संग्रहकर्ता')}</option>
                      <option value="PROCESSOR">{pick('Processor', 'ప్రాసెసర్', 'प्रोसेसर')}</option>
                      <option value="RETAIL_CHAIN">{pick('Retail Chain', 'రిటైల్ చైన్', 'रिटेल चेन')}</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.district')}</label>
                    <select className="input-control" required value={buyerForm.districtId} onChange={(e) => setBuyerForm({ ...buyerForm, districtId: e.target.value })}>
                      {districts.map((d) => (
                        <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te, d.district_name_hi)}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">{t('auth.address')}</label>
                  <input type="text" required className="input-control" value={buyerForm.addressLine} onChange={(e) => setBuyerForm({ ...buyerForm, addressLine: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">{pick('Preferred Products', 'ఆసక్తి ఉన్న పంటలు', 'पसंदीदा फसलें / उत्पाद')}</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {products.map((p) => {
                      const selected = buyerForm.preferredProductIds.includes(p.product_id);
                      return (
                        <button
                          key={p.product_id}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? buyerForm.preferredProductIds.filter((id) => id !== p.product_id)
                              : [...buyerForm.preferredProductIds, p.product_id];
                            setBuyerForm({ ...buyerForm, preferredProductIds: next });
                          }}
                          className={`btn ${selected ? 'btn-primary' : 'btn-outline'}`}
                          style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.88rem' }}
                        >
                          {pickName(p.product_name_en, p.product_name_te, p.product_name_hi)}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                  {loading ? t('common.loading') : t('common.save')}
                </button>
              </form>
            </div>
          )}

          {mode === 'SELLER_PROFILE' && (
            <div>
              <div className="grid-3" style={{ marginBottom: 16 }}>
                <button type="button" onClick={() => setMode('FARMER_PROFILE')} className="btn btn-outline">
                  <Sprout size={18} /> {t('auth.roleFarmer')}
                </button>
                <button type="button" onClick={() => setMode('BUYER_PROFILE')} className="btn btn-outline">
                  <ShoppingBag size={18} /> {t('auth.roleBuyer')}
                </button>
                <button type="button" onClick={() => setMode('SELLER_PROFILE')} className="btn btn-primary">
                  <Store size={18} /> {pick('Agri Input Seller', 'విక్రేత (Agri Seller)', 'कृषि सामग्री विक्रेता')}
                </button>
              </div>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem', fontWeight: 800 }}>
                {pick('Agricultural Input Seller Registration', 'వ్యవసాయ సామాగ్రి విక్రేత నమోదు', 'कृषि सामग्री विक्रेता पंजीकरण')}
              </h1>
              <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)' }}>
                {pick(
                  'Submit your shop profile and regulatory Seed/Fertilizer/Pesticide licences for Admin verification.',
                  'విత్తనాలు, ఎరువులు, పురుగుమందులు అమ్మడానికి మీ దుకాణం మరియు లైసెన్స్ వివరాలను నమోదు చేయండి.',
                  'एडमिन सत्यापन के लिए अपनी दुकान का विवरण और बीज/उर्वरक/कीटनाशक लाइसेंस जमा करें।'
                )}
              </p>
              <form onSubmit={handleCompleteSellerProfile}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">{pick('Business / Shop Name *', 'వ్యాపారం / దుకాణం పేరు *', 'व्यापार / दुकान का नाम *')}</label>
                    <input type="text" required className="input-control" value={sellerForm.businessName} onChange={(e) => setSellerForm({ ...sellerForm, businessName: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Owner Name *', 'యజమాని పేరు *', 'मालिक का नाम *')}</label>
                    <input type="text" required className="input-control" value={sellerForm.ownerName} onChange={(e) => setSellerForm({ ...sellerForm, ownerName: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Email Address', 'ఇమెయిల్ చిరునామా', 'ईमेल पता')}</label>
                    <input type="email" className="input-control" value={sellerForm.email} onChange={(e) => setSellerForm({ ...sellerForm, email: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Business Type *', 'వ్యాపార రకం *', 'व्यापार का प्रकार *')}</label>
                    <select className="input-control" value={sellerForm.businessType} onChange={(e) => setSellerForm({ ...sellerForm, businessType: e.target.value })}>
                      <option value="RETAILER">{pick('Agri Input Retailer Shop', 'అగ్రి ఇన్‌పుట్ రిటైల్ దుకాణం', 'कृषि सामग्री खुदरा दुकान')}</option>
                      <option value="DISTRIBUTOR_RETAIL">{pick('Distributor & Retailer', 'డిస్ట్రిబ్యూటర్ & రిటైలర్', 'वितरक और खुदरा विक्रेता')}</option>
                      <option value="WHOLESALER">{pick('Wholesale Dealer', 'హోల్‌సేల్ డీలర్', 'थोक विक्रेता')}</option>
                      <option value="COOPERATIVE_STORE">{pick('FPO / PACS Cooperative Store', 'FPO / PACS సహకార దుకాణం', 'FPO / PACS सहकारी स्टोर')}</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">{pick('GST Number (if applicable)', 'GST నంబర్ (వర్తిస్తే)', 'GST नंबर (यदि लागू हो)')}</label>
                    <input type="text" className="input-control" placeholder="37AABCU9603R1ZM" value={sellerForm.gstNumber} onChange={(e) => setSellerForm({ ...sellerForm, gstNumber: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Complete Shop Address *', 'పూర్తి దుకాణం చిరునామా *', 'दुकान का पूरा पता *')}</label>
                    <input type="text" required className="input-control" value={sellerForm.shopAddress} onChange={(e) => setSellerForm({ ...sellerForm, shopAddress: e.target.value })} />
                  </div>
                </div>

                <div className="grid-3">
                  <div className="input-group">
                    <label className="input-label">{t('auth.district')} *</label>
                    <select className="input-control" required value={sellerForm.districtId} onChange={(e) => setSellerForm({ ...sellerForm, districtId: e.target.value, mandalId: '', villageId: '' })}>
                      <option value="">--</option>
                      {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te, d.district_name_hi)}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.mandal')} *</label>
                    <select className="input-control" required value={sellerForm.mandalId} onChange={(e) => setSellerForm({ ...sellerForm, mandalId: e.target.value, villageId: '' })}>
                      <option value="">--</option>
                      {sellerMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te, m.mandal_name_hi)}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.village')} *</label>
                    <select
                      className="input-control"
                      required
                      value={sellerForm.villageId}
                      onChange={(e) => {
                        const v = sellerVillages.find((item) => String(item.village_id) === e.target.value);
                        setSellerForm({
                          ...sellerForm,
                          villageId: e.target.value,
                          latitude: v?.latitude || sellerForm.latitude,
                          longitude: v?.longitude || sellerForm.longitude,
                        });
                      }}
                    >
                      <option value="">--</option>
                      {sellerVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pickName(v.village_name_en, v.village_name_te, v.village_name_hi)}</option>)}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">{pick('Shop GPS Location', 'దుకాణం GPS లొకేషన్', 'दुकान का GPS स्थान')}</label>
                  <MapLocationPicker
                    lat={sellerForm.latitude}
                    lng={sellerForm.longitude}
                    onChange={({ lat, lng }) => setSellerForm({ ...sellerForm, latitude: lat, longitude: lng })}
                  />
                </div>

                <div className="card" style={{ background: 'var(--bg-mint)', marginBottom: 14 }}>
                  <strong style={{ display: 'block', marginBottom: 8 }}>
                    {pick('Regulatory Licences (Provide at least one)', 'నియంత్రణ లైసెన్సులు (కనీసం ఒకటి ఇవ్వండి)', 'नियामक लाइसेंस (कम से कम एक दें)')}
                  </strong>
                  <div className="grid-2">
                    <div className="input-group">
                      <label className="input-label">{pick('Seed Licence No.', 'విత్తన లైసెన్స్ నం.', 'बीज लाइसेंस नंबर')}</label>
                      <input type="text" className="input-control" value={sellerForm.seedLicenceNo} onChange={(e) => setSellerForm({ ...sellerForm, seedLicenceNo: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">{pick('Seed Licence Valid Until', 'విత్తన లైసెన్స్ గడువు తేదీ', 'बीज लाइसेंस की वैधता तिथि')}</label>
                      <input type="date" className="input-control" value={sellerForm.seedLicenceValidUntil} onChange={(e) => setSellerForm({ ...sellerForm, seedLicenceValidUntil: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">{pick('Fertilizer Licence No.', 'ఎరువుల లైసెన్స్ నం.', 'उर्वरक लाइसेंस नंबर')}</label>
                      <input type="text" className="input-control" value={sellerForm.fertilizerLicenceNo} onChange={(e) => setSellerForm({ ...sellerForm, fertilizerLicenceNo: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">{pick('Fertilizer Valid Until', 'ఎరువుల లైసెన్స్ గడువు తేదీ', 'उर्वरक लाइसेंस की वैधता तिथि')}</label>
                      <input type="date" className="input-control" value={sellerForm.fertilizerLicenceValidUntil} onChange={(e) => setSellerForm({ ...sellerForm, fertilizerLicenceValidUntil: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">{pick('Pesticide Licence No.', 'పురుగుమందుల లైసెన్స్ నం.', 'कीटनाशक लाइसेंस नंबर')}</label>
                      <input type="text" className="input-control" value={sellerForm.pesticideLicenceNo} onChange={(e) => setSellerForm({ ...sellerForm, pesticideLicenceNo: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">{pick('Pesticide Valid Until', 'పురుగుమందుల లైసెన్స్ గడువు తేదీ', 'कीटनाशक लाइसेंस की वैधता तिथि')}</label>
                      <input type="date" className="input-control" value={sellerForm.pesticideLicenceValidUntil} onChange={(e) => setSellerForm({ ...sellerForm, pesticideLicenceValidUntil: e.target.value })} />
                    </div>
                  </div>

                  <div className="grid-2">
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <label className="input-label">{pick('Upload Licence Document(s) (PDF/Image)', 'లైసెన్స్ పత్రాలను అప్‌లోడ్ చేయండి (PDF/ఫోటో)', 'लाइसेंस दस्तावेज़ अपलोड करें (PDF/फ़ोटो)')}</label>
                      <input type="file" multiple accept="image/*,application/pdf" className="input-control" onChange={(e) => setSellerLicenceDocs(Array.from(e.target.files || []))} />
                    </div>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <label className="input-label">{pick('Upload Shop Photograph', 'దుకాణం ఫోటో అప్‌లోడ్ చేయండి', 'दुकान की फ़ोटो अपलोड करें')}</label>
                      <input type="file" accept="image/*" className="input-control" onChange={(e) => setSellerShopPhoto(e.target.files?.[0] || null)} />
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                  {loading ? t('common.loading') : pick('Submit Seller Registration for Verification', 'ధృవీకరణ కోసం విక్రేత నమోదును సమర్పించండి', 'सत्यापन के लिए विक्रेता पंजीकरण जमा करें')}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
