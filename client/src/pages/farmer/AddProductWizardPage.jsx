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
    { en: 'Garlic', te: 'వెల్లుల్లి', hi: 'लहसुन' },
    { en: 'Fenugreek', te: 'మెంతులు', hi: 'मेथी' },
    { en: 'Tamarind', te: 'చింతపండు', hi: 'इमली' },
    { en: 'Black Pepper', te: 'మిరియాలు', hi: 'काली मिर्च' },
  ],
  GRAINS: [
    { en: 'Jowar (Sorghum)', te: 'జొన్నలు', hi: 'ज्वार' },
    { en: 'Foxtail Millet', te: 'కొర్రలు', hi: 'कंगनी (काकुन)' },
    { en: 'Pearl Millet', te: 'సజ్జలు', hi: 'बाजरा' },
    { en: 'Finger Millet (Ragi)', te: 'రాగులు', hi: 'रागी (मडुआ)' },
  ],
  PULSES: [
    { en: 'Horse Gram', te: 'ఉలవలు', hi: 'कुलथी दाल' },
    { en: 'Cowpea', te: 'అలసందలు', hi: 'लोबिया' },
    { en: 'Soybean', te: 'సోయాబీన్', hi: 'सोयाबीन' },
  ],
  COMMERCIAL: [
    { en: 'Sesame', te: 'నువ్వులు', hi: 'तिल' },
    { en: 'Sunflower', te: 'పొద్దుతిరుగుడు', hi: 'सूरजमुखी' },
    { en: 'Castor', te: 'ఆముదం', hi: 'अरंडी' },
    { en: 'Tobacco', te: 'పొగాకు', hi: 'तंबाकू' },
  ],
  VEGETABLES: [
    { en: 'Cabbage', te: 'క్యాబేజీ', hi: 'पत्तागोभी' },
    { en: 'Cauliflower', te: 'కాలీఫ్లవర్', hi: 'फूलगोभी' },
    { en: 'Bitter Gourd', te: 'కాకరకాయ', hi: 'करेला' },
    { en: 'Cucumber', te: 'దోసకాయ', hi: 'खीरा' },
    { en: 'Beans (Chikkudu)', te: 'చిక్కుడు', hi: 'सेम की फली' },
    { en: 'Carrot', te: 'క్యారెట్', hi: 'गाजर' },
    { en: 'Spinach / Leafy Greens', te: 'ఆకుకూరలు / పాలకూర', hi: 'पालक / हरी पत्तेदार सब्ज़ियाँ' },
    { en: 'Ivy Gourd (Dondakaya)', te: 'దొండకాయ', hi: 'कुंदरू' },
    { en: 'Pumpkin', te: 'గుమ్మడికాయ', hi: 'कद्दू' },
    { en: 'Radish', te: 'ముల్లంగి', hi: 'मूली' },
  ],
  FRUITS: [
    { en: 'Pomegranate', te: 'దానిమ్మ', hi: 'अनार' },
    { en: 'Sapota', te: 'సపోటా', hi: 'चीकू' },
    { en: 'Lemon', te: 'నిమ్మకాయ', hi: 'नींबू' },
    { en: 'Mosambi (Sweet Lime)', te: 'బత్తాయి', hi: 'मौसंबी' },
    { en: 'Custard Apple', te: 'సీతాఫలం', hi: 'सीताफल (शरीफा)' },
    { en: 'Cashew', te: 'జీడిమామిడి', hi: 'काजू' },
  ],
};

const STANDARD_VARIETIES = [
  { value: 'నాటు రకం (Desi)', en: 'Desi / Local Variety', te: 'నాటు రకం (Desi)', hi: 'देसी / स्थानीय किस्म' },
  { value: 'హైబ్రిడ్ (Hybrid)', en: 'Hybrid Variety', te: 'హైబ్రిడ్ (Hybrid)', hi: 'हाइब्रिड किस्म' },
  { value: 'సేంద్రియ (Organic)', en: 'Organic / Natural', te: 'సేంద్రియ (Organic)', hi: 'जैविक / प्राकृतिक' },
  { value: 'ఎగుమతి రకం (Export Grade)', en: 'Export Quality', te: 'ఎగుమతి రకం (Export)', hi: 'निर्यात गुणवत्ता (Export)' },
];

const CATEGORY_DESC_HI = {
  SPICES: 'गुंटूर मिर्च, हल्दी और सुगंधित मसाले',
  GRAINS: 'सोना मसूरी, स्वर्णा धान, मक्का और मोटे अनाज',
  PULSES: 'उड़द, मूंग, चना और अरहर दाल',
  COMMERCIAL: 'कपास, मूंगफली और गन्ना',
  VEGETABLES: 'ताज़ा टमाटर, बैंगन, भिंडी और प्याज',
  FRUITS: 'केला, आम, नारियल और पपीता',
  LIVESTOCK: 'दुधारू गायें, मुर्रा भैंस, बकरी, भेड़ और मुर्गी',
};

const MANDI_HI_BY_CODE = {
  RED_CHILLI: 'गुंटूर मिर्च मंडी',
  TURMERIC: 'दुग्गिराला बाज़ार',
  GINGER: 'विजयवाड़ा रैतु मंडी',
  CORIANDER: 'गुंटूर मसाला मंडी',
  PADDY: 'गुडीवाड़ा धान मंडी',
  MAIZE: 'तेनाली अनाज मंडी',
  BLACK_GRAM: 'तेनाली दाल मंडी',
  BENGAL_GRAM: 'परचूर मंडी',
  GREEN_GRAM: 'कृष्णा डेल्टा मंडी',
  RED_GRAM: 'गुंटूर मंडी',
  COTTON: 'गुंटूर कपास मंडी',
  GROUNDNUT: 'अड्डंकी मंडी',
  SUGARCANE: 'वुय्युरु शुगर ज़ोन',
  TOMATO: 'विजयवाड़ा सब्ज़ी मंडी',
  OKRA: 'तेनाली सब्ज़ी मंडी',
  BRINJAL: 'गुंटूर रैतु बाज़ार',
  ONION: 'विजयवाड़ा प्याज़ मंडी',
  GREEN_CHILLI: 'गुंटूर सब्ज़ी मंडी',
  BOTTLE_GOURD: 'स्थानीय रैतु बाज़ार',
  RIDGE_GOURD: 'स्थानीय रैतु बाज़ार',
  DRUMSTICK: 'गुंटूर सब्ज़ी मंडी',
  BANANA: 'अवनिगड्डा केला मंडी',
  MANGO: 'नुज़वीड / कृष्णा क्षेत्र',
  PAPAYA: 'बापटला फल मंडी',
  GUAVA: 'तेनाली फल मंडी',
  COCONUT: 'रेपल्ले तटीय बाज़ार',
  WATERMELON: 'चिराला फल मंडी',
  DAIRY_COW: 'गुंटूर पशु हाट',
  BUFFALO: 'गुडीवाड़ा भैंस बाज़ार',
  GOAT: 'तेनाली बकरी मंडी',
  SHEEP: 'नेल्लोर भेड़ बाज़ार',
  POULTRY: 'स्थानीय मुर्गी बाज़ार',
};

export default function AddProductWizardPage() {
  const { pick, pickName, t } = useLanguage();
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
        pick(
          `Voice matched crop: ${matched.product_name_en}`,
          `వాయిస్ గుర్తించబడింది: ${matched.product_name_te}`,
          `आवाज़ से फसल मिली: ${pickName(matched.product_name_en, matched.product_name_te)}`
        )
      );
    } else {
      setForm((prev) => ({ ...prev, voiceNoteTranscript: transcript, descriptionText: transcript }));
      setInfo(
        pick(
          `Captured voice note: "${transcript}"`,
          `మీరు చెప్పింది నమోదైంది: "${transcript}"`,
          `आपकी आवाज़ नोट दर्ज हुई: "${transcript}"`
        )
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
      return pick('Please select a Category.', 'దయచేసి పంట వర్గం (Category) ఎంచుకోండి.', 'कृपया फसल श्रेणी चुनें।');
    }
    if (!hasCropSelected) {
      return pick(
        'Please select a Crop or enter custom crop name.',
        'దయచేసి పంటను ఎంచుకోండి లేదా పేరు నమోదు చేయండి.',
        'कृपया कोई फसल चुनें या फसल का नाम दर्ज करें।'
      );
    }
    if (!isDraft && (!form.totalQuantity || Number(form.totalQuantity) <= 0)) {
      return pick('Please enter Quantity.', 'దయచేసి పంట పరిమాణం నమోదు చేయండి.', 'कृपया मात्रा दर्ज करें।');
    }
    if (!isDraft && (!form.expectedPrice || Number(form.expectedPrice) <= 0)) {
      return pick('Please enter Asking Price (₹).', 'దయచేసి ధర (₹) నమోదు చేయండి.', 'कृपया अपेक्षित कीमत (₹) दर्ज करें।');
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
      setError(
        pick(
          'Please select District, Mandal, and Village.',
          'దయచేసి జిల్లా, మండలం మరియు గ్రామం ఎంచుకోండి.',
          'कृपया जिला, मंडल और गाँव चुनें।'
        )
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
            pick(
              res.en,
              res.te,
              res.hi || (isDraft ? 'फसल ड्राफ्ट के रूप में सहेजी गई।' : 'आपकी फसल सफलतापूर्वक प्रकाशित हो गई!')
            ) +
            (res.matchedBuyersCount > 0
              ? pick(
                  ` (${res.matchedBuyersCount} matching buyers notified!)`,
                  ` (${res.matchedBuyersCount} కొనుగోలుదారులకు సమాచారం పంపబడింది!)`,
                  ` (${res.matchedBuyersCount} उपयुक्त खरीदारों को सूचना भेजी गई!)`
                )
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
    ? pickName(
        selectedProduct.mandi_name_en,
        selectedProduct.mandi_name_te,
        MANDI_HI_BY_CODE[selectedProduct.product_code]
      )
    : pick('Regional Mandi', 'ప్రాంతీయ మార్కెట్', 'क्षेत्रीय मंडी');

  const stepsMeta = [
    { num: 1, label: pick('Crop & Price Details', 'పంట & ధర వివరాలు', 'फसल और कीमत विवरण') },
    { num: 2, label: pick('Harvest, Photos & Publish', 'కోత, ఫోటోలు & ప్రచురణ', 'कटाई, फ़ोटो और प्रकाशन') },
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
              {pick('List Your Produce for Sale', 'అమ్మకానికి మీ పంటను నమోదు చేయండి', 'बिक्री के लिए अपनी फसल दर्ज करें')}
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '0.92rem', color: '#4b5563' }}>
              {pick(
                'Select category, enter crop & price details, and publish in 2 quick steps.',
                'వర్గం & పంట వివరాలు ఎంచుకుని 2 సులభ దశల్లో ప్రచురించండి.',
                'श्रेणी चुनें, फसल और कीमत विवरण भरें और 2 आसान चरणों में प्रकाशित करें।'
              )}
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
            {pick('Crop, Quantity & Price Details', 'పంట వర్గం, పరిమాణం & ధర వివరాలు', 'फसल श्रेणी, मात्रा और कीमत विवरण')}
          </div>

          {/* Category Cards Grid (bigger, easier-to-tap cards; Livestock opens 2-step Livestock flow) */}
          <div style={{ marginBottom: 20 }}>
            <label className="input-label" style={{ display: 'block', marginBottom: 10 }}>
              {pick('1. Select Category', '1. పంట వర్గం ఎంచుకోండి', '1. फसल श्रेणी चुनें')} <span style={{ color: '#dc2626' }}>*</span>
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
                        {pickName(cat.category_name_en, cat.category_name_te)}
                        {cat.category_code === 'LIVESTOCK' ? ' →' : ''}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#4b5563', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {pick(cat.description_en, cat.description_te, CATEGORY_DESC_HI[cat.category_code])}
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
                {pick('Crop / Produce', 'పంట / ఉత్పత్తి', 'फसल / उपज')} <span style={{ color: '#dc2626' }}>*</span>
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
                <option value="">{pick('-- Select Crop / Produce --', '-- పంటను ఎంచుకోండి --', '-- फसल / उपज चुनें --')}</option>
                {categoryProducts.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {pickName(p.product_name_en, p.product_name_te)}
                  </option>
                ))}
                <option value="__OTHER__">➕ {pick('Add Other Crop', 'ఇతర పంట జతచేయండి', 'अन्य फसल जोड़ें')}</option>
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
                    <option value="">{pick('-- Choose Extra Crop --', '-- కొత్త పంట ఎంచుకోండి --', '-- अतिरिक्त फसल चुनें --')}</option>
                    {(EXTRA_CROPS_BY_CATEGORY[selectedCategory?.category_code] || EXTRA_CROPS_BY_CATEGORY.VEGETABLES).map((c) => {
                      const label = `${c.te} (${c.en})`;
                      return (
                        <option key={c.en} value={label}>
                          {pick(c.en, c.te, c.hi)}
                        </option>
                      );
                    })}
                    <option value="CUSTOM">{pick('➕ Type Custom Crop Name', '➕ పేరు టైప్ చేయండి', '➕ अन्य फसल का नाम लिखें')}</option>
                  </select>
                  {form.otherCropSelection === 'CUSTOM' && (
                    <input
                      type="text"
                      className="input-control"
                      placeholder={pick('Type crop name...', 'పంట పేరు రాయండి...', 'फसल का नाम लिखें...')}
                      value={form.customProductName || ''}
                      onChange={(e) => setForm({ ...form, customProductName: e.target.value })}
                    />
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Variety', 'రకం (Variety)', 'किस्म (Variety)')}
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
                <option value="">{pick('-- Select Variety --', '-- రకం ఎంచుకోండి --', '-- किस्म चुनें --')}</option>
                {productVarieties.map((vr) => (
                  <option key={vr.variety_id} value={vr.variety_id}>
                    {pickName(vr.variety_name_en, vr.variety_name_te)}
                  </option>
                ))}
                {STANDARD_VARIETIES.map((sv) => (
                  <option key={sv.value} value={`STD:${sv.value}`}>
                    {pick(sv.en, sv.te, sv.hi)}
                  </option>
                ))}
                <option value="OTHER">{pick('➕ Other Variety (Type Custom)', '➕ ఇతర రకం (టైప్ చేయండి)', '➕ अन्य किस्म (स्वयं लिखें)')}</option>
              </select>

              {form.isOtherVariety && (
                <input
                  type="text"
                  className="input-control"
                  style={{ marginTop: 8 }}
                  placeholder={pick('Enter custom variety', 'రకం పేరు రాయండి...', 'किस्म का नाम दर्ज करें...')}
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
                  📊 {pick(`Today's Market Price (${mandiLabel})`, `నేటి మార్కెట్ ధర (${mandiLabel})`, `आज का मंडी भाव (${mandiLabel})`)}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green-primary)' }}>
                  ₹{Number(marketMin).toLocaleString('en-IN')} – ₹{Number(marketMax).toLocaleString('en-IN')}{' '}
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    / {pickName(marketUnitObj?.unit_name_en, marketUnitObj?.unit_name_te)} • {pick('Avg', 'సగటు', 'औसत')} ₹{Number(marketAvg).toLocaleString('en-IN')}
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
                {pick(
                  `Use Market Avg (₹${Number(marketAvg).toLocaleString('en-IN')})`,
                  `సగటు ధర వేయండి (₹${Number(marketAvg).toLocaleString('en-IN')})`,
                  `बाज़ार औसत भाव चुनें (₹${Number(marketAvg).toLocaleString('en-IN')})`
                )}
              </button>
            </div>
          )}

          {/* Row 2: Quantity * & Unit | Price * & Price Unit | Quality Grade */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: 16, marginBottom: 16 }}>
            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Quantity', 'పరిమాణం (Quantity)', 'मात्रा (Quantity)')} <span style={{ color: '#dc2626' }}>*</span>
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
                      {pickName(u.unit_name_en, u.unit_name_te)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Asking Price', 'ధర (₹)', 'अपेक्षित कीमत (₹)')} <span style={{ color: '#dc2626' }}>*</span>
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
                      / {pickName(u.unit_name_en, u.unit_name_te)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Quality Grade', 'నాణ్యత గ్రేడ్', 'गुणवत्ता ग्रेड')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                className="input-control"
                value={form.gradeId}
                onChange={(e) => setForm({ ...form, gradeId: e.target.value })}
              >
                {grades.map((g) => (
                  <option key={g.grade_id} value={g.grade_id}>
                    {pickName(g.grade_name_en, g.grade_name_te)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Description (Optional) */}
          <div>
            <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
              {pick('Description (Optional)', 'అదనపు వివరాలు (ఐచ్ఛికం)', 'विवरण (वैकल्पिक)')}
            </label>
            <div style={{ position: 'relative' }}>
              <textarea
                rows={2}
                maxLength={500}
                className="input-control"
                style={{ minHeight: 74, paddingBottom: 22, resize: 'vertical' }}
                placeholder={pick(
                  'e.g. Sun-dried, low moisture, packed in clean bags.',
                  'ఉదా: తక్కువ తేమ, శుభ్రమైన బస్తాలు...',
                  'उदा.: धूप में सुखाया हुआ, कम नमी, साफ बोरियों में पैक...'
                )}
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
              <span>{pick('Next: Harvest, Photos & Publish', 'తదుపరి: కోత, ఫోటోలు & ప్రచురణ', 'अगला: कटाई, फ़ोटो और प्रकाशन')}</span>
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
                      {pick('Harvest Status & Photos', 'కోత వివరాలు & ఫోటోలు', 'कटाई की स्थिति और फ़ोटो')}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                      {pick(
                        'Set harvest timing and upload clear photos of your produce',
                        'కోత స్థితి, తేదీ మరియు పంట ఫోటోలను అప్‌లోడ్ చేయండి',
                        'कटाई की स्थिति, तिथि चुनें और अपनी फसल की साफ फ़ोटो अपलोड करें'
                      )}
                    </div>
                  </div>
                </div>

                {/* Harvest Status Pills */}
                <div style={{ marginBottom: 12 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.88rem' }}>
                    {pick('Harvest Status', 'కోత స్థితి', 'कटाई की स्थिति')} <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[
                      { id: 'READY_FOR_HARVEST', en: 'Ready Now', te: 'సిద్ధంగా ఉంది', hi: 'अभी तैयार है' },
                      { id: 'ALREADY_HARVESTED', en: 'Harvested (In Stock)', te: 'కోత పూర్తయింది', hi: 'कटाई हो चुकी है (स्टॉक में)' },
                      { id: 'UPCOMING', en: 'Upcoming Harvest', te: 'రాబోయే కోత', hi: 'आगामी कटाई' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setForm({ ...form, harvestStatus: opt.id })}
                        style={radioPillStyle(form.harvestStatus === opt.id)}
                      >
                        {form.harvestStatus === opt.id && <CheckCircle2 size={15} color="#15803d" />}
                        <span>{pick(opt.en, opt.te, opt.hi)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Expected Harvest Date */}
                <div style={{ marginBottom: 14 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.88rem' }}>
                    <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {pick('Expected Harvest Date', 'కోత తేదీ', 'अनुमानित कटाई तिथि')}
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
                      <img src={url} alt={pick('Crop', 'పంట', 'फसल')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, imageUrls: form.imageUrls.filter((_, i) => i !== idx) })}
                        aria-label={pick('Remove photo', 'ఫోటో తొలగించండి', 'फ़ोटो हटाएं')}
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
                        ? pick('Uploading...', 'అప్‌లోడ్ అవుతోంది...', 'अपलोड हो रहा है...')
                        : pick('Add Crop Photos (up to 5)', 'ఫోటోలు జోడించండి (5 వరకు)', 'फ़ोटो जोड़ें (अधिकतम 5)')}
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
                  <span>{pick('Photo Tips', 'ఫోటో సూచనలు', 'फ़ोटो सुझाव')}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#1f2937', fontWeight: 600 }}>
                  ✅ {pick(
                    'Take clear daylight photos showing crop quality and grading.',
                    'పంట నాణ్యత & బస్తాలు స్పష్టంగా కనిపించేలా వెలుతురులో ఫోటో తీయండి.',
                    'फसल की गुणवत्ता और ग्रेड साफ दिखने के लिए दिन के उजाले में स्पष्ट फ़ोटो लें।'
                  )}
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
                      {pick('Location & Publish', 'లొకేషన్ & ప్రచురణ', 'लोकेशन और प्रकाशन')}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                      {pick(
                        'Confirm location, delivery option & publish',
                        'పొలం చిరునామా, డెలివరీ మరియు సమీక్ష',
                        'खेत का स्थान, डिलीवरी विकल्प की पुष्टि करें और प्रकाशित करें'
                      )}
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
                          {pickName(d.district_name_en, d.district_name_te)}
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
                          {pickName(m.mandal_name_en, m.mandal_name_te)}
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
                          {pickName(v.village_name_en, v.village_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Delivery Option */}
                <div style={{ marginBottom: 12 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.86rem' }}>
                    {pick('Delivery Option', 'డెలివరీ సదుపాయం', 'डिलीवरी विकल्प')}
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {[
                      { id: 'FARM_PICKUP', en: 'Farm Pickup', te: 'పొలం వద్ద నుండే', hi: 'खेत से पिकअप' },
                      { id: 'LOCAL_DELIVERY', en: 'Local Delivery', te: 'స్థానిక డెలివరీ', hi: 'स्थानीय डिलीवरी' },
                      { id: 'BOTH', en: 'Both', te: 'రెండూ', hi: 'दोनों' },
                    ].map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setForm({ ...form, deliveryOption: d.id })}
                        style={radioPillStyle(form.deliveryOption === d.id)}
                      >
                        {pick(d.en, d.te, d.hi)}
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
                    {form.isOtherCrop
                      ? (() => {
                          const extraMatch = Object.values(EXTRA_CROPS_BY_CATEGORY)
                            .flat()
                            .find((c) => `${c.te} (${c.en})` === form.customProductName);
                          return extraMatch ? pick(extraMatch.en, extraMatch.te, extraMatch.hi) : form.customProductName;
                        })()
                      : pickName(selectedProduct?.product_name_en, selectedProduct?.product_name_te)}
                  </strong>
                  {selectedVariety || form.customVarietyText
                    ? ` (${
                        selectedVariety
                          ? pickName(selectedVariety.variety_name_en, selectedVariety.variety_name_te)
                          : (() => {
                              const stdMatch = STANDARD_VARIETIES.find((sv) => sv.value === form.customVarietyText);
                              return stdMatch ? pick(stdMatch.en, stdMatch.te, stdMatch.hi) : form.customVarietyText;
                            })()
                      })`
                    : ''}
                  {' • '}
                  {form.totalQuantity} {pickName(selectedUnit?.unit_name_en, selectedUnit?.unit_name_te)}
                  {' • '}
                  <strong>
                    ₹{Number(form.expectedPrice || 0).toLocaleString('en-IN')} / {pickName(selectedPriceUnit?.unit_name_en, selectedPriceUnit?.unit_name_te)}
                  </strong>
                  {selectedGrade ? ` • ${pickName(selectedGrade.grade_name_en, selectedGrade.grade_name_te)}` : ''}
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
                    <strong style={{ color: '#111827' }}>{pick('Publish now', 'వెంటనే ప్రచురించండి', 'अभी प्रकाशित करें')}</strong>{' '}
                    ({pick(
                      'Your listing will be visible to buyers immediately',
                      'మీ జాబితా కొనుగోలుదారులకు వెంటనే కనిపిస్తుంది',
                      'आपकी लिस्टिंग खरीदारों को तुरंत दिखाई देगी'
                    )})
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
                  ? pick('Publish Listing', 'పంట జాబితాను ప్రచురించండి', 'फसल लिस्टिंग प्रकाशित करें')
                  : t('common.saveDraft')}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
