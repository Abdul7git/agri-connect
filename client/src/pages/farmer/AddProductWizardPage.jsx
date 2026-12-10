import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Lightbulb,
  MapPin,
  Rocket,
  Save,
  Sprout,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompress';
import VoiceInputButton from '../../components/VoiceInputButton';
import MapLocationPicker from '../../components/MapLocationPicker';

const DRAFT_STORAGE_KEY = 'agriconnect_farmer_wizard_draft_v2';

const EXTRA_CROPS_BY_CATEGORY = {
  SPICES: [
    { en: 'Garlic', te: 'వెల్లుల్లి' },
    { en: 'Fenugreek', te: 'మెంతులు' },
    { en: 'Tamarind', te: 'చింతపండు' },
    { en: 'Black Pepper', te: 'మిరియాలు' },
  ],
  GRAINS: [
    { en: 'Jowar (Sorghum)', te: 'జొన్నలు' },
    { en: 'Foxtail Millet', te: 'కొర్రలు' },
    { en: 'Pearl Millet', te: 'సజ్జలు' },
    { en: 'Finger Millet (Ragi)', te: 'రాగులు' },
  ],
  PULSES: [
    { en: 'Horse Gram', te: 'ఉలవలు' },
    { en: 'Cowpea', te: 'అలసందలు' },
    { en: 'Soybean', te: 'సోయాబీన్' },
  ],
  COMMERCIAL: [
    { en: 'Sesame', te: 'నువ్వులు' },
    { en: 'Sunflower', te: 'పొద్దుతిరుగుడు' },
    { en: 'Castor', te: 'ఆముదం' },
    { en: 'Tobacco', te: 'పొగాకు' },
  ],
  VEGETABLES: [
    { en: 'Cabbage', te: 'క్యాబేజీ' },
    { en: 'Cauliflower', te: 'కాలీఫ్లవర్' },
    { en: 'Bitter Gourd', te: 'కాకరకాయ' },
    { en: 'Cucumber', te: 'దోసకాయ' },
    { en: 'Beans (Chikkudu)', te: 'చిక్కుడు' },
    { en: 'Carrot', te: 'క్యారెట్' },
    { en: 'Spinach / Leafy Greens', te: 'ఆకుకూరలు / పాలకూర' },
    { en: 'Ivy Gourd (Dondakaya)', te: 'దొండకాయ' },
    { en: 'Pumpkin', te: 'గుమ్మడికాయ' },
    { en: 'Radish', te: 'ముల్లంగి' },
  ],
  FRUITS: [
    { en: 'Pomegranate', te: 'దానిమ్మ' },
    { en: 'Sapota', te: 'సపోటా' },
    { en: 'Lemon', te: 'నిమ్మకాయ' },
    { en: 'Mosambi (Sweet Lime)', te: 'బత్తాయి' },
    { en: 'Custard Apple', te: 'సీతాఫలం' },
    { en: 'Cashew', te: 'జీడిమామిడి' },
  ],
};

const STANDARD_VARIETIES = [
  { value: 'నాటు రకం (Desi)', en: 'Desi / Local Variety', te: 'నాటు రకం (Desi)' },
  { value: 'హైబ్రిడ్ (Hybrid)', en: 'Hybrid Variety', te: 'హైబ్రిడ్ (Hybrid)' },
  { value: 'సేంద్రియ (Organic)', en: 'Organic / Natural', te: 'సేంద్రియ (Organic)' },
  { value: 'ఎగుమతి రకం (Export Grade)', en: 'Export Quality', te: 'ఎగుమతి రకం (Export)' },
];

export default function AddProductWizardPage() {
  const { lang, pick, t } = useLanguage();
  const { farmerProfile } = useAuth();
  const { categories, products, varieties, units, grades, districts, mandals, villages, reloadMaster } = useMasterData();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedCategoryCode = searchParams.get('categoryCode');

  const [step, setStep] = useState(1); // 1 = Category, Crop & Price | 2 = Harvest, Photos, Location & Publish
  const [publishNow, setPublishNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImgs, setUploadingImgs] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      categoryId: '',
      productId: '',
      isOtherCrop: false,
      otherCropSelection: '',
      customProductName: '',
      varietyId: '',
      isOtherVariety: false,
      customVarietyText: '',
      totalQuantity: '',
      unitId: '',
      expectedPrice: '',
      priceUnitId: '',
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: new Date().toISOString().slice(0, 10),
      gradeId: '',
      deliveryOption: 'FARM_PICKUP',
      descriptionText: '',
      voiceNoteTranscript: '',
      imageUrls: [],
      districtId: '',
      mandalId: '',
      villageId: '',
      latitude: 16.3067,
      longitude: 80.4365,
    };
  });

  useEffect(() => {
    if (requestedCategoryCode === 'LIVESTOCK') {
      navigate('/farmer/livestock-multi', { replace: true });
      return;
    }

    const quintalUnitId = String(units.find((u) => u.unit_code === 'QUINTAL')?.unit_id || units[0]?.unit_id || '');
    const nonLivestockCats = categories.filter((c) => c.category_code !== 'LIVESTOCK');
    const preselectedCat = requestedCategoryCode
      ? categories.find((c) => c.category_code === requestedCategoryCode)
      : null;

    const defDistrict = farmerProfile?.district_id || districts[0]?.district_id || '';
    const distMandals = mandals.filter((m) => String(m.district_id) === String(defDistrict));
    const defMandal = farmerProfile?.mandal_id || distMandals[0]?.mandal_id || '';
    const mandalVillages = villages.filter((v) => String(v.mandal_id) === String(defMandal));
    const defVillage = farmerProfile?.village_id || mandalVillages[0]?.village_id || '';

    setForm((prev) => ({
      ...prev,
      categoryId: preselectedCat
        ? String(preselectedCat.category_id)
        : prev.categoryId || (nonLivestockCats[0] ? String(nonLivestockCats[0].category_id) : ''),
      districtId: prev.districtId || String(defDistrict),
      mandalId: prev.mandalId || String(defMandal),
      villageId: prev.villageId || String(defVillage),
      latitude: prev.latitude || farmerProfile?.latitude || 16.3067,
      longitude: prev.longitude || farmerProfile?.longitude || 80.4365,
      unitId: prev.unitId || quintalUnitId,
      priceUnitId: prev.priceUnitId || quintalUnitId,
      gradeId: prev.gradeId || String(grades[0]?.grade_id || ''),
    }));
  }, [farmerProfile, districts, mandals, villages, units, grades, categories, requestedCategoryCode, navigate]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // ignore quota errors
    }
  }, [form]);

  const selectedCategory = categories.find((c) => String(c.category_id) === String(form.categoryId));
  useEffect(() => {
    if (selectedCategory?.category_code === 'LIVESTOCK') {
      setForm((prev) => ({ ...prev, categoryId: '' }));
      navigate('/farmer/livestock-multi', { replace: true });
    }
  }, [selectedCategory, navigate]);

  const categoryProducts = products.filter((p) => String(p.category_id) === String(form.categoryId));
  const productVarieties = varieties.filter((v) => String(v.product_id) === String(form.productId));
  const selectedProduct = products.find((p) => String(p.product_id) === String(form.productId));
  const selectedVariety = varieties.find((v) => String(v.variety_id) === String(form.varietyId));
  const selectedUnit = units.find((u) => String(u.unit_id) === String(form.unitId));
  const selectedPriceUnit = units.find((u) => String(u.unit_id) === String(form.priceUnitId));
  const selectedGrade = grades.find((g) => String(g.grade_id) === String(form.gradeId));

  const cropUnits = units.filter((u) => !['HEAD', 'BIRD'].includes(u.unit_code));
  const unitOptions = cropUnits.length > 0 ? cropUnits : units;

  const handleVoiceCropSearch = (transcript) => {
    const lower = transcript.toLowerCase();
    const matched = products.find(
      (p) =>
        lower.includes(p.product_name_en.toLowerCase()) ||
        lower.includes(p.product_name_te) ||
        (p.voice_keywords_te || '').split(',').some((kw) => kw.trim() && lower.includes(kw.trim().toLowerCase()))
    );
    if (matched) {
      const cat = categories.find((c) => String(c.category_id) === String(matched.category_id));
      if (cat?.category_code === 'LIVESTOCK') {
        navigate('/farmer/livestock-multi');
        return;
      }
      setForm((prev) => ({
        ...prev,
        categoryId: String(matched.category_id),
        productId: String(matched.product_id),
        isOtherCrop: false,
        varietyId: '',
        voiceNoteTranscript: transcript,
        unitId: matched.default_unit_id ? String(matched.default_unit_id) : prev.unitId,
        priceUnitId: matched.default_unit_id ? String(matched.default_unit_id) : prev.priceUnitId,
      }));
      setInfo(
        lang === 'te'
          ? `వాయిస్ గుర్తించబడింది: ${matched.product_name_te}`
          : `Voice matched crop: ${matched.product_name_en}`
      );
    } else {
      setForm((prev) => ({ ...prev, voiceNoteTranscript: transcript, descriptionText: transcript }));
      setInfo(
        lang === 'te' ? `మీరు చెప్పింది నమోదైంది: "${transcript}"` : `Captured voice note: "${transcript}"`
      );
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    if (files.length === 0) return;
    setUploadingImgs(true);
    setError('');
    try {
      const fd = new FormData();
      for (const f of files) {
        const compressed = await compressImageFile(f);
        fd.append('images', compressed);
      }
      const data = await apiRequest('/listings/upload-images', { method: 'POST', body: fd, isFormData: true });
      const urls = (data.files || []).map((f) => f.url);
      setForm((prev) => ({ ...prev, imageUrls: [...prev.imageUrls, ...urls].slice(0, 5) }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingImgs(false);
    }
  };

  const hasCropSelected = Boolean(form.productId || (form.isOtherCrop && form.customProductName?.trim().length >= 2));

  const validateStep1 = (isDraft = false) => {
    if (!form.categoryId) {
      return lang === 'te' ? 'దయచేసి పంట వర్గం (Category) ఎంచుకోండి.' : 'Please select a Category.';
    }
    if (!hasCropSelected) {
      return lang === 'te' ? 'దయచేసి పంటను ఎంచుకోండి లేదా పేరు నమోదు చేయండి.' : 'Please select a Crop or enter custom crop name.';
    }
    if (!isDraft && (!form.totalQuantity || Number(form.totalQuantity) <= 0)) {
      return lang === 'te' ? 'దయచేసి పంట పరిమాణం నమోదు చేయండి.' : 'Please enter Quantity.';
    }
    if (!isDraft && (!form.expectedPrice || Number(form.expectedPrice) <= 0)) {
      return lang === 'te' ? 'దయచేసి ధర (₹) నమోదు చేయండి.' : 'Please enter Asking Price (₹).';
    }
    return null;
  };

  const handleNextToStep2 = () => {
    setError('');
    const errMsg = validateStep1(false);
    if (errMsg) {
      setError(errMsg);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setStep(2);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (overrideStatus) => {
    setError('');
    const listingStatus = overrideStatus || (publishNow ? 'ACTIVE' : 'DRAFT');
    const isDraft = listingStatus === 'DRAFT';

    const errMsg = validateStep1(isDraft);
    if (errMsg) {
      setError(errMsg);
      setStep(1);
      return;
    }
    if (!isDraft && (!form.districtId || !form.mandalId || !form.villageId)) {
      setError(lang === 'te' ? 'దయచేసి జిల్లా, మండలం మరియు గ్రామం ఎంచుకోండి.' : 'Please select District, Mandal, and Village.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        categoryId: Number(form.categoryId),
        productId: form.productId ? Number(form.productId) : null,
        customProductName: form.isOtherCrop ? form.customProductName.trim() : null,
        varietyId: form.varietyId ? Number(form.varietyId) : null,
        customVarietyText: form.customVarietyText || null,
        totalQuantity: Number(form.totalQuantity || 1),
        availableQuantity: Number(form.totalQuantity || 1),
        unitId: Number(form.unitId),
        expectedPrice: Number(form.expectedPrice || 1),
        priceUnitId: Number(form.priceUnitId || form.unitId),
        harvestStatus: form.harvestStatus,
        expectedHarvestDate: form.expectedHarvestDate,
        gradeId: Number(form.gradeId || grades[0]?.grade_id || 1),
        deliveryOption: form.deliveryOption,
        descriptionText: form.descriptionText.trim() || null,
        voiceNoteTranscript: form.voiceNoteTranscript || null,
        districtId: Number(form.districtId),
        mandalId: Number(form.mandalId),
        villageId: Number(form.villageId),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        imageUrls: form.imageUrls,
        listingStatus,
      };
      const res = await apiRequest('/listings', { method: 'POST', body: payload });
      if (form.isOtherCrop) {
        await reloadMaster();
      }
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      navigate('/farmer/products', {
        state: {
          banner:
            (lang === 'te' ? res.te : res.en) +
            (res.matchedBuyersCount > 0
              ? lang === 'te'
                ? ` (${res.matchedBuyersCount} కొనుగోలుదారులకు సమాచారం పంపబడింది!)`
                : ` (${res.matchedBuyersCount} matching buyers notified!)`
              : ''),
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMandals = mandals.filter((m) => String(m.district_id) === String(form.districtId));
  const filteredVillages = villages.filter((v) => String(v.mandal_id) === String(form.mandalId));

  const marketMin = selectedProduct?.market_price_min || 2000;
  const marketMax = selectedProduct?.market_price_max || 3500;
  const marketAvg = selectedProduct?.market_price_avg || Math.round((marketMin + marketMax) / 2);
  const marketUnitCode = selectedProduct?.market_price_unit_code || 'QUINTAL';
  const marketUnitObj = units.find((u) => u.unit_code === marketUnitCode) || units[0];
  const mandiLabel = selectedProduct
    ? pick(selectedProduct.mandi_name_en, selectedProduct.mandi_name_te)
    : lang === 'te'
    ? 'ప్రాంతీయ మార్కెట్'
    : 'Regional Mandi';

  const stepsMeta = [
    { num: 1, label: lang === 'te' ? 'పంట & ధర వివరాలు' : 'Crop & Price Details' },
    { num: 2, label: lang === 'te' ? 'కోత, ఫోటోలు & ప్రచురణ' : 'Harvest, Photos & Publish' },
  ];

  const radioPillStyle = (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    padding: '9px 14px',
    borderRadius: 10,
    border: active ? '2px solid #15803d' : '1.5px solid #dbe2dd',
    background: active ? '#ecfdf5' : '#ffffff',
    color: active ? '#14532d' : '#1f2937',
    fontWeight: active ? 700 : 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  });

  return (
    <div className="container" style={{ padding: '18px 16px 56px' }}>
      {/* Header matching Livestock 2-step layout */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: '#dcfce7',
              border: '1px solid #86efac',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#15803d',
              flexShrink: 0,
            }}
          >
            <Sprout size={28} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#111827' }}>
              {lang === 'te' ? 'అమ్మకానికి మీ పంటను నమోదు చేయండి' : 'List Your Produce for Sale'}
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '0.92rem', color: '#4b5563' }}>
              {lang === 'te'
                ? 'వర్గం & పంట వివరాలు ఎంచుకుని 2 సులభ దశల్లో ప్రచురించండి.'
                : 'Select category, enter crop & price details, and publish in 2 quick steps.'}
            </p>
          </div>
        </div>

        <VoiceInputButton onTranscript={handleVoiceCropSearch} />
      </div>

      {/* Horizontal 2-Step Stepper */}
      <div
        className="card"
        style={{
          padding: '14px 24px',
          marginBottom: 16,
          background: '#f8faf8',
          borderRadius: 16,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 16,
            maxWidth: 720,
            margin: '0 auto',
            alignItems: 'center',
          }}
        >
          {stepsMeta.map((s, idx) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num <= step) setStep(s.num);
                }}
                style={{
                  position: 'relative',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: s.num <= step ? 'pointer' : 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {idx === 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 17,
                      left: '58%',
                      width: '92%',
                      height: 2,
                      background: isDone ? '#15803d' : '#cbd5e1',
                      zIndex: 0,
                    }}
                  />
                )}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    background: isActive || isDone ? '#15803d' : '#e2e8f0',
                    color: isActive || isDone ? '#ffffff' : '#475569',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: isActive ? '0 0 0 4px rgba(21, 128, 61, 0.16)' : 'none',
                  }}
                >
                  {isDone ? <Check size={17} /> : s.num}
                </div>
                <div
                  style={{
                    fontSize: '0.88rem',
                    fontWeight: isActive ? 800 : 600,
                    color: isActive ? '#15803d' : '#475569',
                    textAlign: 'center',
                  }}
                >
                  {s.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {info && <div className="alert alert-info">{info}</div>}

      {/* STEP 1: Category, Crop, Variety, Quantity & Price */}
      {step === 1 && (
        <div className="card" style={{ padding: 24, borderRadius: 16 }}>
          <div
            style={{
              borderLeft: '4px solid #15803d',
              paddingLeft: 10,
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#111827',
              marginBottom: 16,
            }}
          >
            {lang === 'te' ? 'పంట వర్గం, పరిమాణం & ధర వివరాలు' : 'Crop, Quantity & Price Details'}
          </div>

          {/* Category Cards Grid (bigger, easier-to-tap cards; Livestock opens 2-step Livestock flow) */}
          <div style={{ marginBottom: 20 }}>
            <label className="input-label" style={{ display: 'block', marginBottom: 10 }}>
              {lang === 'te' ? '1. పంట వర్గం ఎంచుకోండి' : '1. Select Category'} <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 12 }}>
              {categories.map((cat) => {
                const selected = String(form.categoryId) === String(cat.category_id);
                return (
                  <button
                    key={cat.category_id}
                    type="button"
                    onClick={() => {
                      if (cat.category_code === 'LIVESTOCK') {
                        navigate('/farmer/livestock-multi');
                        return;
                      }
                      const quintalId = String(units.find((u) => u.unit_code === 'QUINTAL')?.unit_id || form.unitId);
                      setError('');
                      setForm({
                        ...form,
                        categoryId: String(cat.category_id),
                        productId: '',
                        isOtherCrop: false,
                        otherCropSelection: '',
                        customProductName: '',
                        varietyId: '',
                        isOtherVariety: false,
                        customVarietyText: '',
                        unitId: quintalId,
                        priceUnitId: quintalId,
                      });
                    }}
                    className="card card-interactive"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '14px 14px',
                      minHeight: 86,
                      borderRadius: 14,
                      textAlign: 'left',
                      border: selected ? '2.5px solid #15803d' : '1.5px solid #dbe2dd',
                      background: selected ? '#ecfdf5' : '#ffffff',
                      color: selected ? '#14532d' : '#1f2937',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={cat.image_url}
                      alt={cat.category_name_en}
                      style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: '1rem', lineHeight: 1.2 }}>
                        {pick(cat.category_name_en, cat.category_name_te)}
                        {cat.category_code === 'LIVESTOCK' ? ' →' : ''}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#4b5563', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {pick(cat.description_en, cat.description_te)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 1: Crop * | Variety */}
          <div className="grid-2" style={{ gap: 18, marginBottom: 16 }}>
            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {lang === 'te' ? 'పంట / ఉత్పత్తి' : 'Crop / Produce'} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                className="input-control"
                value={form.isOtherCrop ? '__OTHER__' : form.productId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__OTHER__') {
                    setForm({
                      ...form,
                      productId: '',
                      isOtherCrop: true,
                      otherCropSelection: '',
                      customProductName: '',
                      varietyId: '',
                      isOtherVariety: false,
                      customVarietyText: '',
                    });
                    return;
                  }
                  const matchedProd = categoryProducts.find((p) => String(p.product_id) === String(val));
                  setForm({
                    ...form,
                    productId: val,
                    isOtherCrop: false,
                    otherCropSelection: '',
                    customProductName: '',
                    varietyId: '',
                    isOtherVariety: false,
                    customVarietyText: '',
                    unitId: matchedProd?.default_unit_id ? String(matchedProd.default_unit_id) : form.unitId,
                    priceUnitId: matchedProd?.default_unit_id ? String(matchedProd.default_unit_id) : form.priceUnitId,
                  });
                }}
              >
                <option value="">{lang === 'te' ? '-- పంటను ఎంచుకోండి --' : '-- Select Crop / Produce --'}</option>
                {categoryProducts.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {pick(p.product_name_en, p.product_name_te)}
                  </option>
                ))}
                <option value="__OTHER__">➕ {lang === 'te' ? 'ఇతర పంట జతచేయండి' : 'Add Other Crop'}</option>
              </select>

              {form.isOtherCrop && (
                <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                  <select
                    className="input-control"
                    value={form.otherCropSelection || (form.customProductName ? 'CUSTOM' : '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'CUSTOM') {
                        setForm({ ...form, otherCropSelection: 'CUSTOM', customProductName: '' });
                      } else {
                        setForm({ ...form, otherCropSelection: val, customProductName: val });
                      }
                    }}
                  >
                    <option value="">{lang === 'te' ? '-- కొత్త పంట ఎంచుకోండి --' : '-- Choose Extra Crop --'}</option>
                    {(EXTRA_CROPS_BY_CATEGORY[selectedCategory?.category_code] || EXTRA_CROPS_BY_CATEGORY.VEGETABLES).map((c) => {
                      const label = `${c.te} (${c.en})`;
                      return (
                        <option key={c.en} value={label}>
                          {pick(c.en, c.te)}
                        </option>
                      );
                    })}
                    <option value="CUSTOM">{lang === 'te' ? '➕ పేరు టైప్ చేయండి' : '➕ Type Custom Crop Name'}</option>
                  </select>
                  {form.otherCropSelection === 'CUSTOM' && (
                    <input
                      type="text"
                      className="input-control"
                      placeholder={lang === 'te' ? 'పంట పేరు రాయండి...' : 'Type crop name...'}
                      value={form.customProductName || ''}
                      onChange={(e) => setForm({ ...form, customProductName: e.target.value })}
                    />
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {lang === 'te' ? 'రకం (Variety)' : 'Variety'}
              </label>
              <select
                className="input-control"
                value={
                  form.isOtherVariety
                    ? 'OTHER'
                    : form.varietyId
                    ? form.varietyId
                    : form.customVarietyText
                    ? `STD:${form.customVarietyText}`
                    : ''
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'OTHER') {
                    setForm({ ...form, varietyId: '', isOtherVariety: true, customVarietyText: '' });
                  } else if (val.startsWith('STD:')) {
                    setForm({ ...form, varietyId: '', isOtherVariety: false, customVarietyText: val.replace('STD:', '') });
                  } else {
                    setForm({ ...form, varietyId: val, isOtherVariety: false, customVarietyText: '' });
                  }
                }}
              >
                <option value="">{lang === 'te' ? '-- రకం ఎంచుకోండి --' : '-- Select Variety --'}</option>
                {productVarieties.map((vr) => (
                  <option key={vr.variety_id} value={vr.variety_id}>
                    {pick(vr.variety_name_en, vr.variety_name_te)}
                  </option>
                ))}
                {STANDARD_VARIETIES.map((sv) => (
                  <option key={sv.value} value={`STD:${sv.value}`}>
                    {pick(sv.en, sv.te)}
                  </option>
                ))}
                <option value="OTHER">{lang === 'te' ? '➕ ఇతర రకం (టైప్ చేయండి)' : '➕ Other Variety (Type Custom)'}</option>
              </select>

              {form.isOtherVariety && (
                <input
                  type="text"
                  className="input-control"
                  style={{ marginTop: 8 }}
                  placeholder={lang === 'te' ? 'రకం పేరు రాయండి...' : 'Enter custom variety'}
                  value={form.customVarietyText || ''}
                  onChange={(e) => setForm({ ...form, customVarietyText: e.target.value, varietyId: '' })}
                />
              )}
            </div>
          </div>

          {/* Market Price Reference Strip */}
          {selectedProduct && (
            <div
              className="card"
              style={{
                background: 'linear-gradient(135deg, #e8f5e9 0%, #faf6ee 100%)',
                borderColor: 'var(--green-border)',
                marginBottom: 16,
                padding: '10px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  📊 {lang === 'te' ? `నేటి మార్కెట్ ధర (${mandiLabel})` : `Today's Market Price (${mandiLabel})`}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green-primary)' }}>
                  ₹{Number(marketMin).toLocaleString('en-IN')} – ₹{Number(marketMax).toLocaleString('en-IN')}{' '}
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    / {pick(marketUnitObj?.unit_name_en, marketUnitObj?.unit_name_te)} • Avg ₹{Number(marketAvg).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.86rem' }}
                onClick={() =>
                  setForm({
                    ...form,
                    expectedPrice: String(marketAvg),
                    priceUnitId: marketUnitObj ? String(marketUnitObj.unit_id) : form.priceUnitId,
                  })
                }
              >
                {lang === 'te'
                  ? `సగటు ధర వేయండి (₹${Number(marketAvg).toLocaleString('en-IN')})`
                  : `Use Market Avg (₹${Number(marketAvg).toLocaleString('en-IN')})`}
              </button>
            </div>
          )}

          {/* Row 2: Quantity * & Unit | Price * & Price Unit | Quality Grade */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: 16, marginBottom: 16 }}>
            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {lang === 'te' ? 'పరిమాణం (Quantity)' : 'Quantity'} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 8 }}>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  className="input-control"
                  placeholder="50"
                  value={form.totalQuantity}
                  onChange={(e) => setForm({ ...form, totalQuantity: e.target.value })}
                />
                <select
                  className="input-control"
                  value={form.unitId}
                  onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                >
                  {unitOptions.map((u) => (
                    <option key={u.unit_id} value={u.unit_id}>
                      {pick(u.unit_name_en, u.unit_name_te)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {lang === 'te' ? 'ధర (₹)' : 'Asking Price'} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontWeight: 800,
                      color: '#475569',
                    }}
                  >
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    className="input-control"
                    style={{ paddingLeft: 28, fontWeight: 700 }}
                    placeholder={String(marketAvg)}
                    value={form.expectedPrice}
                    onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })}
                  />
                </div>
                <select
                  className="input-control"
                  value={form.priceUnitId}
                  onChange={(e) => setForm({ ...form, priceUnitId: e.target.value })}
                >
                  {unitOptions.map((u) => (
                    <option key={u.unit_id} value={u.unit_id}>
                      / {pick(u.unit_name_en, u.unit_name_te)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {lang === 'te' ? 'నాణ్యత గ్రేడ్' : 'Quality Grade'} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                className="input-control"
                value={form.gradeId}
                onChange={(e) => setForm({ ...form, gradeId: e.target.value })}
              >
                {grades.map((g) => (
                  <option key={g.grade_id} value={g.grade_id}>
                    {pick(g.grade_name_en, g.grade_name_te)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Description (Optional) */}
          <div>
            <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
              {lang === 'te' ? 'అదనపు వివరాలు (ఐచ్ఛికం)' : 'Description (Optional)'}
            </label>
            <div style={{ position: 'relative' }}>
              <textarea
                rows={2}
                maxLength={500}
                className="input-control"
                style={{ minHeight: 74, paddingBottom: 22, resize: 'vertical' }}
                placeholder={lang === 'te' ? 'ఉదా: తక్కువ తేమ, శుభ్రమైన బస్తాలు...' : 'e.g. Sun-dried, low moisture, packed in clean bags.'}
                value={form.descriptionText}
                onChange={(e) => setForm({ ...form, descriptionText: e.target.value })}
              />
              <span style={{ position: 'absolute', right: 12, bottom: 8, fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                {form.descriptionText.length} / 500
              </span>
            </div>
          </div>

          {error && <div className="alert alert-error" style={{ marginTop: 14, marginBottom: 0 }}>{error}</div>}

          {/* Step 1 Footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => navigate('/farmer')} className="btn btn-outline" style={{ minHeight: 44 }}>
                <ArrowLeft size={17} />
                <span>{t('common.back')}</span>
              </button>
              <button
                type="button"
                disabled={submitting || !hasCropSelected}
                onClick={() => handleSubmit('DRAFT')}
                className="btn"
                style={{ minHeight: 44, background: '#e5e7eb', color: '#1f2937', borderColor: '#d1d5db' }}
              >
                <Save size={17} />
                <span>{t('common.saveDraft')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleNextToStep2}
              className="btn btn-primary"
              style={{ minHeight: 46, padding: '10px 24px', background: '#15803d' }}
            >
              <span>{lang === 'te' ? 'తదుపరి: కోత, ఫోటోలు & ప్రచురణ' : 'Next: Harvest, Photos & Publish'}</span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Harvest Status, Photos & Location & Publish */}
      {step === 2 && (
        <div>
          <div className="grid-2" style={{ gap: 16, alignItems: 'stretch' }}>
            {/* LEFT PANEL: Harvest Status & Crop Photos */}
            <div className="card" style={{ padding: 18, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: '#ecfdf5',
                      color: '#15803d',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Camera size={20} />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#111827' }}>
                      {lang === 'te' ? 'కోత వివరాలు & ఫోటోలు' : 'Harvest Status & Photos'}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                      {lang === 'te'
                        ? 'కోత స్థితి, తేదీ మరియు పంట ఫోటోలను అప్‌లోడ్ చేయండి'
                        : 'Set harvest timing and upload clear photos of your produce'}
                    </div>
                  </div>
                </div>

                {/* Harvest Status Pills */}
                <div style={{ marginBottom: 12 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.88rem' }}>
                    {lang === 'te' ? 'కోత స్థితి' : 'Harvest Status'} <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[
                      { id: 'READY_FOR_HARVEST', en: 'Ready Now', te: 'సిద్ధంగా ఉంది' },
                      { id: 'ALREADY_HARVESTED', en: 'Harvested (In Stock)', te: 'కోత పూర్తయింది' },
                      { id: 'UPCOMING', en: 'Upcoming Harvest', te: 'రాబోయే కోత' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setForm({ ...form, harvestStatus: opt.id })}
                        style={radioPillStyle(form.harvestStatus === opt.id)}
                      >
                        {form.harvestStatus === opt.id && <CheckCircle2 size={15} color="#15803d" />}
                        <span>{pick(opt.en, opt.te)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Expected Harvest Date */}
                <div style={{ marginBottom: 14 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.88rem' }}>
                    <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {lang === 'te' ? 'కోత తేదీ' : 'Expected Harvest Date'}
                  </label>
                  <input
                    type="date"
                    className="input-control"
                    style={{ minHeight: 42, fontWeight: 700 }}
                    value={form.expectedHarvestDate}
                    onChange={(e) => setForm({ ...form, expectedHarvestDate: e.target.value })}
                  />
                </div>

                {/* Crop Photo Thumbnail Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                  {form.imageUrls.map((url, idx) => (
                    <div
                      key={url}
                      style={{
                        position: 'relative',
                        height: 92,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #cbd5e1',
                        background: '#f1f5f9',
                      }}
                    >
                      <img src={url} alt="Crop" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, imageUrls: form.imageUrls.filter((_, i) => i !== idx) })}
                        aria-label="Remove photo"
                        style={{
                          position: 'absolute',
                          top: 4,
                          right: 4,
                          width: 22,
                          height: 22,
                          borderRadius: 999,
                          border: 'none',
                          background: 'rgba(255,255,255,0.94)',
                          color: '#111827',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}

                  <label
                    style={{
                      height: 92,
                      borderRadius: 12,
                      border: '2px dashed #94a3b8',
                      background: '#f8fafc',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      padding: 8,
                      cursor: 'pointer',
                      gap: 4,
                    }}
                  >
                    <Camera size={22} color="#16a34a" />
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1e293b', lineHeight: 1.2 }}>
                      {uploadingImgs
                        ? lang === 'te' ? 'అప్‌లోడ్ అవుతోంది...' : 'Uploading...'
                        : lang === 'te' ? 'ఫోటోలు జోడించండి (5 వరకు)' : 'Add Crop Photos (up to 5)'}
                    </span>
                    <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>

              <div
                style={{
                  marginTop: 14,
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                  border: '1px solid #bbf7d0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '0.88rem', color: '#14532d', marginBottom: 4 }}>
                  <Lightbulb size={15} color="#eab308" fill="#fde047" />
                  <span>{lang === 'te' ? 'ఫోటో సూచనలు' : 'Photo Tips'}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#1f2937', fontWeight: 600 }}>
                  ✅ {lang === 'te' ? 'పంట నాణ్యత & బస్తాలు స్పష్టంగా కనిపించేలా వెలుతురులో ఫోటో తీయండి.' : 'Take clear daylight photos showing crop quality and grading.'}
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Location, Delivery & Publish */}
            <div className="card" style={{ padding: 18, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: '#ecfdf5',
                      color: '#15803d',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#111827' }}>
                      {lang === 'te' ? 'లొకేషన్ & ప్రచురణ' : 'Location & Publish'}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                      {lang === 'te' ? 'పొలం చిరునామా, డెలివరీ మరియు సమీక్ష' : 'Confirm location, delivery option & publish'}
                    </div>
                  </div>
                </div>

                {/* District | Mandal | Village */}
                <div className="grid-3" style={{ gap: 10, marginBottom: 12 }}>
                  <div>
                    <label className="input-label" style={{ fontSize: '0.84rem' }}>{t('auth.district')}</label>
                    <select
                      className="input-control"
                      style={{ minHeight: 40, fontSize: '0.9rem' }}
                      value={form.districtId}
                      onChange={(e) => setForm({ ...form, districtId: e.target.value, mandalId: '', villageId: '' })}
                    >
                      {districts.map((d) => (
                        <option key={d.district_id} value={d.district_id}>
                          {pick(d.district_name_en, d.district_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="input-label" style={{ fontSize: '0.84rem' }}>{t('auth.mandal')}</label>
                    <select
                      className="input-control"
                      style={{ minHeight: 40, fontSize: '0.9rem' }}
                      value={form.mandalId}
                      onChange={(e) => setForm({ ...form, mandalId: e.target.value, villageId: '' })}
                    >
                      <option value="">--</option>
                      {filteredMandals.map((m) => (
                        <option key={m.mandal_id} value={m.mandal_id}>
                          {pick(m.mandal_name_en, m.mandal_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="input-label" style={{ fontSize: '0.84rem' }}>{t('auth.village')}</label>
                    <select
                      className="input-control"
                      style={{ minHeight: 40, fontSize: '0.9rem' }}
                      value={form.villageId}
                      onChange={(e) => {
                        const v = filteredVillages.find((item) => String(item.village_id) === e.target.value);
                        setForm({
                          ...form,
                          villageId: e.target.value,
                          latitude: v?.latitude || form.latitude,
                          longitude: v?.longitude || form.longitude,
                        });
                      }}
                    >
                      <option value="">--</option>
                      {filteredVillages.map((v) => (
                        <option key={v.village_id} value={v.village_id}>
                          {pick(v.village_name_en, v.village_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Delivery Option */}
                <div style={{ marginBottom: 12 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.86rem' }}>
                    {lang === 'te' ? 'డెలివరీ సదుపాయం' : 'Delivery Option'}
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {[
                      { id: 'FARM_PICKUP', en: 'Farm Pickup', te: 'పొలం వద్ద నుండే' },
                      { id: 'LOCAL_DELIVERY', en: 'Local Delivery', te: 'స్థానిక డెలివరీ' },
                      { id: 'BOTH', en: 'Both', te: 'రెండూ' },
                    ].map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setForm({ ...form, deliveryOption: d.id })}
                        style={radioPillStyle(form.deliveryOption === d.id)}
                      >
                        {pick(d.en, d.te)}
                      </button>
                    ))}
                  </div>
                </div>

                <MapLocationPicker
                  lat={form.latitude}
                  lng={form.longitude}
                  onChange={({ lat, lng }) => setForm({ ...form, latitude: lat, longitude: lng })}
                />
              </div>

              {/* Compact Summary & Publish Switch */}
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
                <div
                  style={{
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: 10,
                    padding: '8px 12px',
                    marginBottom: 10,
                    fontSize: '0.84rem',
                    color: '#14532d',
                  }}
                >
                  <strong>
                    {form.isOtherCrop ? form.customProductName : pick(selectedProduct?.product_name_en, selectedProduct?.product_name_te)}
                  </strong>
                  {selectedVariety || form.customVarietyText
                    ? ` (${selectedVariety ? pick(selectedVariety.variety_name_en, selectedVariety.variety_name_te) : form.customVarietyText})`
                    : ''}
                  {' • '}
                  {form.totalQuantity} {pick(selectedUnit?.unit_name_en, selectedUnit?.unit_name_te)}
                  {' • '}
                  <strong>
                    ₹{Number(form.expectedPrice || 0).toLocaleString('en-IN')} / {pick(selectedPriceUnit?.unit_name_en, selectedPriceUnit?.unit_name_te)}
                  </strong>
                  {selectedGrade ? ` • ${pick(selectedGrade.grade_name_en, selectedGrade.grade_name_te)}` : ''}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={publishNow}
                    onClick={() => setPublishNow((v) => !v)}
                    style={{
                      width: 46,
                      height: 25,
                      borderRadius: 999,
                      border: 'none',
                      background: publishNow ? '#15803d' : '#cbd5e1',
                      padding: 2,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: publishNow ? 'flex-end' : 'flex-start',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ width: 21, height: 21, borderRadius: 999, background: '#ffffff', boxShadow: '0 1px 4px rgba(0,0,0,0.25)' }} />
                  </button>
                  <div style={{ fontSize: '0.84rem', color: '#374151' }}>
                    <strong style={{ color: '#111827' }}>{lang === 'te' ? 'వెంటనే ప్రచురించండి' : 'Publish now'}</strong>{' '}
                    ({lang === 'te' ? 'మీ జాబితా కొనుగోలుదారులకు వెంటనే కనిపిస్తుంది' : 'Your listing will be visible to buyers immediately'})
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2 Footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => setStep(1)} className="btn btn-outline" style={{ minHeight: 44 }}>
                <ArrowLeft size={17} />
                <span>{t('common.back')}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit('DRAFT')}
                className="btn"
                style={{ minHeight: 44, background: '#e5e7eb', color: '#1f2937', borderColor: '#d1d5db' }}
              >
                <Save size={17} />
                <span>{t('common.saveDraft')}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit()}
              className="btn btn-primary"
              style={{ minHeight: 46, padding: '10px 26px', background: '#15803d' }}
            >
              <Rocket size={18} />
              <span>
                {submitting
                  ? t('common.loading')
                  : publishNow
                  ? lang === 'te' ? 'పంట జాబితాను ప్రచురించండి' : 'Publish Listing'
                  : t('common.saveDraft')}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
