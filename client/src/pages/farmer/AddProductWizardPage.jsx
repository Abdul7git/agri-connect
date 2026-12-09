import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Save, CheckCircle2, Camera, Upload, PlusCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompress';
import VoiceInputButton from '../../components/VoiceInputButton';
import MapLocationPicker from '../../components/MapLocationPicker';

const DRAFT_STORAGE_KEY = 'agriconnect_farmer_wizard_draft_v1';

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
  LIVESTOCK: [
    { en: 'Calf (Heifer / Bull)', te: 'దూడ (ఆవు/గేదె దూడ)' },
    { en: 'Ox / Draught Bull', te: 'ఎద్దు' },
    { en: 'Duck (Country)', te: 'బాతు' },
    { en: 'Dairy Milk (Litres)', te: 'పాలు (లీటర్లు)' },
    { en: 'Green Fodder / Hay', te: 'పశుగ్రాసం / గడ్డి' },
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

  const [step, setStep] = useState(1);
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
      isOtherVariety: false,
      varietyId: '',
      customVarietyText: '',
      cattleStage: 'MILKING',
      milkCapacityLiters: '',
      pregnancyMonths: '',
      calvingNumber: '',
      totalQuantity: '',
      unitId: '',
      expectedPrice: '',
      priceUnitId: '',
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: new Date().toISOString().slice(0, 10),
      gradeId: '',
      deliveryOption: 'FARM_PICKUP',
      imageUrls: [],
      descriptionText: '',
      voiceNoteTranscript: '',
      districtId: '',
      mandalId: '',
      villageId: '',
      latitude: 16.3067,
      longitude: 80.4365,
    };
  });

  // Pre-fill farm location & sensible defaults
  useEffect(() => {
    const headUnitId = String(units.find((u) => u.unit_code === 'HEAD')?.unit_id || units[0]?.unit_id || '');
    const quintalUnitId = String(units.find((u) => u.unit_code === 'QUINTAL')?.unit_id || units[0]?.unit_id || '');
    const preselectedCat = requestedCategoryCode
      ? categories.find((c) => c.category_code === requestedCategoryCode)
      : null;

    setForm((prev) => ({
      ...prev,
      categoryId: preselectedCat ? String(preselectedCat.category_id) : prev.categoryId,
      productId: preselectedCat && String(prev.categoryId) !== String(preselectedCat.category_id) ? '' : prev.productId,
      districtId: prev.districtId || String(farmerProfile?.district_id || districts[0]?.district_id || ''),
      mandalId: prev.mandalId || String(farmerProfile?.mandal_id || ''),
      villageId: prev.villageId || String(farmerProfile?.village_id || ''),
      latitude: prev.latitude || farmerProfile?.latitude || 16.3067,
      longitude: prev.longitude || farmerProfile?.longitude || 80.4365,
      unitId: preselectedCat?.category_code === 'LIVESTOCK' ? headUnitId : prev.unitId || quintalUnitId,
      priceUnitId: preselectedCat?.category_code === 'LIVESTOCK' ? headUnitId : prev.priceUnitId || quintalUnitId,
      gradeId: prev.gradeId || String(grades[0]?.grade_id || ''),
    }));

    if (preselectedCat) {
      if (preselectedCat.category_code === 'LIVESTOCK') {
        navigate('/farmer/livestock-multi', { replace: true });
        return;
      }
      setStep((s) => (s === 1 ? 2 : s));
    }
  }, [farmerProfile, districts, units, grades, categories, requestedCategoryCode, navigate]);

  // Auto-save draft locally for slow internet resilience
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // ignore quota errors
    }
  }, [form]);

  const stepTitles = [
    t('farmer.wizard.s1'),
    t('farmer.wizard.s2'),
    t('farmer.wizard.s3'),
    t('farmer.wizard.s4'),
    t('farmer.wizard.s5'),
    t('farmer.wizard.s6'),
    t('farmer.wizard.s7'),
    t('farmer.wizard.s8'),
    t('farmer.wizard.s9'),
    t('farmer.wizard.s10'),
  ];

  const categoryProducts = products.filter((p) => String(p.category_id) === String(form.categoryId));
  const productVarieties = varieties.filter((v) => String(v.product_id) === String(form.productId));
  const selectedCategory = categories.find((c) => String(c.category_id) === String(form.categoryId));
  const selectedProduct = products.find((p) => String(p.product_id) === String(form.productId));
  const isDairyCattle = selectedProduct?.product_code === 'DAIRY_COW' || selectedProduct?.product_code === 'BUFFALO';
  const selectedVariety = varieties.find((v) => String(v.variety_id) === String(form.varietyId));
  const selectedUnit = units.find((u) => String(u.unit_id) === String(form.unitId));
  const selectedPriceUnit = units.find((u) => String(u.unit_id) === String(form.priceUnitId));
  const selectedGrade = grades.find((g) => String(g.grade_id) === String(form.gradeId));

  const handleVoiceCropSearch = (transcript) => {
    const lower = transcript.toLowerCase();
    const matched = products.find(
      (p) =>
        lower.includes(p.product_name_en.toLowerCase()) ||
        lower.includes(p.product_name_te) ||
        (p.voice_keywords_te || '').split(',').some((kw) => kw.trim() && lower.includes(kw.trim().toLowerCase()))
    );
    if (matched) {
      setForm((prev) => ({
        ...prev,
        categoryId: String(matched.category_id),
        productId: String(matched.product_id),
        varietyId: '',
        voiceNoteTranscript: transcript,
      }));
      setInfo(
        lang === 'te'
          ? `వాయిస్ గుర్తించబడింది: ${matched.product_name_te}`
          : `Voice matched crop: ${matched.product_name_en}`
      );
      setStep(2);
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

  useEffect(() => {
    if (step >= 2 && selectedCategory?.category_code === 'LIVESTOCK') {
      navigate('/farmer/livestock-multi', { replace: true });
    }
  }, [step, selectedCategory, navigate]);

  const hasCropSelected = Boolean(form.productId || (form.isOtherCrop && form.customProductName?.trim().length >= 2));

  const hasCattleDetails =
    !isDairyCattle ||
    (Boolean(form.varietyId || (form.customVarietyText && form.customVarietyText.trim())) &&
      ((form.milkCapacityLiters !== '' && Number(form.milkCapacityLiters) > 0) ||
        (form.pregnancyMonths !== '' && Number(form.pregnancyMonths) >= 0)) &&
      form.calvingNumber !== '' &&
      Number(form.calvingNumber) >= 0);

  const canGoNext = () => {
    if (step === 1 && !form.categoryId) return false;
    if (step === 2 && (!hasCropSelected || !hasCattleDetails)) return false;
    if (step === 3 && (!form.totalQuantity || Number(form.totalQuantity) <= 0 || !form.unitId)) return false;
    if (step === 4 && (!form.expectedPrice || Number(form.expectedPrice) <= 0 || !form.priceUnitId)) return false;
    if (step === 6 && !form.expectedHarvestDate) return false;
    if (step === 7 && !form.gradeId) return false;
    return true;
  };

  const handleSubmit = async (listingStatus) => {
    setError('');
    if (!form.categoryId || !hasCropSelected || !form.totalQuantity || !form.expectedPrice) {
      setError(
        lang === 'te'
          ? 'దయచేసి పంట, పరిమాణం మరియు ధర వివరాలను నమోదు చేయండి.'
          : 'Please complete crop, quantity, and price before saving.'
      );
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
        milkCapacityLiters: isDairyCattle && form.milkCapacityLiters !== '' ? Number(form.milkCapacityLiters) : null,
        pregnancyMonths: isDairyCattle && form.pregnancyMonths !== '' ? Number(form.pregnancyMonths) : null,
        calvingNumber: isDairyCattle && form.calvingNumber !== '' ? Number(form.calvingNumber) : null,
        totalQuantity: Number(form.totalQuantity),
        availableQuantity: Number(form.totalQuantity),
        unitId: Number(form.unitId),
        expectedPrice: Number(form.expectedPrice),
        priceUnitId: Number(form.priceUnitId),
        harvestStatus: form.harvestStatus,
        expectedHarvestDate: form.expectedHarvestDate,
        gradeId: Number(form.gradeId),
        deliveryOption: form.deliveryOption,
        descriptionText: form.descriptionText || null,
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

  return (
    <div className="container" style={{ maxWidth: 820, padding: '24px 16px 72px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>{t('farmer.wizard.title')}</h1>
        <VoiceInputButton onTranscript={handleVoiceCropSearch} />
      </div>

      {/* Progress Bar */}
      <div className="card" style={{ marginBottom: 18, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontWeight: 800 }}>
          <span style={{ color: 'var(--green-primary)' }}>
            {t('farmer.wizard.step')} {step} {t('farmer.wizard.of')} 10
          </span>
          <span>{stepTitles[step - 1]}</span>
        </div>
        <div className="wizard-progress-bar">
          <div className="wizard-progress-fill" style={{ width: `${step * 10}%` }} />
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 8 }}>{t('common.offlineDraftNotice')}</div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {info && <div className="alert alert-info">{info}</div>}

      <div className="card" style={{ padding: 24, minHeight: 320 }}>
        {/* STEP 1: Category */}
        {step === 1 && (
          <div className="grid-3">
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
                    const defaultCatUnit = String(units.find((u) => u.unit_code === 'QUINTAL')?.unit_id || form.unitId);
                    setForm({
                      ...form,
                      categoryId: String(cat.category_id),
                      productId: '',
                      isOtherCrop: false,
                      otherCropSelection: '',
                      customProductName: '',
                      isOtherVariety: false,
                      varietyId: '',
                      customVarietyText: '',
                      unitId: defaultCatUnit,
                      priceUnitId: defaultCatUnit,
                    });
                    setStep(2);
                  }}
                  className="card card-interactive"
                  style={{
                    textAlign: 'center',
                    padding: 14,
                    border: selected ? '3px solid var(--green-primary)' : '2px solid var(--border-subtle)',
                    background: selected ? 'var(--bg-mint)' : '#fff',
                  }}
                >
                  <img src={cat.image_url} alt={cat.category_name_en} style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 10 }} />
                  <div style={{ fontWeight: 800, fontSize: '1.08rem', marginTop: 10 }}>
                    {pick(cat.category_name_en, cat.category_name_te)}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* STEP 2: Crop & Variety */}
        {step === 2 && (
          <div>
            <div className="input-label" style={{ marginBottom: 10 }}>
              {lang === 'te' ? 'మీ పంటను ఎంచుకోండి:' : 'Tap your crop:'}
            </div>
            <div className="grid-3" style={{ marginBottom: 20 }}>
              {categoryProducts.map((p) => {
                const selected = !form.isOtherCrop && String(form.productId) === String(p.product_id);
                return (
                  <button
                    key={p.product_id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        productId: String(p.product_id),
                        isOtherCrop: false,
                        otherCropSelection: '',
                        customProductName: '',
                        isOtherVariety: false,
                        varietyId: '',
                        customVarietyText: '',
                        unitId: p.default_unit_id ? String(p.default_unit_id) : form.unitId,
                      })
                    }
                    className="card card-interactive"
                    style={{
                      textAlign: 'center',
                      padding: 12,
                      border: selected ? '3px solid var(--green-primary)' : '2px solid var(--border-subtle)',
                      background: selected ? 'var(--bg-mint)' : '#fff',
                    }}
                  >
                    <img src={p.image_url} alt={p.product_name_en} style={{ width: '100%', height: 95, objectFit: 'cover', borderRadius: 10 }} />
                    <div style={{ fontWeight: 800, marginTop: 8 }}>{pick(p.product_name_en, p.product_name_te)}</div>
                  </button>
                );
              })}

              {/* Add Other Crop Card */}
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    productId: '',
                    isOtherCrop: true,
                    otherCropSelection: '',
                    customProductName: '',
                    isOtherVariety: false,
                    varietyId: '',
                    customVarietyText: '',
                  })
                }
                className="card card-interactive"
                style={{
                  textAlign: 'center',
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 145,
                  borderStyle: form.isOtherCrop ? 'solid' : 'dashed',
                  border: form.isOtherCrop ? '3px solid var(--green-primary)' : '2px dashed var(--green-primary)',
                  background: form.isOtherCrop ? 'var(--bg-mint)' : '#f8fcf8',
                }}
              >
                <PlusCircle size={36} color="var(--green-primary)" />
                <div style={{ fontWeight: 800, marginTop: 10, color: 'var(--green-primary)' }}>
                  {lang === 'te' ? 'ఇతర పంట జతచేయండి' : 'Add Other Crop'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                  {lang === 'te' ? 'జాబితాలో లేని పంట' : 'Crop not in list'}
                </div>
              </button>
            </div>

            {/* Case A: Farmer clicked any preset crop card -> Show Variety Dropdown */}
            {form.productId && !form.isOtherCrop && (
              <div className="card" style={{ background: 'var(--bg-mint)', borderColor: 'var(--green-border)' }}>
                <div className="input-group" style={{ marginBottom: form.isOtherVariety || isDairyCattle ? 12 : 0 }}>
                  <label className="input-label">
                    {isDairyCattle
                      ? lang === 'te'
                        ? `${pick(selectedProduct?.product_name_en, selectedProduct?.product_name_te)} — జాతి (Breed) *`
                        : `Select Breed for ${pick(selectedProduct?.product_name_en, selectedProduct?.product_name_te)} *`
                      : lang === 'te'
                      ? `${pick(selectedProduct?.product_name_en, selectedProduct?.product_name_te)} — రకం (Variety) ఎంచుకోండి`
                      : `Select Variety for ${pick(selectedProduct?.product_name_en, selectedProduct?.product_name_te)}`}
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
                    <option value="">
                      {isDairyCattle
                        ? lang === 'te' ? '-- జాతి (Breed) ఎంచుకోండి --' : '-- Select Breed --'
                        : lang === 'te' ? '-- రకం ఎంచుకోండి --' : '-- Select Variety --'}
                    </option>
                    {productVarieties.map((vr) => (
                      <option key={vr.variety_id} value={vr.variety_id}>
                        {pick(vr.variety_name_en, vr.variety_name_te)}
                      </option>
                    ))}
                    {!isDairyCattle && STANDARD_VARIETIES.map((sv) => (
                      <option key={sv.value} value={`STD:${sv.value}`}>
                        {pick(sv.en, sv.te)}
                      </option>
                    ))}
                    <option value="OTHER">
                      {isDairyCattle
                        ? lang === 'te' ? '➕ ఇతర జాతి (టైప్ చేయండి)' : '➕ Other Breed (Type Custom)'
                        : lang === 'te' ? '➕ ఇతర రకం (టైప్ చేయండి)' : '➕ Other Variety (Type Custom)'}
                    </option>
                  </select>
                </div>

                {form.isOtherVariety && (
                  <div className="input-group" style={{ marginBottom: isDairyCattle ? 12 : 0 }}>
                    <label className="input-label">
                      {isDairyCattle
                        ? lang === 'te' ? 'జాతి పేరు రాయండి *' : 'Enter Breed Name *'
                        : lang === 'te' ? 'కొత్త రకం పేరు రాయండి' : 'Enter Custom Variety Name'}
                    </label>
                    <input
                      type="text"
                      className="input-control"
                      placeholder={isDairyCattle ? (lang === 'te' ? 'ఉదా: పుంగనూరు / మెహ్సానా' : 'e.g. Punganur / Mehsana') : (lang === 'te' ? 'ఉదా: తేజ / స్వర్ణ / ప్రత్యేక రకం' : 'e.g. Special local variety')}
                      value={form.customVarietyText || ''}
                      onChange={(e) => setForm({ ...form, customVarietyText: e.target.value, varietyId: '' })}
                    />
                  </div>
                )}

                {isDairyCattle && (
                  <div className="card" style={{ background: '#fffbeb', borderColor: '#f59e0b', marginTop: 8 }}>
                    <div style={{ fontWeight: 800, color: '#92400e', marginBottom: 10 }}>
                      🐄 {lang === 'te' ? 'ఆవు / గేదె పాడి & ఈత వివరాలు (తప్పనిసరి)' : 'Dairy Cattle Details (Required for Cow & Buffalo)'}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                      {[
                        { id: 'MILKING', label: lang === 'te' ? '🥛 పాలు ఇస్తోంది (Milking)' : '🥛 Milking' },
                        { id: 'PREGNANT', label: lang === 'te' ? '🤰 చూడి (Pregnant)' : '🤰 Pregnant' },
                        { id: 'BOTH', label: lang === 'te' ? '🥛🤰 పాలు + చూడి (Both)' : '🥛🤰 Milking & Pregnant' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              cattleStage: opt.id,
                              milkCapacityLiters: opt.id === 'PREGNANT' ? '' : prev.milkCapacityLiters,
                              pregnancyMonths: opt.id === 'MILKING' ? '' : prev.pregnancyMonths,
                            }))
                          }
                          className={`btn ${form.cattleStage === opt.id ? 'btn-primary' : 'btn-outline'}`}
                          style={{ minHeight: 38, fontSize: '0.88rem' }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid-2" style={{ gap: 12 }}>
                      {(form.cattleStage === 'MILKING' || form.cattleStage === 'BOTH') && (
                        <div className="input-group" style={{ marginBottom: 0 }}>
                          <label className="input-label">
                            {lang === 'te' ? 'పాలు ఇచ్చే సామర్థ్యం (లీటర్లు / రోజు) *' : 'Milking Capacity (Litres / Day) *'}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            className="input-control"
                            placeholder={lang === 'te' ? 'ఉదా: 12' : 'e.g. 12'}
                            value={form.milkCapacityLiters}
                            onChange={(e) => setForm({ ...form, milkCapacityLiters: e.target.value })}
                          />
                        </div>
                      )}

                      {(form.cattleStage === 'PREGNANT' || form.cattleStage === 'BOTH') && (
                        <div className="input-group" style={{ marginBottom: 0 }}>
                          <label className="input-label">
                            {lang === 'te' ? 'చూడి నెలలు (Months Pregnant) *' : 'Months of Pregnancy *'}
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="12"
                            step="1"
                            className="input-control"
                            placeholder={lang === 'te' ? 'ఉదా: 5' : 'e.g. 5'}
                            value={form.pregnancyMonths}
                            onChange={(e) => setForm({ ...form, pregnancyMonths: e.target.value })}
                          />
                        </div>
                      )}

                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">
                          {lang === 'te' ? 'ఈత సంఖ్య (Calving Number) *' : 'Calving Number *'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="20"
                          step="1"
                          className="input-control"
                          placeholder={lang === 'te' ? 'ఉదా: 2 (2వ ఈత)' : 'e.g. 2'}
                          value={form.calvingNumber}
                          onChange={(e) => setForm({ ...form, calvingNumber: e.target.value })}
                        />
                      </div>
                    </div>

                    {!hasCattleDetails && (
                      <div style={{ marginTop: 10, fontSize: '0.84rem', fontWeight: 700, color: '#b45309' }}>
                        ⚠️ {lang === 'te'
                          ? 'దయచేసి జాతి (Breed), పాలు లేదా చూడి నెలలు మరియు ఈత సంఖ్య పూర్తి చేయండి.'
                          : 'Please enter Breed, Milking Capacity or Months Pregnant, and Calving Number to continue.'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Case B: Farmer clicked "Add Other Crop" -> Show Crop Name Dropdown + Variety Dropdown */}
            {form.isOtherCrop && (
              <div className="card" style={{ background: 'var(--bg-mint)', borderColor: 'var(--green-border)' }}>
                <div className="grid-2">
                  {/* Dropdown 1: New Crop Name */}
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label">
                      {lang === 'te' ? 'పంట పేరు ఎంచుకోండి' : 'Select Crop Name'}
                    </label>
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
                      <option value="">{lang === 'te' ? '-- కొత్త పంట ఎంచుకోండి --' : '-- Select Crop Name --'}</option>
                      {(EXTRA_CROPS_BY_CATEGORY[selectedCategory?.category_code] || EXTRA_CROPS_BY_CATEGORY.VEGETABLES).map((c) => {
                        const label = `${c.te} (${c.en})`;
                        return (
                          <option key={c.en} value={label}>
                            {pick(c.en, c.te)}
                          </option>
                        );
                      })}
                      <option value="CUSTOM">
                        {lang === 'te' ? '➕ జాబితాలో లేనిది (పేరు రాయండి)' : '➕ Type Another Crop Name'}
                      </option>
                    </select>
                  </div>

                  {/* Dropdown 2: Variety */}
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label">
                      {lang === 'te' ? 'రకం ఎంచుకోండి' : 'Select Variety'}
                    </label>
                    <select
                      className="input-control"
                      value={
                        form.isOtherVariety
                          ? 'OTHER'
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
                          setForm({ ...form, varietyId: '', isOtherVariety: false, customVarietyText: '' });
                        }
                      }}
                    >
                      <option value="">{lang === 'te' ? '-- రకం ఎంచుకోండి --' : '-- Select Variety --'}</option>
                      {STANDARD_VARIETIES.map((sv) => (
                        <option key={sv.value} value={`STD:${sv.value}`}>
                          {pick(sv.en, sv.te)}
                        </option>
                      ))}
                      <option value="OTHER">
                        {lang === 'te' ? '➕ ఇతర రకం (టైప్ చేయండి)' : '➕ Type Custom Variety'}
                      </option>
                    </select>
                  </div>
                </div>

                {form.otherCropSelection === 'CUSTOM' && (
                  <div className="input-group" style={{ marginTop: 14, marginBottom: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <label className="input-label">
                        {lang === 'te' ? 'కొత్త పంట పేరు రాయండి (లేదా మాట్లాడండి)' : 'Type Custom Crop Name'}
                      </label>
                      <VoiceInputButton
                        onTranscript={(txt) => setForm((prev) => ({ ...prev, customProductName: txt }))}
                      />
                    </div>
                    <input
                      type="text"
                      className="input-control"
                      placeholder={lang === 'te' ? 'ఉదా: దానిమ్మ, సపోటా, క్యాబేజీ...' : 'e.g. Dragon Fruit, Broccoli...'}
                      value={form.customProductName || ''}
                      onChange={(e) => setForm({ ...form, customProductName: e.target.value })}
                    />
                  </div>
                )}

                {form.isOtherVariety && (
                  <div className="input-group" style={{ marginTop: 14, marginBottom: 0 }}>
                    <label className="input-label">
                      {lang === 'te' ? 'కొత్త రకం పేరు రాయండి' : 'Type Custom Variety Name'}
                    </label>
                    <input
                      type="text"
                      className="input-control"
                      placeholder={lang === 'te' ? 'ఉదా: నాటు రకం / ప్రత్యేక హైబ్రిడ్' : 'e.g. Local special variety'}
                      value={form.customVarietyText || ''}
                      onChange={(e) => setForm({ ...form, customVarietyText: e.target.value, varietyId: '' })}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Quantity & Unit */}
        {step === 3 && (
          <div>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'అంచనా పంట పరిమాణం ఎంత?' : 'Expected Quantity'}</label>
              <input
                type="number"
                min="0.1"
                step="0.5"
                className="input-control"
                style={{ fontSize: '1.5rem', fontWeight: 800 }}
                placeholder="50"
                value={form.totalQuantity}
                onChange={(e) => setForm({ ...form, totalQuantity: e.target.value })}
              />
            </div>
            <div className="input-label" style={{ marginBottom: 8 }}>{lang === 'te' ? 'కొలత యూనిట్ ఎంచుకోండి:' : 'Select Unit:'}</div>
            <div className="grid-2">
              {units.map((u) => (
                <button
                  key={u.unit_id}
                  type="button"
                  onClick={() => setForm({ ...form, unitId: String(u.unit_id) })}
                  className={`btn btn-lg ${String(form.unitId) === String(u.unit_id) ? 'btn-primary' : 'btn-outline'}`}
                >
                  {pick(u.unit_name_en, u.unit_name_te)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: Expected Price & Price Unit */}
        {step === 4 && (() => {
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

          return (
            <div>
              {/* Market Reference Price Banner */}
              <div
                className="card"
                style={{
                  background: 'linear-gradient(135deg, #e8f5e9 0%, #faf6ee 100%)',
                  borderColor: 'var(--green-border)',
                  marginBottom: 18,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      📊 {lang === 'te' ? `నేటి మార్కెట్ ధర (${mandiLabel})` : `Today's Market Price (${mandiLabel})`}
                    </div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-primary)', marginTop: 4 }}>
                      ₹{Number(marketMin).toLocaleString('en-IN')} – ₹{Number(marketMax).toLocaleString('en-IN')}
                      <span style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                        {' '}/ {pick(marketUnitObj?.unit_name_en, marketUnitObj?.unit_name_te)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      {lang === 'te' ? 'సగటు మార్కెట్ ధర:' : 'Market Average:'}{' '}
                      <strong>₹{Number(marketAvg).toLocaleString('en-IN')}</strong>
                      {selectedProduct?.live_listings_count > 0 && (
                        <span>
                          {' '}• ({selectedProduct.live_listings_count}{' '}
                          {lang === 'te' ? 'రైతుల ధరల ఆధారంగా' : 'active farmer listings'})
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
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
                      : `Use Avg (₹${Number(marketAvg).toLocaleString('en-IN')})`}
                  </button>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">
                  {lang === 'te' ? 'మీరు అమ్మాలనుకుంటున్న ధర నమోదు చేయండి (రూపాయల్లో ₹)' : 'Post Your Asking Price (in ₹)'}
                </label>
                <input
                  type="number"
                  min="1"
                  className="input-control"
                  style={{ fontSize: '1.5rem', fontWeight: 800 }}
                  placeholder={String(marketAvg)}
                  value={form.expectedPrice}
                  onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })}
                />
              </div>
              <div className="input-label" style={{ marginBottom: 8 }}>{lang === 'te' ? 'ఈ ధర ఏ యూనిట్‌కు?' : 'Price Per Unit:'}</div>
              <div className="grid-2">
                {units.map((u) => (
                  <button
                    key={u.unit_id}
                    type="button"
                    onClick={() => setForm({ ...form, priceUnitId: String(u.unit_id) })}
                    className={`btn btn-lg ${String(form.priceUnitId) === String(u.unit_id) ? 'btn-primary' : 'btn-outline'}`}
                  >
                    ₹ / {pick(u.unit_name_en, u.unit_name_te)}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* STEP 5: Harvest Status */}
        {step === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { id: 'UPCOMING', en: 'Upcoming Harvest (Still Growing)', te: 'రాబోయే కోత (ఇంకా పెరుగుతోంది)' },
              { id: 'READY_FOR_HARVEST', en: 'Ready for Harvest Now', te: 'ఇప్పుడు కోతకు సిద్ధంగా ఉంది' },
              { id: 'ALREADY_HARVESTED', en: 'Already Harvested (In Stock)', te: 'కోత పూర్తయింది (అమ్మకానికి సిద్ధం)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm({ ...form, harvestStatus: opt.id })}
                className={`btn btn-lg ${form.harvestStatus === opt.id ? 'btn-primary' : 'btn-outline'}`}
                style={{ justifyContent: 'flex-start', paddingLeft: 22 }}
              >
                {form.harvestStatus === opt.id && <CheckCircle2 size={22} />}
                <span>{pick(opt.en, opt.te)}</span>
              </button>
            ))}
          </div>
        )}

        {/* STEP 6: Expected Harvest Date */}
        {step === 6 && (
          <div>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'కోత తేదీ ఎప్పుడు?' : 'Expected Harvest Date'}</label>
              <input
                type="date"
                className="input-control"
                style={{ fontSize: '1.2rem', fontWeight: 700 }}
                value={form.expectedHarvestDate}
                onChange={(e) => setForm({ ...form, expectedHarvestDate: e.target.value })}
              />
            </div>
            <div className="input-label" style={{ marginBottom: 8 }}>{lang === 'te' ? 'డెలివరీ సదుపాయం' : 'Delivery Option'}</div>
            <div className="grid-3">
              {[
                { id: 'FARM_PICKUP', en: 'Buyer Pickup from Farm', te: 'పొలం వద్ద నుండే కొనుగోలు' },
                { id: 'LOCAL_DELIVERY', en: 'Can Deliver Nearby', te: 'దగ్గర్లో డెలివరీ చేయగలను' },
                { id: 'BOTH', en: 'Both Options', te: 'రెండూ అందుబాటులో ఉన్నాయి' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setForm({ ...form, deliveryOption: d.id })}
                  className={`btn ${form.deliveryOption === d.id ? 'btn-primary' : 'btn-outline'}`}
                >
                  {pick(d.en, d.te)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 7: Quality Grade */}
        {step === 7 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {grades.map((g) => (
              <button
                key={g.grade_id}
                type="button"
                onClick={() => setForm({ ...form, gradeId: String(g.grade_id) })}
                className={`card card-interactive`}
                style={{
                  textAlign: 'left',
                  border: String(form.gradeId) === String(g.grade_id) ? '3px solid var(--green-primary)' : '2px solid var(--border-subtle)',
                  background: String(form.gradeId) === String(g.grade_id) ? 'var(--bg-mint)' : '#fff',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{pick(g.grade_name_en, g.grade_name_te)}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{pick(g.description_en, g.description_te)}</div>
              </button>
            ))}
          </div>
        )}

        {/* STEP 8: Upload Crop Photos + Optional Voice/Text Note */}
        {step === 8 && (
          <div>
            <label
              className="card card-interactive"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                borderStyle: 'dashed',
                borderWidth: 2,
                borderColor: 'var(--green-primary)',
                background: 'var(--bg-mint)',
                minHeight: 140,
                cursor: 'pointer',
              }}
            >
              <Camera size={36} color="var(--green-primary)" />
              <div style={{ fontWeight: 800, marginTop: 8 }}>
                {uploadingImgs
                  ? lang === 'te'
                    ? 'ఫోటోలు చిన్నవిగా చేసి అప్‌లోడ్ చేస్తున్నాము...'
                    : 'Compressing & uploading photos...'
                  : lang === 'te'
                  ? 'పంట ఫోటోలు తీయండి లేదా ఎంచుకోండి (గరిష్టంగా 5)'
                  : 'Tap to capture or upload crop photos (up to 5)'}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {lang === 'te' ? 'నెమ్మది ఇంటర్నెట్ కోసం ఆటో-కంప్రెషన్ ఉంది' : 'Auto-compressed for fast upload on slow networks'}
              </div>
              <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </label>

            {form.imageUrls.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                {form.imageUrls.map((url, idx) => (
                  <img key={idx} src={url} alt="Crop" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-subtle)' }} />
                ))}
              </div>
            )}

            <div className="input-group" style={{ marginTop: 18 }}>
              <label className="input-label">{lang === 'te' ? 'అదనపు వివరాలు (ఐచ్ఛికం)' : 'Additional Crop Notes (Optional)'}</label>
              <textarea
                rows={3}
                className="input-control"
                value={form.descriptionText}
                onChange={(e) => setForm({ ...form, descriptionText: e.target.value })}
                placeholder={lang === 'te' ? 'ఉదా: తక్కువ తేమ, శుభ్రమైన బస్తాలు...' : 'e.g. Low moisture, sun-dried...'}
              />
            </div>
          </div>
        )}

        {/* STEP 9: Farm Location */}
        {step === 9 && (
          <div>
            <div className="grid-3">
              <div className="input-group">
                <label className="input-label">{t('auth.district')}</label>
                <select className="input-control" value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value, mandalId: '', villageId: '' })}>
                  {districts.map((d) => (
                    <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{t('auth.mandal')}</label>
                <select className="input-control" value={form.mandalId} onChange={(e) => setForm({ ...form, mandalId: e.target.value, villageId: '' })}>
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
                    <option key={v.village_id} value={v.village_id}>{pick(v.village_name_en, v.village_name_te)}</option>
                  ))}
                </select>
              </div>
            </div>
            <MapLocationPicker
              lat={form.latitude}
              lng={form.longitude}
              onChange={({ lat, lng }) => setForm({ ...form, latitude: lat, longitude: lng })}
            />
          </div>
        )}

        {/* STEP 10: Review & Submit */}
        {step === 10 && (
          <div>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.25rem', fontWeight: 800 }}>
              {lang === 'te' ? 'మీ పంట వివరాలు సరిచూసుకోండి' : 'Review Your Crop Listing'}
            </h2>
            <div className="card" style={{ background: 'var(--bg-mint)' }}>
              <div className="grid-2">
                <div><strong>{lang === 'te' ? 'వర్గం:' : 'Category:'}</strong> {pick(selectedCategory?.category_name_en, selectedCategory?.category_name_te)}</div>
                <div><strong>{lang === 'te' ? 'పంట:' : 'Crop:'}</strong> {form.isOtherCrop ? form.customProductName : pick(selectedProduct?.product_name_en, selectedProduct?.product_name_te)}</div>
                <div><strong>{isDairyCattle ? (lang === 'te' ? 'జాతి (Breed):' : 'Breed:') : (lang === 'te' ? 'రకం:' : 'Variety:')}</strong> {selectedVariety ? pick(selectedVariety.variety_name_en, selectedVariety.variety_name_te) : form.customVarietyText || '-'}</div>
                {isDairyCattle && form.milkCapacityLiters !== '' && (
                  <div><strong>{lang === 'te' ? 'పాలు ఇచ్చే సామర్థ్యం:' : 'Milking Capacity:'}</strong> {form.milkCapacityLiters} {lang === 'te' ? 'లీటర్లు/రోజు' : 'L/day'}</div>
                )}
                {isDairyCattle && form.pregnancyMonths !== '' && (
                  <div><strong>{lang === 'te' ? 'చూడి నెలలు:' : 'Months Pregnant:'}</strong> {form.pregnancyMonths} {lang === 'te' ? 'నెలలు' : 'months'}</div>
                )}
                {isDairyCattle && form.calvingNumber !== '' && (
                  <div><strong>{lang === 'te' ? 'ఈత సంఖ్య:' : 'Calving Number:'}</strong> {form.calvingNumber}</div>
                )}
                <div><strong>{lang === 'te' ? 'పరిమాణం:' : 'Quantity:'}</strong> {form.totalQuantity} {pick(selectedUnit?.unit_name_en, selectedUnit?.unit_name_te)}</div>
                <div><strong>{lang === 'te' ? 'ధర:' : 'Price:'}</strong> ₹{form.expectedPrice} / {pick(selectedPriceUnit?.unit_name_en, selectedPriceUnit?.unit_name_te)}</div>
                <div><strong>{lang === 'te' ? 'కోత స్థితి:' : 'Status:'}</strong> {t(`harvestStatus.${form.harvestStatus}`)}</div>
                <div><strong>{lang === 'te' ? 'కోత తేదీ:' : 'Harvest Date:'}</strong> {form.expectedHarvestDate}</div>
                <div><strong>{lang === 'te' ? 'నాణ్యత:' : 'Grade:'}</strong> {pick(selectedGrade?.grade_name_en, selectedGrade?.grade_name_te)}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 10, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => (step > 1 ? setStep(step - 1) : navigate('/farmer'))} className="btn btn-outline btn-lg">
          <ArrowLeft size={20} />
          <span>{t('common.back')}</span>
        </button>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {hasCropSelected && (
            <button type="button" disabled={submitting} onClick={() => handleSubmit('DRAFT')} className="btn btn-secondary btn-lg">
              <Save size={20} />
              <span>{t('common.saveDraft')}</span>
            </button>
          )}

          {step < 10 ? (
            <button
              type="button"
              disabled={!canGoNext()}
              onClick={() => {
                if (step === 1 && selectedCategory?.category_code === 'LIVESTOCK') {
                  setForm((prev) => ({ ...prev, categoryId: '' }));
                  navigate('/farmer/livestock-multi');
                  return;
                }
                setStep(step + 1);
              }}
              className="btn btn-primary btn-lg"
            >
              <span>{t('common.next')}</span>
              <ArrowRight size={20} />
            </button>
          ) : (
            <button type="button" disabled={submitting} onClick={() => handleSubmit('ACTIVE')} className="btn btn-primary btn-lg">
              <Upload size={20} />
              <span>{submitting ? t('common.loading') : t('common.submit')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
