import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Phone, KeyRound, Sprout, ShoppingBag, ShieldCheck, CheckCircle2, Store } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMasterData } from '../context/MasterDataContext';
import { apiRequest } from '../utils/api';
import MapLocationPicker from '../components/MapLocationPicker';

export default function LoginOnboardingPage() {
  const { lang, pick, t } = useLanguage();
  const { loginWithResponse, user } = useAuth();
  const { districts, mandals, villages, products } = useMasterData();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialRole = searchParams.get('role') === 'BUYER'
    ? 'BUYER'
    : searchParams.get('role') === 'AGRI_SELLER'
    ? 'AGRI_SELLER'
    : 'FARMER';
  const [mode, setMode] = useState('OTP'); // OTP | ADMIN_PASS | FARMER_PROFILE | BUYER_PROFILE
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

  // Farmer profile fields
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

  // Buyer profile fields
  const [buyerForm, setBuyerForm] = useState({
    fullName: '',
    businessName: '',
    buyerCategory: 'WHOLESALER',
    gstOrLicenseNo: '',
    districtId: '',
    addressLine: '',
    preferredProductIds: [],
  });

  // Seller profile fields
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

  // Quick demo helper buttons in dev mode
  const fillDemoAccount = (num, targetRole) => {
    setMobile(num);
    setRole(targetRole);
    setOtpSent(false);
    setDevOtpHint('');
  };

  return (
    <div className="container" style={{ maxWidth: 620, padding: '28px 16px 60px' }}>
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <img
          src="/logo.jpg"
          alt="AgriConnect Logo"
          style={{
            height: 76,
            width: 'auto',
            borderRadius: 12,
            background: '#fff',
            padding: '4px 12px',
            border: '1px solid var(--border-subtle)',
          }}
        />
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {mode === 'OTP' && (
        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.6rem', fontWeight: 800 }}>
            {otpRequired
              ? lang === 'te' ? 'మొబైల్ నంబర్‌తో లాగిన్' : 'Mobile OTP Login'
              : lang === 'te' ? 'మొబైల్ నంబర్‌తో లాగిన్' : 'Mobile Login'}
          </h1>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
            {t('auth.welcomeSubtitle')}
          </p>

          <div style={{ marginBottom: 18 }}>
            <div className="input-label" style={{ marginBottom: 8 }}>{t('auth.chooseRole')}</div>
            <div className="grid-3">
              <button
                type="button"
                onClick={() => setRole('FARMER')}
                className={`btn btn-lg ${role === 'FARMER' ? 'btn-primary' : 'btn-outline'}`}
              >
                <Sprout size={20} />
                <span>{t('auth.roleFarmer')}</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('BUYER')}
                className={`btn btn-lg ${role === 'BUYER' ? 'btn-primary' : 'btn-outline'}`}
              >
                <ShoppingBag size={20} />
                <span>{t('auth.roleBuyer')}</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('AGRI_SELLER')}
                className={`btn btn-lg ${role === 'AGRI_SELLER' ? 'btn-primary' : 'btn-outline'}`}
              >
                <Store size={20} />
                <span>{lang === 'te' ? 'వ్యవసాయ సామాగ్రి విక్రేత' : 'Agri Input Seller'}</span>
              </button>
            </div>
          </div>

          <form onSubmit={!otpRequired ? handleDirectLogin : otpSent ? handleVerifyOtp : handleRequestOtp}>
            <div className="input-group">
              <label className="input-label">{t('auth.enterMobile')}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="input-control" style={{ width: 72, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, background: 'var(--bg-mint)' }}>
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="9848011111"
                  className="input-control"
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

            <button type="submit" disabled={loading || mobile.length !== 10} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              <Phone size={20} />
              <span>
                {loading
                  ? t('common.loading')
                  : !otpRequired
                  ? lang === 'te' ? 'లాగిన్ అవ్వండి →' : 'Login / Continue →'
                  : otpSent
                  ? t('auth.verifyOtp')
                  : t('auth.sendOtp')}
              </span>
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

          {/* Dev Sample Quick Fill + Admin Switch */}
          <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 700 }}>
              {lang === 'te' ? 'డెమో ఖాతాలు (టెస్టింగ్ కోసం):' : 'Development Demo Accounts:'}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => fillDemoAccount('9848011111', 'FARMER')} className="btn btn-secondary" style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.85rem' }}>
                Farmer (Guntur)
              </button>
              <button type="button" onClick={() => fillDemoAccount('9912011111', 'BUYER')} className="btn btn-secondary" style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.85rem' }}>
                Buyer (Exporter)
              </button>
              <button type="button" onClick={() => fillDemoAccount('9701011111', 'AGRI_SELLER')} className="btn btn-secondary" style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.85rem' }}>
                Agri Input Seller (Tenali)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobile('9000000001');
                  setPassword('AgriDemo@123');
                  setMode('ADMIN_PASS');
                }}
                className="btn btn-outline"
                style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.85rem' }}
              >
                <ShieldCheck size={15} /> Admin Login
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 'ADMIN_PASS' && (
        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem', fontWeight: 800 }}>
            Admin / Field Coordinator Login
          </h1>
          <form onSubmit={handleAdminPasswordLogin}>
            <div className="input-group">
              <label className="input-label">Mobile Number</label>
              <input type="tel" className="input-control" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
            </div>
            <div className="input-group">
              <label className="input-label">Password</label>
              <input type="password" className="input-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              <KeyRound size={20} /> Login to Dashboard
            </button>
            <button type="button" onClick={() => setMode('OTP')} className="btn btn-outline" style={{ width: '100%', marginTop: 10 }}>
              Back to Farmer / Buyer OTP Login
            </button>
          </form>
        </div>
      )}

      {mode === 'FARMER_PROFILE' && (
        <div className="card" style={{ padding: 28 }}>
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
          <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem', fontWeight: 800 }}>{t('auth.farmerOnboarding')}</h1>
          <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)' }}>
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
        <div className="card" style={{ padding: 28 }}>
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
          <h1 style={{ margin: '0 0 16px', fontSize: '1.5rem', fontWeight: 800 }}>{t('auth.buyerOnboarding')}</h1>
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
        <div className="card" style={{ padding: 28 }}>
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
          <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem', fontWeight: 800 }}>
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
    </div>
  );
}
