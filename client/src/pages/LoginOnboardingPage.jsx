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
  const { lang, pick, t } = useLanguage();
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
      setSuccessMsg(lang === 'te' ? data.te : data.en);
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
      title: lang === 'te' ? 'రైతు' : 'Farmer',
      sub: lang === 'te' ? 'పంట & పశువుల అమ్మకం' : 'Sell Crops & Livestock',
    },
    {
      id: 'BUYER',
      icon: <ShoppingBag size={20} />,
      title: lang === 'te' ? 'కొనుగోలుదారు' : 'Buyer / Trader',
      sub: lang === 'te' ? 'రైతుల నుండి నేరుగా కొనుగోలు' : 'Source Direct from Farms',
    },
    {
      id: 'AGRI_SELLER',
      icon: <Store size={20} />,
      title: lang === 'te' ? 'అగ్రి సెల్లర్' : 'Agri Seller',
      sub: lang === 'te' ? 'విత్తనాలు & ఎరువుల దుకాణం' : 'Seeds, Inputs & Tools Store',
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
                {lang === 'te' ? 'గుంటూరు • కృష్ణా • బాపట్ల' : 'Farmers • Buyers • Agri Suppliers'}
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
              <span>{lang === 'te' ? 'జీరో కమిషన్ • నేరుగా వాణిజ్యం' : 'Zero Commission • Direct Farm Trade'}</span>
            </span>

            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(1.45rem, 2.2vw, 1.9rem)', fontWeight: 800, lineHeight: 1.2 }}>
              {isOnboardingStep
                ? lang === 'te'
                  ? 'మీ ఖాతా ప్రొఫైల్‌ను పూర్తి చేయండి'
                  : 'Complete Your Profile to Get Started'
                : lang === 'te'
                ? 'రైతులు & కొనుగోలుదారుల విశ్వసనీయ డిజిటల్ వేదిక'
                : 'Trusted Digital Marketplace for Indian Agriculture'}
            </h2>
            <p style={{ margin: '0 0 24px', fontSize: '0.94rem', color: 'rgba(255,255,255,0.86)', lineHeight: 1.55 }}>
              {lang === 'te'
                ? 'పంటలు, పాడి పశువులు మరియు వ్యవసాయ ఇన్‌పుట్‌లను నేరుగా ఫోన్ & వాట్సాప్ ద్వారా కొనుగోలు చేయండి లేదా అమ్మండి.'
                : 'List produce or dairy livestock in 2 simple steps, discover verified local traders, and connect directly via call or WhatsApp.'}
            </p>

            <div style={{ display: 'grid', gap: 12 }}>
              {[
                {
                  icon: <Sprout size={18} color="#fde047" />,
                  title: lang === 'te' ? '2-దశల్లో పంట & పశువుల అమ్మకం' : '2-Step Crop & Livestock Listing',
                  desc: lang === 'te' ? 'జాతి, పాల దిగుబడి, ధర & ఫోటోలతో వేగవంతమైన నమోదు' : 'Dedicated breed, yield, photos & location publishing',
                },
                {
                  icon: <ShieldCheck size={18} color="#86efac" />,
                  title: lang === 'te' ? 'ధృవీకరించిన రైతులు & వ్యాపారులు' : 'Field-Verified Profiles',
                  desc: lang === 'te' ? 'గుంటూరు, కృష్ణా, బాపట్ల కోఆర్డినేటర్ పర్యవేక్షణ' : 'Local coordinator verification & price benchmarks',
                },
                {
                  icon: <Bot size={18} color="#bae6fd" />,
                  title: lang === 'te' ? 'AI పంట డాక్టర్ & అగ్రి స్టోర్' : 'AI Crop Advisory & Certified Store',
                  desc: lang === 'te' ? 'తెగుళ్ల గుర్తింపు & విత్తనాలు, ఎరువుల విచారణలు' : 'Photo pest scan, weather alerts & licensed input dealers',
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
            <span>🔒 {lang === 'te' ? 'ఒకే ఖాతా — వెబ్ & మొబైల్' : 'Single account across Web & Mobile'}</span>
            <span>📞 {lang === 'te' ? 'రైతు హెల్ప్‌లైన్: 1800-180-1551' : 'Helpline: 1800-180-1551'}</span>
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
                      ? lang === 'te' ? 'మొబైల్ OTP లాగిన్' : 'Sign in with Mobile OTP'
                      : lang === 'te' ? 'AgriConnect కు స్వాగతం' : 'Sign in to AgriConnect'}
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: '#4b5563' }}>
                    {lang === 'te'
                      ? 'మీ ఖాతా రకాన్ని ఎంచుకుని 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి'
                      : 'Choose your account type and enter your 10-digit mobile number.'}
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
                  <span>{lang === 'te' ? 'అడ్మిన్' : 'Staff Login'}</span>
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
                        {lang === 'te' ? 'డెమో OTP:' : 'Dev OTP:'} <strong>{devOtpHint}</strong>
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
                      ? lang === 'te' ? 'లాగిన్ / కొనసాగించండి' : 'Sign In / Continue'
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
                    {lang === 'te' ? 'మొబైల్ నంబర్ మార్చండి' : 'Change Mobile Number'}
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
                  {lang === 'te' ? 'త్వరిత డెమో ఖాతాలు' : 'Quick Demo Fill'}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('9848011111', 'FARMER')}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
                  >
                    🌾 Farmer • 9848011111
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('9912011111', 'BUYER')}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
                  >
                    🛒 Buyer • 9912011111
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('9701011111', 'AGRI_SELLER')}
                    className="btn btn-outline"
                    style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
                  >
                    🏪 Seller • 9701011111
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
                  <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>Admin & Coordinator Portal</h1>
                  <div style={{ fontSize: '0.86rem', color: '#64748b' }}>Authorized staff password authentication</div>
                </div>
              </div>

              <form onSubmit={handleAdminPasswordLogin}>
                <div className="input-group">
                  <label className="input-label">Mobile Number</label>
                  <input type="tel" className="input-control" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Password</label>
                  <input type="password" className="input-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: 12 }}>
                  <KeyRound size={18} />
                  <span>Login to Dashboard</span>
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
                  Back to Farmer / Buyer Login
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
                  <Store size={18} /> {lang === 'te' ? 'విక్రేత (Agri Seller)' : 'Agri Input Seller'}
                </button>
              </div>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 800 }}>{t('auth.farmerOnboarding')}</h1>
              <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
                {lang === 'te' ? 'మీ వివరాలు ఒక్కసారి నమోదు చేస్తే సరిపోతుంది.' : 'Complete your simple farm profile once.'}
              </p>

              <form onSubmit={handleCompleteFarmerProfile}>
                <div className="input-group">
                  <label className="input-label">{t('auth.fullName')}</label>
                  <input
                    type="text"
                    required
                    className="input-control"
                    placeholder={lang === 'te' ? 'ఉదా: రామారావు' : 'e.g. Ramarao'}
                    value={farmerForm.fullName}
                    onChange={(e) => setFarmerForm({ ...farmerForm, fullName: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">{t('auth.farmerCategory')}</label>
                  <div className="grid-2">
                    {[
                      { id: 'INDIVIDUAL', en: 'Individual Farmer', te: 'సొంత రైతు' },
                      { id: 'TENANT', en: 'Tenant Farmer', te: 'కౌలు రైతు' },
                      { id: 'FPO', en: 'FPO', te: 'రైతు ఉత్పత్తిదారుల సంఘం (FPO)' },
                      { id: 'COOPERATIVE', en: 'Cooperative', te: 'సహకార సంఘం' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFarmerForm({ ...farmerForm, farmerCategory: cat.id })}
                        className={`btn ${farmerForm.farmerCategory === cat.id ? 'btn-primary' : 'btn-outline'}`}
                      >
                        {farmerForm.farmerCategory === cat.id && <CheckCircle2 size={16} />}
                        <span>{pick(cat.en, cat.te)}</span>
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
                        <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>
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
                        <option key={m.mandal_id} value={m.mandal_id}>{pick(m.mandal_name_en, m.mandal_name_te)}</option>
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
                        <option key={v.village_id} value={v.village_id}>{pick(v.village_name_en, v.village_name_te)}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">{lang === 'te' ? 'మొత్తం పొలం (ఎకరాలు)' : 'Total Farm Land (Acres)'}</label>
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
                  <Store size={18} /> {lang === 'te' ? 'విక్రేత (Agri Seller)' : 'Agri Input Seller'}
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
                      <option value="WHOLESALER">Wholesaler</option>
                      <option value="RETAILER">Retailer</option>
                      <option value="MILLER">Miller / Rice Mill</option>
                      <option value="EXPORTER">Exporter</option>
                      <option value="AGGREGATOR">Aggregator</option>
                      <option value="PROCESSOR">Processor</option>
                      <option value="RETAIL_CHAIN">Retail Chain</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.district')}</label>
                    <select className="input-control" required value={buyerForm.districtId} onChange={(e) => setBuyerForm({ ...buyerForm, districtId: e.target.value })}>
                      {districts.map((d) => (
                        <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">{t('auth.address')}</label>
                  <input type="text" required className="input-control" value={buyerForm.addressLine} onChange={(e) => setBuyerForm({ ...buyerForm, addressLine: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">{lang === 'te' ? 'ఆసక్తి ఉన్న పంటలు' : 'Preferred Products'}</label>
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
                          {pick(p.product_name_en, p.product_name_te)}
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
                  <Store size={18} /> {lang === 'te' ? 'విక్రేత (Agri Seller)' : 'Agri Input Seller'}
                </button>
              </div>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem', fontWeight: 800 }}>
                {lang === 'te' ? 'వ్యవసాయ సామాగ్రి విక్రేత నమోదు' : 'Agricultural Input Seller Registration'}
              </h1>
              <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)' }}>
                {lang === 'te'
                  ? 'విత్తనాలు, ఎరువులు, పురుగుమందులు అమ్మడానికి మీ దుకాణం మరియు లైసెన్స్ వివరాలను నమోదు చేయండి.'
                  : 'Submit your shop profile and regulatory Seed/Fertilizer/Pesticide licences for Admin verification.'}
              </p>
              <form onSubmit={handleCompleteSellerProfile}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">Business / Shop Name *</label>
                    <input type="text" required className="input-control" value={sellerForm.businessName} onChange={(e) => setSellerForm({ ...sellerForm, businessName: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Owner Name *</label>
                    <input type="text" required className="input-control" value={sellerForm.ownerName} onChange={(e) => setSellerForm({ ...sellerForm, ownerName: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Email Address</label>
                    <input type="email" className="input-control" value={sellerForm.email} onChange={(e) => setSellerForm({ ...sellerForm, email: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Business Type *</label>
                    <select className="input-control" value={sellerForm.businessType} onChange={(e) => setSellerForm({ ...sellerForm, businessType: e.target.value })}>
                      <option value="RETAILER">Agri Input Retailer Shop</option>
                      <option value="DISTRIBUTOR_RETAIL">Distributor & Retailer</option>
                      <option value="WHOLESALER">Wholesale Dealer</option>
                      <option value="COOPERATIVE_STORE">FPO / PACS Cooperative Store</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">GST Number (if applicable)</label>
                    <input type="text" className="input-control" placeholder="37AABCU9603R1ZM" value={sellerForm.gstNumber} onChange={(e) => setSellerForm({ ...sellerForm, gstNumber: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Complete Shop Address *</label>
                    <input type="text" required className="input-control" value={sellerForm.shopAddress} onChange={(e) => setSellerForm({ ...sellerForm, shopAddress: e.target.value })} />
                  </div>
                </div>

                <div className="grid-3">
                  <div className="input-group">
                    <label className="input-label">{t('auth.district')} *</label>
                    <select className="input-control" required value={sellerForm.districtId} onChange={(e) => setSellerForm({ ...sellerForm, districtId: e.target.value, mandalId: '', villageId: '' })}>
                      <option value="">--</option>
                      {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">{t('auth.mandal')} *</label>
                    <select className="input-control" required value={sellerForm.mandalId} onChange={(e) => setSellerForm({ ...sellerForm, mandalId: e.target.value, villageId: '' })}>
                      <option value="">--</option>
                      {sellerMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pick(m.mandal_name_en, m.mandal_name_te)}</option>)}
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
                      {sellerVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pick(v.village_name_en, v.village_name_te)}</option>)}
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Shop GPS Location</label>
                  <MapLocationPicker
                    lat={sellerForm.latitude}
                    lng={sellerForm.longitude}
                    onChange={({ lat, lng }) => setSellerForm({ ...sellerForm, latitude: lat, longitude: lng })}
                  />
                </div>

                <div className="card" style={{ background: 'var(--bg-mint)', marginBottom: 14 }}>
                  <strong style={{ display: 'block', marginBottom: 8 }}>Regulatory Licences (Provide at least one)</strong>
                  <div className="grid-2">
                    <div className="input-group">
                      <label className="input-label">Seed Licence No.</label>
                      <input type="text" className="input-control" value={sellerForm.seedLicenceNo} onChange={(e) => setSellerForm({ ...sellerForm, seedLicenceNo: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Seed Licence Valid Until</label>
                      <input type="date" className="input-control" value={sellerForm.seedLicenceValidUntil} onChange={(e) => setSellerForm({ ...sellerForm, seedLicenceValidUntil: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Fertilizer Licence No.</label>
                      <input type="text" className="input-control" value={sellerForm.fertilizerLicenceNo} onChange={(e) => setSellerForm({ ...sellerForm, fertilizerLicenceNo: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Fertilizer Valid Until</label>
                      <input type="date" className="input-control" value={sellerForm.fertilizerLicenceValidUntil} onChange={(e) => setSellerForm({ ...sellerForm, fertilizerLicenceValidUntil: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Pesticide Licence No.</label>
                      <input type="text" className="input-control" value={sellerForm.pesticideLicenceNo} onChange={(e) => setSellerForm({ ...sellerForm, pesticideLicenceNo: e.target.value })} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Pesticide Valid Until</label>
                      <input type="date" className="input-control" value={sellerForm.pesticideLicenceValidUntil} onChange={(e) => setSellerForm({ ...sellerForm, pesticideLicenceValidUntil: e.target.value })} />
                    </div>
                  </div>

                  <div className="grid-2">
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <label className="input-label">Upload Licence Document(s) (PDF/Image)</label>
                      <input type="file" multiple accept="image/*,application/pdf" className="input-control" onChange={(e) => setSellerLicenceDocs(Array.from(e.target.files || []))} />
                    </div>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <label className="input-label">Upload Shop Photograph</label>
                      <input type="file" accept="image/*" className="input-control" onChange={(e) => setSellerShopPhoto(e.target.files?.[0] || null)} />
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                  {loading ? t('common.loading') : 'Submit Seller Registration for Verification'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
