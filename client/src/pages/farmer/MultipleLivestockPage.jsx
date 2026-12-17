import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock,
  Copy,
  Lightbulb,
  MapPin,
  Phone,
  Play,
  PlusCircle,
  Rocket,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompress';

const PURPOSE_OPTIONS = [
  { value: 'MILK_PRODUCTION', en: 'Milk Production', te: 'పాల ఉత్పత్తి', hi: 'दूध उत्पादन' },
  { value: 'BREEDING', en: 'Breeding', te: 'సంతానోత్పత్తి', hi: 'प्रजनन' },
  { value: 'MEAT', en: 'Meat', te: 'మాంసం', hi: 'मांस' },
  { value: 'OTHER', en: 'Other', te: 'ఇతర', hi: 'अन्य' },
];

const LACTATION_OPTIONS = [
  { value: '0', en: '0 (Heifer / First Time)', te: '0 (మొదటిసారి / దూడ)', hi: '0 (पहली बार / बछिया)' },
  { value: '1', en: '1st Lactation (Gave birth 1 time)', te: '1వ ఈత (1 సారి ఈనింది)', hi: 'पहला ब्यात (1 बार बच्चा दिया)' },
  { value: '2', en: '2nd Lactation (Gave birth 2 times)', te: '2వ ఈత (2 సార్లు ఈనింది)', hi: 'दूसरा ब्यात (2 बार बच्चा दिया)' },
  { value: '3', en: '3rd Lactation (Gave birth 3 times)', te: '3వ ఈత (3 సార్లు ఈనింది)', hi: 'तीसरा ब्यात (3 बार बच्चा दिया)' },
  { value: '4', en: '4th Lactation (Gave birth 4 times)', te: '4వ ఈత (4 సార్లు ఈనింది)', hi: 'चौथा ब्यात (4 बार बच्चा दिया)' },
  { value: '5', en: '5+ Lactations (Gave birth 5+ times)', te: '5+ ఈతలు', hi: '5+ ब्यात (5+ बार बच्चा दिया)' },
];

const VACCINATION_TAGS = [
  { value: 'FMD Vaccinated', en: 'FMD Vaccinated', te: 'FMD టీకా వేయబడింది', hi: 'FMD टीकाकरण हो चुका' },
  { value: 'HS & BQ Vaccinated', en: 'HS & BQ Vaccinated', te: 'HS & BQ టీకాలు వేయబడినవి', hi: 'HS व BQ टीकाकरण हो चुका' },
  { value: 'Dewormed', en: 'Dewormed', te: 'నులిపురుగుల మందు వేయబడింది', hi: 'कृमिनाशक (डीवर्मिंग) की गई' },
  { value: 'Vet Health Checked', en: 'Vet Health Checked', te: 'పశువైద్య పరీక్ష పూర్తయింది', hi: 'पशु चिकित्सक द्वारा जाँच की गई' },
];

const CONTACT_TIME_OPTIONS = [
  { value: '9:00 AM – 7:00 PM', en: '9:00 AM – 7:00 PM', te: 'ఉదయం 9:00 – రాత్రి 7:00', hi: 'सुबह 9:00 – शाम 7:00' },
  { value: '6:00 AM – 12:00 PM', en: '6:00 AM – 12:00 PM', te: 'ఉదయం 6:00 – మధ్యాహ్నం 12:00', hi: 'सुबह 6:00 – दोपहर 12:00' },
  { value: '12:00 PM – 8:00 PM', en: '12:00 PM – 8:00 PM', te: 'మధ్యాహ్నం 12:00 – రాత్రి 8:00', hi: 'दोपहर 12:00 – रात 8:00' },
  { value: 'Anytime (6 AM – 9 PM)', en: 'Anytime (6 AM – 9 PM)', te: 'ఎప్పుడైనా (ఉదయం 6 – రాత్రి 9)', hi: 'किसी भी समय (सुबह 6 – रात 9)' },
];

const PRESET_ANIMAL_LABELS = {
  'Ox / Bull': { en: 'Ox / Bull', te: 'ఎద్దు (Ox / Bull)', hi: 'बैल / सांड (Ox / Bull)' },
  'Calf (Heifer / Bull)': { en: 'Calf (Heifer / Bull)', te: 'దూడ (Calf)', hi: 'बछड़ा / बछिया (Calf)' },
};

function getAnimalEmoji(code) {
  switch (code) {
    case 'DAIRY_COW':
      return '🐄';
    case 'BUFFALO':
      return '🐃';
    case 'GOAT':
      return '🐐';
    case 'SHEEP':
      return '🐑';
    case 'POULTRY':
      return '🐓';
    default:
      return '🐄';
  }
}

function makeEmptyAnimal(defaultProduct, units, varieties = []) {
  const defaultUnitId = String(
    defaultProduct?.default_unit_id ||
      units.find((u) => u.unit_code === 'HEAD')?.unit_id ||
      units[0]?.unit_id ||
      ''
  );
  const prodVars = varieties.filter((v) => String(v.product_id) === String(defaultProduct?.product_id));
  const defaultVar = prodVars.find((v) => v.variety_code === 'COW_HF') || prodVars[0];
  return {
    key: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    productId: defaultProduct ? String(defaultProduct.product_id) : '',
    customProductName: '',
    isOtherProduct: false,
    purposeOfSale: 'MILK_PRODUCTION',
    varietyId: defaultVar ? String(defaultVar.variety_id) : '',
    customVarietyText: '',
    isOtherVariety: false,
    animalAge: '4',
    animalAgeUnit: 'YEARS',
    animalGender: 'FEMALE',
    cattleStage: 'MILKING', // MILKING | PREGNANT | BOTH
    milkCapacityLiters: '',
    pregnancyMonths: '',
    calvingNumber: '2',
    totalQuantity: '1',
    unitId: defaultUnitId,
    expectedPrice: '',
    priceUnitId: defaultUnitId,
    priceNegotiable: true,
    vaccinationTags: ['FMD Vaccinated', 'Dewormed'],
    healthNotes: '',
    descriptionText: '',
    imageUrls: [],
    videoUrl: '',
    uploading: false,
  };
}

export default function MultipleLivestockPage() {
  const { pick, pickName } = useLanguage();
  const { user, farmerProfile } = useAuth();
  const { categories, products, varieties, units, grades, districts, mandals, villages } = useMasterData();
  const navigate = useNavigate();

  const livestockCat = categories.find((c) => c.category_code === 'LIVESTOCK');
  const livestockProducts = products.filter((p) => String(p.category_id) === String(livestockCat?.category_id));

  const [step, setStep] = useState(1); // 1 = Livestock Details | 2 = Health, Photos & Video, Location & Publish
  const [activeIdx, setActiveIdx] = useState(0);
  const [animals, setAnimals] = useState([]);
  const [shared, setShared] = useState({
    stateName: 'Andhra Pradesh',
    gradeId: '',
    deliveryOption: 'FARM_PICKUP',
    districtId: '',
    mandalId: '',
    villageId: '',
    pickupAddress: '',
    contactNumber: '',
    preferredContactTime: '9:00 AM – 7:00 PM',
    publishNow: true,
    latitude: 16.3067,
    longitude: 80.4365,
    expectedHarvestDate: new Date().toISOString().slice(0, 10),
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const defDistrict = farmerProfile?.district_id || districts[0]?.district_id || '';
    const distMandals = mandals.filter((m) => String(m.district_id) === String(defDistrict));
    const defMandal = farmerProfile?.mandal_id || distMandals[0]?.mandal_id || '';
    const mandalVillages = villages.filter((v) => String(v.mandal_id) === String(defMandal));
    const defVillage = farmerProfile?.village_id || mandalVillages[0]?.village_id || '';
    const villageObj = villages.find((v) => String(v.village_id) === String(defVillage));

    setShared((prev) => ({
      ...prev,
      gradeId: prev.gradeId || String(grades[0]?.grade_id || ''),
      districtId: prev.districtId || String(defDistrict),
      mandalId: prev.mandalId || String(defMandal),
      villageId: prev.villageId || String(defVillage),
      pickupAddress:
        prev.pickupAddress ||
        farmerProfile?.address_line ||
        (villageObj ? `${villageObj.village_name_en} Village` : ''),
      contactNumber: prev.contactNumber || farmerProfile?.whatsapp_number || user?.mobile_number || '',
      latitude: farmerProfile?.latitude || villageObj?.latitude || prev.latitude,
      longitude: farmerProfile?.longitude || villageObj?.longitude || prev.longitude,
    }));
  }, [user, farmerProfile, grades, districts, mandals, villages]);

  useEffect(() => {
    if (animals.length === 0 && livestockProducts.length > 0 && units.length > 0) {
      const def =
        livestockProducts.find((p) => p.product_code === 'DAIRY_COW') ||
        livestockProducts.find((p) => p.product_code === 'BUFFALO') ||
        livestockProducts[0];
      setAnimals([makeEmptyAnimal(def, units, varieties)]);
    }
  }, [livestockProducts.length, units.length, varieties.length]);

  const current = animals[activeIdx] || animals[0];

  const updateCurrent = (patch) => {
    setError('');
    setAnimals((prev) => prev.map((a, i) => (i === activeIdx ? { ...a, ...patch } : a)));
  };

  const handleAnimalTypeChange = (val) => {
    const headUnit = String(units.find((u) => u.unit_code === 'HEAD')?.unit_id || units[0]?.unit_id || '');
    if (val === '__OTHER__') {
      updateCurrent({
        productId: '',
        isOtherProduct: true,
        customProductName: '',
        varietyId: '',
        customVarietyText: '',
        isOtherVariety: true,
        unitId: headUnit,
        priceUnitId: headUnit,
      });
      return;
    }
    if (val.startsWith('__PRESET__:')) {
      const presetName = val.replace('__PRESET__:', '');
      const isBull = /bull|ox/i.test(presetName);
      updateCurrent({
        productId: '',
        isOtherProduct: true,
        customProductName: presetName,
        varietyId: '',
        customVarietyText: '',
        isOtherVariety: true,
        animalGender: isBull ? 'MALE' : 'FEMALE',
        purposeOfSale: isBull ? 'OTHER' : 'BREEDING',
        unitId: headUnit,
        priceUnitId: headUnit,
      });
      return;
    }
    if (!val) {
      updateCurrent({ productId: '', isOtherProduct: false, customProductName: '', varietyId: '', customVarietyText: '' });
      return;
    }
    const prod = livestockProducts.find((p) => String(p.product_id) === String(val));
    const prodVars = varieties.filter((v) => String(v.product_id) === String(val));
    const defUnit = String(
      prod?.default_unit_id || units.find((u) => u.unit_code === 'HEAD')?.unit_id || units[0]?.unit_id || ''
    );
    const nextPurpose =
      prod?.product_code === 'GOAT' || prod?.product_code === 'SHEEP' || prod?.product_code === 'POULTRY'
        ? 'MEAT'
        : 'MILK_PRODUCTION';
    updateCurrent({
      productId: String(val),
      isOtherProduct: false,
      customProductName: '',
      varietyId: prodVars[0] ? String(prodVars[0].variety_id) : '',
      customVarietyText: '',
      isOtherVariety: false,
      purposeOfSale: nextPurpose,
      unitId: defUnit,
      priceUnitId: defUnit,
    });
  };

  const addAnotherAnimal = () => {
    const def = livestockProducts.find((p) => p.product_code === 'BUFFALO') || livestockProducts[0];
    const nextIdx = animals.length;
    setAnimals((prev) => [...prev, makeEmptyAnimal(def, units, varieties)]);
    setActiveIdx(nextIdx);
    setStep(1);
  };

  const duplicateCurrentAnimal = () => {
    if (!current) return;
    const nextIdx = animals.length;
    setAnimals((prev) => [
      ...prev,
      {
        ...current,
        key: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        expectedPrice: '',
        imageUrls: [],
        videoUrl: '',
      },
    ]);
    setActiveIdx(nextIdx);
    setStep(1);
  };

  const removeAnimal = (idx) => {
    if (animals.length <= 1) return;
    setAnimals((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const handleMixedMediaUpload = async (idx, fileList) => {
    const allFiles = Array.from(fileList || []);
    if (allFiles.length === 0) return;
    const imgFiles = allFiles.filter((f) => f.type.startsWith('image/')).slice(0, 5);
    const vidFile = allFiles.find((f) => f.type.startsWith('video/'));

    setError('');
    setAnimals((prev) => prev.map((a, i) => (i === idx ? { ...a, uploading: true } : a)));
    try {
      let addedImgUrls = [];
      if (imgFiles.length > 0) {
        const fd = new FormData();
        for (const f of imgFiles) {
          const compressed = await compressImageFile(f);
          fd.append('images', compressed);
        }
        const data = await apiRequest('/listings/upload-images', { method: 'POST', body: fd, isFormData: true });
        addedImgUrls = (data.files || []).map((f) => f.url);
      }

      let uploadedVideoUrl = null;
      if (vidFile) {
        const vfd = new FormData();
        vfd.append('video', vidFile);
        const vData = await apiRequest('/listings/upload-video', { method: 'POST', body: vfd, isFormData: true });
        uploadedVideoUrl = vData.url;
      }

      setAnimals((prev) =>
        prev.map((a, i) =>
          i === idx
            ? {
                ...a,
                imageUrls: [...a.imageUrls, ...addedImgUrls].slice(0, 5),
                videoUrl: uploadedVideoUrl || a.videoUrl,
                uploading: false,
              }
            : a
        )
      );
    } catch (err) {
      setError(err.message);
      setAnimals((prev) => prev.map((a, i) => (i === idx ? { ...a, uploading: false } : a)));
    }
  };

  const validateAnimal = (a, num, strict = true) => {
    const prod = livestockProducts.find((p) => String(p.product_id) === String(a.productId));
    const isCattle = prod?.product_code === 'DAIRY_COW' || prod?.product_code === 'BUFFALO';
    const prefix = pick(`Animal #${num}:`, `జంతువు #${num}:`, `पशु #${num}:`);
    if (!a.isOtherProduct && !a.productId) {
      return `${prefix} ${pick('Please select Animal Type', 'జంతువు రకం ఎంచుకోండి', 'कृपया पशु का प्रकार चुनें')}`;
    }
    if (a.isOtherProduct && (!a.customProductName || a.customProductName.trim().length < 2)) {
      return `${prefix} ${pick('Please enter custom animal name', 'జంతువు పేరు నమోదు చేయండి', 'कृपया पशु का नाम दर्ज करें')}`;
    }
    if (!a.varietyId && (!a.customVarietyText || !a.customVarietyText.trim())) {
      return `${prefix} ${pick('Please select Breed', 'దయచేసి జాతి (Breed) ఎంచుకోండి', 'कृपया नस्ल (Breed) चुनें')}`;
    }
    if (a.animalAge === '' || Number(a.animalAge) < 0) {
      return `${prefix} ${pick('Please enter Age', 'వయస్సు నమోదు చేయండి', 'कृपया उम्र दर्ज करें')}`;
    }
    if (!a.expectedPrice || Number(a.expectedPrice) <= 0) {
      return `${prefix} ${pick('Please enter Price (₹)', 'ధర (₹) నమోదు చేయండి', 'कृपया कीमत (₹) दर्ज करें')}`;
    }
    if (strict && isCattle && a.animalGender !== 'MALE') {
      const needsMilking = a.cattleStage === 'MILKING' || a.cattleStage === 'BOTH';
      const needsPreg = a.cattleStage === 'PREGNANT' || a.cattleStage === 'BOTH';
      const hasMilk = a.milkCapacityLiters !== '' && Number(a.milkCapacityLiters) > 0;
      const hasPreg = a.pregnancyMonths !== '' && Number(a.pregnancyMonths) >= 0;
      if ((needsMilking && !hasMilk) || (needsPreg && !hasPreg)) {
        return `${prefix} ${pick(
          'For Female Cow/Buffalo, please enter Milk Yield (L/day) and/or Months Pregnant',
          'ఆవు/గేదెకు పాలు ఇచ్చే సామర్థ్యం (L/day) లేదా చూడి నెలలు నమోదు చేయండి',
          'मादा गाय/भैंस के लिए दूध उत्पादन (लीटर/दिन) और/या गाभिन माह दर्ज करें'
        )}`;
      }
      if (a.calvingNumber === '') {
        return `${prefix} ${pick('Please select Lactation / Calving details', 'ఈత సంఖ్య ఎంచుకోండి', 'कृपया ब्यात विवरण चुनें')}`;
      }
    }
    return null;
  };

  const handleNextToStep2 = () => {
    setError('');
    for (let i = 0; i < animals.length; i++) {
      const errMsg = validateAnimal(animals[i], i + 1, true);
      if (errMsg) {
        setActiveIdx(i);
        setError(errMsg);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    setStep(2);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (overrideStatus) => {
    setError('');
    if (!livestockCat) return;

    const listingStatus = overrideStatus || (shared.publishNow ? 'ACTIVE' : 'DRAFT');
    const isDraft = listingStatus === 'DRAFT';

    if (!isDraft) {
      if (!shared.districtId || !shared.mandalId || !shared.villageId) {
        setError(
          pick(
            'Please select District, Mandal, and Village',
            'దయచేసి జిల్లా, మండలం మరియు గ్రామం ఎంచుకోండి',
            'कृपया जिला, मंडल और गाँव चुनें'
          )
        );
        return;
      }
      if (!shared.pickupAddress.trim()) {
        setError(
          pick(
            'Please enter Pickup Location / Farm Address',
            'దయచేసి పికప్ లొకేషన్ / ఫారమ్ చిరునామా నమోదు చేయండి',
            'कृपया पिकअप स्थान / फ़ार्म का पता दर्ज करें'
          )
        );
        return;
      }
    }

    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      if (!isDraft) {
        const errMsg = validateAnimal(a, i + 1, true);
        if (errMsg) {
          setActiveIdx(i);
          setStep(1);
          setError(errMsg);
          return;
        }
      } else if (!a.expectedPrice || Number(a.expectedPrice) <= 0) {
        a.expectedPrice = '1';
      }
    }

    setSubmitting(true);
    try {
      const extraLocationNote = [
        shared.pickupAddress ? `Pickup: ${shared.pickupAddress.trim()}` : '',
        shared.preferredContactTime ? `Contact Time: ${shared.preferredContactTime}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const items = animals.map((a) => {
        const prod = livestockProducts.find((p) => String(p.product_id) === String(a.productId));
        const isCattle = prod?.product_code === 'DAIRY_COW' || prod?.product_code === 'BUFFALO';
        const milkVal =
          isCattle && a.animalGender !== 'MALE' && (a.cattleStage === 'MILKING' || a.cattleStage === 'BOTH') && a.milkCapacityLiters !== ''
            ? Number(a.milkCapacityLiters)
            : null;
        const pregVal =
          isCattle && a.animalGender !== 'MALE' && (a.cattleStage === 'PREGNANT' || a.cattleStage === 'BOTH') && a.pregnancyMonths !== ''
            ? Number(a.pregnancyMonths)
            : null;
        const calvVal = isCattle && a.animalGender !== 'MALE' && a.calvingNumber !== '' ? Number(a.calvingNumber) : null;

        const combinedHealthNotes = [a.healthNotes.trim(), extraLocationNote].filter(Boolean).join(' • ');

        return {
          productId: a.isOtherProduct ? null : Number(a.productId),
          customProductName: a.isOtherProduct ? a.customProductName.trim() : null,
          varietyId: a.isOtherVariety || !a.varietyId ? null : Number(a.varietyId),
          customVarietyText: a.isOtherVariety ? a.customVarietyText.trim() : null,
          milkCapacityLiters: milkVal,
          pregnancyMonths: pregVal,
          calvingNumber: calvVal,
          purposeOfSale: a.purposeOfSale,
          animalAge: a.animalAge !== '' ? Number(a.animalAge) : null,
          animalAgeUnit: a.animalAgeUnit,
          animalGender: a.animalGender,
          priceNegotiable: Boolean(a.priceNegotiable),
          vaccinationStatus: a.vaccinationTags.join(', ') || null,
          healthNotes: combinedHealthNotes || null,
          videoUrl: a.videoUrl || null,
          totalQuantity: Number(a.totalQuantity || 1),
          unitId: Number(a.unitId),
          expectedPrice: Number(a.expectedPrice || 1),
          priceUnitId: Number(a.priceUnitId || a.unitId),
          descriptionText: a.descriptionText.trim() || null,
          imageUrls: a.imageUrls,
        };
      });

      await apiRequest('/listings/batch', {
        method: 'POST',
        body: {
          categoryId: Number(livestockCat.category_id),
          harvestStatus: 'READY_FOR_HARVEST',
          expectedHarvestDate: shared.expectedHarvestDate,
          gradeId: Number(shared.gradeId || grades[0]?.grade_id || 1),
          deliveryOption: shared.deliveryOption,
          districtId: shared.districtId ? Number(shared.districtId) : undefined,
          mandalId: shared.mandalId ? Number(shared.mandalId) : undefined,
          villageId: shared.villageId ? Number(shared.villageId) : undefined,
          latitude: Number(shared.latitude),
          longitude: Number(shared.longitude),
          listingStatus,
          items,
        },
      });
      navigate('/farmer/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!current) {
    return <div className="container" style={{ padding: 32 }}>{pick('Loading...', 'లోడ్ అవుతోంది...', 'लोड हो रहा है...')}</div>;
  }

  const formatCustomAnimalLabel = (name) => {
    const preset = PRESET_ANIMAL_LABELS[name];
    return preset ? pick(preset.en, preset.te, preset.hi) : name;
  };

  const selectedProduct = livestockProducts.find((p) => String(p.product_id) === String(current.productId));
  const isCattle = selectedProduct?.product_code === 'DAIRY_COW' || selectedProduct?.product_code === 'BUFFALO';
  const currentVarieties = current.productId
    ? varieties.filter((v) => String(v.product_id) === String(current.productId))
    : [];
  const livestockUnits = units.filter((u) => ['HEAD', 'PAIR', 'BIRD'].includes(u.unit_code));
  const unitOptions = livestockUnits.length > 0 ? livestockUnits : units;
  const filteredMandals = mandals.filter((m) => String(m.district_id) === String(shared.districtId));
  const filteredVillages = villages.filter((v) => String(v.mandal_id) === String(shared.mandalId));

  const stepsMeta = [
    { num: 1, label: pick('Livestock Details', 'పశువు వివరాలు', 'पशु विवरण') },
    { num: 2, label: pick('Photos, Location & Publish', 'ఫోటోలు, లొకేషన్ & ప్రచురణ', 'फ़ोटो, लोकेशन और प्रकाशन') },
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
    fontSize: '0.92rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  });

  return (
    <div className="container" style={{ padding: '16px 16px 40px' }}>
      {/* Top Header */}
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
              background: '#fef3c7',
              border: '1px solid #fde68a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              flexShrink: 0,
            }}
          >
            {getAnimalEmoji(selectedProduct?.product_code)}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#111827' }}>
              {pick('List Your Livestock for Sale', 'అమ్మకానికి మీ పశువులను నమోదు చేయండి', 'बिक्री के लिए अपने पशु दर्ज करें')}
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '0.92rem', color: '#4b5563' }}>
              {pick(
                'Add details about your animal, set price and receive enquiries from interested buyers.',
                'మీ జంతువు వివరాలను నమోదు చేసి ధర నిర్ణయించండి మరియు కొనుగోలుదారుల విచారణలు పొందండి.',
                'अपने पशु का विवरण जोड़ें, कीमत तय करें और इच्छुक खरीदारों से पूछताछ प्राप्त करें।'
              )}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {animals.length > 1 &&
            animals.map((a, idx) => (
              <div key={a.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`btn ${activeIdx === idx ? 'btn-primary' : 'btn-outline'}`}
                  style={{ minHeight: 36, padding: '4px 12px', fontSize: '0.84rem', borderRadius: 999 }}
                >
                  #{idx + 1} {a.expectedPrice ? `₹${Number(a.expectedPrice).toLocaleString('en-IN')}` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => removeAnimal(idx)}
                  title={pick('Remove animal', 'జంతువును తొలగించండి', 'पशु हटाएं')}
                  style={{
                    border: 'none',
                    background: '#fee2e2',
                    color: '#b91c1c',
                    borderRadius: 999,
                    width: 24,
                    height: 24,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          <button
            type="button"
            onClick={addAnotherAnimal}
            className="btn btn-secondary"
            style={{ minHeight: 38, padding: '5px 12px', fontSize: '0.84rem', borderRadius: 999 }}
          >
            <PlusCircle size={15} />
            <span>{pick('Add Another Animal', '+ మరొక జంతువు', '+ एक और पशु जोड़ें')}</span>
          </button>
        </div>
      </div>

      {/* Horizontal 2-Step Progress Stepper */}
      <div
        className="card"
        style={{
          padding: '14px 24px',
          marginBottom: 16,
          background: '#f8faf8',
          borderRadius: 16,
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, maxWidth: 720, margin: '0 auto', alignItems: 'center' }}>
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

      {/* Multiple Animal Listings Batch Bar (always visible so farmer can add/manage 1 or many independent animals) */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          marginBottom: 14,
          borderRadius: 14,
          background: '#ffffff',
          borderColor: animals.length > 1 ? '#86efac' : 'var(--border-subtle)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: animals.length > 0 ? 10 : 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: '0.96rem', color: '#14532d' }}>
              🐄 {pick(`Animals in This Listing (${animals.length})`, `జంతువుల జాబితా (${animals.length})`, `इस लिस्टिंग में पशु (${animals.length})`)}
            </strong>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              {pick(
                'Add separate breed, quantity, photos & price for each animal or breed',
                'ప్రతి జంతువుకు వేర్వేరు జాతి, ధర & ఫోటోలు జోడించండి',
                'प्रत्येक पशु या नस्ल के लिए अलग नस्ल, संख्या, फ़ोटो और कीमत जोड़ें'
              )}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={duplicateCurrentAnimal}
              className="btn btn-outline"
              style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
            >
              <Copy size={14} />
              <span>{pick('Duplicate Current', 'ప్రస్తుత జంతువును కాపీ చేయండి', 'वर्तमान की कॉपी बनाएं')}</span>
            </button>
            <button
              type="button"
              onClick={addAnotherAnimal}
              className="btn btn-secondary"
              style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem', borderRadius: 999 }}
            >
              <PlusCircle size={14} />
              <span>{pick('Add Another Animal', '+ మరొక జంతువు జోడించండి', '+ एक और पशु जोड़ें')}</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 2 }}>
          {animals.map((a, idx) => {
            const p = livestockProducts.find((item) => String(item.product_id) === String(a.productId));
            const v = varieties.find((item) => String(item.variety_id) === String(a.varietyId));
            const isSel = activeIdx === idx;
            const animalLabel = a.isOtherProduct
              ? formatCustomAnimalLabel(a.customProductName) || pick('Other', 'ఇతర', 'अन्य')
              : pickName(p?.product_name_en, p?.product_name_te) || pick('Animal', 'జంతువు', 'पशु');
            const breedLabel = a.isOtherVariety
              ? a.customVarietyText || ''
              : pickName(v?.variety_name_en, v?.variety_name_te) || '';
            return (
              <div
                key={a.key}
                onClick={() => setActiveIdx(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveIdx(idx);
                }}
                style={{
                  minWidth: 196,
                  maxWidth: 230,
                  flexShrink: 0,
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: isSel ? '2px solid #15803d' : '1px solid #dbe2dd',
                  background: isSel ? '#ecfdf5' : '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {getAnimalEmoji(p?.product_code)} #{idx + 1} {animalLabel}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {breedLabel || pick('Select breed', 'జాతి ఎంచుకోండి', 'नस्ल चुनें')} • {a.totalQuantity || 1} {pick('Qty', 'సంఖ్య', 'संख्या')}
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: a.expectedPrice ? '#15803d' : '#b45309', marginTop: 2 }}>
                    {a.expectedPrice ? `₹${Number(a.expectedPrice).toLocaleString('en-IN')}` : pick('Set Price', 'ధర నమోదు చేయండి', 'कीमत दर्ज करें')}
                    {a.imageUrls.length > 0 ? ` • 📷 ${a.imageUrls.length}` : ''}
                  </div>
                </div>
                {animals.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAnimal(idx);
                    }}
                    title={pick('Remove listing', 'జాబితాను తొలగించండి', 'लिस्टिंग हटाएं')}
                    style={{
                      border: 'none',
                      background: '#fee2e2',
                      color: '#b91c1c',
                      borderRadius: 999,
                      width: 22,
                      height: 22,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* STEP 1: Livestock Details */}
      {step === 1 && (
        <div className="card" style={{ padding: 24, borderRadius: 16 }}>
          <div
            style={{
              borderLeft: '4px solid #15803d',
              paddingLeft: 10,
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#111827',
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span>
              {pick('Livestock Details', 'పశువు వివరాలు', 'पशु विवरण')}
              {animals.length > 1 ? ` — #${activeIdx + 1}` : ''}
            </span>
            <button
              type="button"
              onClick={duplicateCurrentAnimal}
              style={{
                border: '1px solid var(--green-border)',
                background: 'var(--bg-mint)',
                color: 'var(--green-primary)',
                borderRadius: 999,
                padding: '4px 10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Copy size={13} />
              <span>{pick('Duplicate for Another Price', 'మరొక ధరతో కాపీ', 'दूसरी कीमत के लिए कॉपी करें')}</span>
            </button>
          </div>

          {/* Row 1: Animal Type * | Purpose of Sale * */}
          <div className="grid-2" style={{ gap: 18, marginBottom: 16 }}>
            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Animal Type', 'జంతువు రకం', 'पशु का प्रकार')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                className="input-control"
                value={
                  current.isOtherProduct
                    ? current.customProductName === 'Ox / Bull' || current.customProductName === 'Calf (Heifer / Bull)'
                      ? `__PRESET__:${current.customProductName}`
                      : '__OTHER__'
                    : current.productId
                }
                onChange={(e) => handleAnimalTypeChange(e.target.value)}
              >
                <option value="">{pick('-- Select Animal Type --', '-- జంతువు రకం ఎంచుకోండి --', '-- पशु का प्रकार चुनें --')}</option>
                {livestockProducts.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {getAnimalEmoji(p.product_code)} {pickName(p.product_name_en, p.product_name_te)}
                  </option>
                ))}
                <option value="__PRESET__:Ox / Bull">🐂 {pick('Ox / Bull', 'ఎద్దు (Ox / Bull)', 'बैल / सांड (Ox / Bull)')}</option>
                <option value="__PRESET__:Calf (Heifer / Bull)">🐮 {pick('Calf (Heifer / Bull)', 'దూడ (Calf)', 'बछड़ा / बछिया (Calf)')}</option>
                <option value="__OTHER__">➕ {pick('Other Animal', 'ఇతర జంతువు', 'अन्य पशु')}</option>
              </select>
              {current.isOtherProduct && (
                <input
                  className="input-control"
                  style={{ marginTop: 8 }}
                  placeholder={pick('Enter animal name', 'జంతువు పేరు నమోదు చేయండి', 'पशु का नाम दर्ज करें')}
                  value={current.customProductName}
                  onChange={(e) => updateCurrent({ customProductName: e.target.value })}
                />
              )}
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Purpose of Sale', 'అమ్మకం ఉద్దేశ్యం', 'बिक्री का उद्देश्य')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {PURPOSE_OPTIONS.map((opt) => {
                  const active = current.purposeOfSale === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateCurrent({ purposeOfSale: opt.value })}
                      style={radioPillStyle(active)}
                    >
                      <span
                        style={{
                          width: 17,
                          height: 17,
                          borderRadius: 999,
                          border: active ? 'none' : '1.5px solid #94a3b8',
                          background: active ? '#15803d' : '#ffffff',
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {active && <Check size={12} />}
                      </span>
                      <span>{pick(opt.en, opt.te, opt.hi)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Breed * | Age * | Gender * */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.9fr) minmax(0, 1fr)', gap: 16, marginBottom: 16 }}>
            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Breed', 'జాతి (Breed)', 'नस्ल (Breed)')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                className="input-control"
                value={current.isOtherVariety ? '__OTHER__' : current.varietyId}
                onChange={(e) => {
                  if (e.target.value === '__OTHER__') {
                    updateCurrent({ varietyId: '', isOtherVariety: true });
                  } else {
                    updateCurrent({ varietyId: e.target.value, isOtherVariety: false, customVarietyText: '' });
                  }
                }}
              >
                <option value="">{pick('-- Select Breed --', '-- జాతి ఎంచుకోండి --', '-- नस्ल चुनें --')}</option>
                {currentVarieties.map((v) => (
                  <option key={v.variety_id} value={v.variety_id}>
                    {pickName(v.variety_name_en, v.variety_name_te)}
                  </option>
                ))}
                <option value="__OTHER__">➕ {pick('Other Breed', 'ఇతర జాతి', 'अन्य नस्ल')}</option>
              </select>
              {current.isOtherVariety && (
                <input
                  className="input-control"
                  style={{ marginTop: 8 }}
                  placeholder={pick('Type breed name', 'జాతి పేరు నమోదు చేయండి', 'नस्ल का नाम लिखें')}
                  value={current.customVarietyText}
                  onChange={(e) => updateCurrent({ customVarietyText: e.target.value })}
                />
              )}
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Age', 'వయస్సు', 'उम्र')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 8 }}>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  className="input-control"
                  placeholder="4"
                  value={current.animalAge}
                  onChange={(e) => updateCurrent({ animalAge: e.target.value })}
                />
                <select
                  className="input-control"
                  value={current.animalAgeUnit}
                  onChange={(e) => updateCurrent({ animalAgeUnit: e.target.value })}
                >
                  <option value="YEARS">{pick('Years', 'సం॥', 'वर्ष')}</option>
                  <option value="MONTHS">{pick('Months', 'నెలలు', 'महीने')}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Gender', 'లింగం', 'लिंग')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { value: 'FEMALE', en: 'Female', te: 'ఆడ', hi: 'मादा' },
                  { value: 'MALE', en: 'Male', te: 'మగ', hi: 'नर' },
                ].map((g) => {
                  const active = current.animalGender === g.value;
                  return (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => updateCurrent({ animalGender: g.value })}
                      style={{ ...radioPillStyle(active), flex: 1, justifyContent: 'center' }}
                    >
                      <span
                        style={{
                          width: 17,
                          height: 17,
                          borderRadius: 999,
                          border: active ? 'none' : '1.5px solid #94a3b8',
                          background: active ? '#15803d' : '#ffffff',
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {active && <Check size={12} />}
                      </span>
                      <span>{pick(g.en, g.te, g.hi)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 3: Milking / Pregnant / Both + Milk Yield & Pregnancy Inputs + Lactation / Calving Details */}
          {current.animalGender !== 'MALE' && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                {[
                  { id: 'MILKING', en: '🥛 Milking', te: '🥛 పాలు ఇస్తోంది (Milking)', hi: '🥛 दूध देने वाली (Milking)' },
                  { id: 'PREGNANT', en: '🤰 Pregnant', te: '🤰 చూడితో ఉంది (Pregnant)', hi: '🤰 गाभिन (Pregnant)' },
                  { id: 'BOTH', en: '🥛🤰 Milking & Pregnant', te: '🥛🤰 పాలు & చూడి రెండూ', hi: '🥛🤰 दूध वाली और गाभिन दोनों' },
                ].map((opt) => {
                  const active = current.cattleStage === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateCurrent({
                          cattleStage: opt.id,
                          milkCapacityLiters: opt.id === 'PREGNANT' ? '' : current.milkCapacityLiters,
                          pregnancyMonths: opt.id === 'MILKING' ? '' : current.pregnancyMonths,
                        })
                      }
                      style={{
                        padding: '9px 18px',
                        borderRadius: 12,
                        border: active ? '2px solid #15803d' : '1.5px solid #cbd5e1',
                        background: active ? '#15803d' : '#ffffff',
                        color: active ? '#ffffff' : '#111827',
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        cursor: 'pointer',
                        boxShadow: active ? '0 3px 10px rgba(21, 128, 61, 0.2)' : 'none',
                      }}
                    >
                      {pick(opt.en, opt.te, opt.hi)}
                    </button>
                  );
                })}
              </div>

              <div className="grid-2" style={{ gap: 18 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: current.cattleStage === 'BOTH' ? '1fr 1fr' : '1fr',
                    gap: 10,
                  }}
                >
                  {(current.cattleStage === 'MILKING' || current.cattleStage === 'BOTH') && (
                    <div>
                      <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                        {pick('Milk Yield (Litres / Day)', 'పాల దిగుబడి (లీటర్లు / రోజు)', 'दूध उत्पादन (लीटर / दिन)')}
                        {isCattle && <span style={{ color: '#dc2626' }}> *</span>}
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          className="input-control"
                          placeholder="15"
                          value={current.milkCapacityLiters}
                          onChange={(e) => updateCurrent({ milkCapacityLiters: e.target.value })}
                        />
                        <span
                          style={{
                            padding: '10px 12px',
                            borderRadius: 10,
                            border: '1px solid #dbe2dd',
                            background: '#f8fafc',
                            fontWeight: 700,
                            fontSize: '0.86rem',
                            color: '#334155',
                          }}
                        >
                          {pick('Litres / Day', 'లీ/రోజు', 'लीटर / दिन')}
                        </span>
                      </div>
                    </div>
                  )}

                  {(current.cattleStage === 'PREGNANT' || current.cattleStage === 'BOTH') && (
                    <div>
                      <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                        {pick('Months Pregnant (0–12)', 'చూడి నెలలు (0–12)', 'गाभिन माह (0–12)')}
                        {isCattle && <span style={{ color: '#dc2626' }}> *</span>}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="12"
                        className="input-control"
                        placeholder={pick('e.g. 5', 'ఉదా: 5 నెలలు', 'उदा.: 5')}
                        value={current.pregnancyMonths}
                        onChange={(e) => updateCurrent({ pregnancyMonths: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                    {pick('Lactation / Calving Details', 'ఈత / ప్రసవ వివరాలు', 'ब्यात / प्रसव विवरण')}
                    {isCattle && <span style={{ color: '#dc2626' }}> *</span>}
                  </label>
                  <select
                    className="input-control"
                    value={current.calvingNumber}
                    onChange={(e) => updateCurrent({ calvingNumber: e.target.value })}
                  >
                    <option value="">{pick('-- Select Calving / Lactation --', '-- ఈత సంఖ్య ఎంచుకోండి --', '-- ब्यात चुनें --')}</option>
                    {LACTATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {pick(opt.en, opt.te, opt.hi)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Row 4: Price * & Qty | Price Negotiable */}
          <div className="grid-2" style={{ gap: 18, marginBottom: 16, alignItems: 'end' }}>
            <div>
              <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
                {pick('Price', 'ధర (₹)', 'कीमत (₹)')} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.65fr 0.85fr', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: 14,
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
                    style={{ paddingLeft: 30, fontWeight: 700 }}
                    placeholder="85000"
                    value={current.expectedPrice}
                    onChange={(e) => updateCurrent({ expectedPrice: e.target.value })}
                  />
                </div>
                <input
                  type="number"
                  min="1"
                  className="input-control"
                  title={pick('Quantity', 'సంఖ్య', 'संख्या')}
                  placeholder={pick('Qty', 'సంఖ్య', 'संख्या')}
                  value={current.totalQuantity}
                  onChange={(e) => updateCurrent({ totalQuantity: e.target.value })}
                />
                <select
                  className="input-control"
                  value={current.unitId}
                  onChange={(e) => updateCurrent({ unitId: e.target.value, priceUnitId: e.target.value })}
                >
                  {unitOptions.map((u) => (
                    <option key={u.unit_id} value={u.unit_id}>
                      {pickName(u.unit_name_en, u.unit_name_te)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ paddingBottom: 10 }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.96rem',
                  color: '#111827',
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(current.priceNegotiable)}
                  onChange={(e) => updateCurrent({ priceNegotiable: e.target.checked })}
                  style={{ width: 20, height: 20, accentColor: '#15803d', cursor: 'pointer' }}
                />
                <span>{pick('Price Negotiable', 'ధర మాట్లాడుకోవచ్చు (Negotiable)', 'मोलभाव संभव (Negotiable)')}</span>
              </label>
            </div>
          </div>

          {/* Row 5: Description (Optional) */}
          <div>
            <label className="input-label" style={{ display: 'block', marginBottom: 6 }}>
              {pick('Description (Optional)', 'వివరణ (ఐచ్ఛికం)', 'विवरण (वैकल्पिक)')}
            </label>
            <div style={{ position: 'relative' }}>
              <textarea
                rows={3}
                maxLength={500}
                className="input-control"
                style={{ minHeight: 88, paddingBottom: 24, resize: 'vertical' }}
                placeholder={pick(
                  'Healthy HF cow, 4 years old, currently giving 15 litres of milk per day. Vaccinated and well maintained.',
                  'ఉదా: ఆరోగ్యకరమైన HF ఆవు, 4 సంవత్సరాలు, రోజుకు 15 లీటర్ల పాలు ఇస్తుంది. టీకాలు వేయించాము.',
                  'उदा.: स्वस्थ HF गाय, 4 वर्ष उम्र, रोज़ाना 15 लीटर दूध देती है। टीकाकरण पूरा और अच्छी देखभाल।'
                )}
                value={current.descriptionText}
                onChange={(e) => updateCurrent({ descriptionText: e.target.value })}
              />
              <span
                style={{
                  position: 'absolute',
                  right: 12,
                  bottom: 8,
                  fontSize: '0.78rem',
                  color: '#64748b',
                  fontWeight: 600,
                }}
              >
                {current.descriptionText.length} / 500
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
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <button
              type="button"
              onClick={() => handleSave('DRAFT')}
              disabled={submitting}
              className="btn"
              style={{ minHeight: 44, background: '#e5e7eb', color: '#1f2937', borderColor: '#d1d5db' }}
            >
              <Save size={17} />
              <span>{pick('Save as Draft', 'డ్రాఫ్ట్‌గా సేవ్ చేయండి', 'ड्राफ्ट के रूप में सहेजें')}</span>
            </button>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={addAnotherAnimal}
                className="btn btn-secondary"
                style={{ minHeight: 46, padding: '10px 16px' }}
              >
                <PlusCircle size={17} />
                <span>{pick('Add Another Animal', '+ మరొక జంతువు', '+ एक और पशु जोड़ें')}</span>
              </button>
              <button
                type="button"
                onClick={handleNextToStep2}
                className="btn btn-primary"
                style={{ minHeight: 46, padding: '10px 24px', background: '#15803d' }}
              >
                <span>
                  {pick(
                    `Next: Photos & Publish (${animals.length})`,
                    `తదుపరి: ఫోటోలు & ప్రచురణ (${animals.length})`,
                    `अगला: फ़ोटो और प्रकाशन (${animals.length})`
                  )}
                </span>
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Combined Step 3 (Photos & Video) + Step 4 (Location & Publish) + Compact Health Tags */}
      {step === 2 && (
        <div>
          {/* Compact Vaccination & Health Strip */}
          <div
            className="card"
            style={{
              padding: '12px 16px',
              marginBottom: 14,
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              background: '#ffffff',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#14532d' }}>
                💉 {pick('Health & Vaccination:', 'ఆరోగ్యం & టీకాలు:', 'स्वास्थ्य और टीकाकरण:')}
              </span>
              {VACCINATION_TAGS.map((tag) => {
                const active = current.vaccinationTags.includes(tag.value);
                return (
                  <button
                    key={tag.value}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? current.vaccinationTags.filter((t) => t !== tag.value)
                        : [...current.vaccinationTags, tag.value];
                      updateCurrent({ vaccinationTags: next });
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: active ? '1.5px solid #15803d' : '1px solid #cbd5e1',
                      background: active ? '#ecfdf5' : '#f8fafc',
                      color: active ? '#14532d' : '#475569',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? '✓ ' : ''}{pick(tag.en, tag.te, tag.hi)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Side-by-side Photos & Video and Location & Publish */}
          <div className="grid-2" style={{ gap: 16, alignItems: 'stretch' }}>
            {/* LEFT PANEL: Step 3: Photos & Video */}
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
                      {pick('Photos & Video', 'ఫోటోలు & వీడియో', 'फ़ोटो और वीडियो')}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                      {pick(
                        'Upload clear photos and a short video for each animal',
                        'మీ జంతువు స్పష్టమైన ఫోటోలు & చిన్న వీడియోను అప్‌లోడ్ చేయండి',
                        'प्रत्येक पशु की स्पष्ट फ़ोटो और एक छोटा वीडियो अपलोड करें'
                      )}
                    </div>
                  </div>
                </div>

                {animals.length > 1 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                    {animals.map((a, idx) => {
                      const p = livestockProducts.find((item) => String(item.product_id) === String(a.productId));
                      const isSel = activeIdx === idx;
                      return (
                        <button
                          key={a.key}
                          type="button"
                          onClick={() => setActiveIdx(idx)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border: isSel ? '2px solid #15803d' : '1px solid #cbd5e1',
                            background: isSel ? '#ecfdf5' : '#ffffff',
                            color: isSel ? '#14532d' : '#334155',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          {getAnimalEmoji(p?.product_code)} #{idx + 1} (📷 {a.imageUrls.length})
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 3-Column Photo & Video Thumbnail Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: 10,
                    alignItems: 'stretch',
                  }}
                >
                  {current.imageUrls.map((url, pIdx) => (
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
                      <img src={url} alt={pick('Livestock', 'పశువు', 'पशु')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => updateCurrent({ imageUrls: current.imageUrls.filter((_, i) => i !== pIdx) })}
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
                          boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                        }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}

                  {current.videoUrl && (
                    <div
                      style={{
                        position: 'relative',
                        height: 92,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #cbd5e1',
                        background: '#0f172a',
                      }}
                    >
                      <video src={current.videoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }} />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          pointerEvents: 'none',
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 999,
                            background: 'rgba(255,255,255,0.9)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Play size={15} color="#111827" fill="#111827" />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateCurrent({ videoUrl: '' })}
                        aria-label={pick('Remove video', 'వీడియో తొలగించండి', 'वीडियो हटाएं')}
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
                  )}

                  {/* Add More Photos / Video Dashed Tile */}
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
                      {current.uploading
                        ? pick('Uploading...', 'అప్‌లోడ్ అవుతోంది...', 'अपलोड हो रहा है...')
                        : pick('Add More Photos / Video', 'ఫోటోలు / వీడియో జోడించండి', 'फ़ोटो / वीडियो जोड़ें')}
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime"
                      multiple
                      style={{ display: 'none' }}
                      onChange={(e) => handleMixedMediaUpload(activeIdx, e.target.files)}
                    />
                  </label>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: '0.78rem',
                      color: '#64748b',
                      fontWeight: 600,
                      lineHeight: 1.35,
                      paddingLeft: 4,
                    }}
                  >
                    {pick(
                      'Upload up to 5 photos and 1 video (Max 50 MB each)',
                      '5 ఫోటోలు & 1 వీడియో వరకు (ఒక్కొక్కటి 50 MB)',
                      'अधिकतम 5 फ़ोटो और 1 वीडियो अपलोड करें (प्रत्येक अधिकतम 50 MB)'
                    )}
                  </div>
                </div>
              </div>

              {/* Green Photo Tips Box */}
              <div
                style={{
                  marginTop: 14,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                  border: '1px solid #bbf7d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '0.92rem', color: '#14532d', marginBottom: 6 }}>
                    <Lightbulb size={16} color="#eab308" fill="#fde047" />
                    <span>{pick('Photo Tips', 'ఫోటో సూచనలు', 'फ़ोटो सुझाव')}</span>
                  </div>
                  <div style={{ display: 'grid', gap: 4, fontSize: '0.8rem', color: '#1f2937', fontWeight: 600 }}>
                    <div>✅ {pick('Use clear and recent photos.', 'స్పష్టమైన మరియు తాజా ఫోటోలు ఉపయోగించండి.', 'स्पष्ट और हाल की फ़ोटो का उपयोग करें।')}</div>
                    <div>✅ {pick('Capture full body, front and side views.', 'పూర్తి శరీరం, ముందు & పక్క వీక్షణలు తీయండి.', 'पूरे शरीर, सामने और साइड के दृश्य लें।')}</div>
                    <div>✅ {pick('You can also add a short video (optional).', 'మీరు చిన్న వీడియోను కూడా జత చేయవచ్చు (ఐచ్ఛికం).', 'आप एक छोटा वीडियो भी जोड़ सकते हैं (वैकल्पिक)।')}</div>
                  </div>
                </div>
                <img
                  src="/crops/prod-cow.svg"
                  alt={pick('Photo guide', 'ఫోటో మార్గదర్శి', 'फ़ोटो गाइड')}
                  style={{ width: 68, height: 54, objectFit: 'contain', borderRadius: 8, background: '#fff', padding: 4, border: '1px solid #bbf7d0', flexShrink: 0 }}
                />
              </div>
            </div>

            {/* RIGHT PANEL: Step 4: Location & Publish */}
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
                        'Add location, contact details and publish your listing.',
                        'లొకేషన్, సంప్రదింపు వివరాలు చేర్చి మీ జాబితాను ప్రచురించండి.',
                        'स्थान और संपर्क विवरण जोड़ें तथा अपनी लिस्टिंग प्रकाशित करें।'
                      )}
                    </div>
                  </div>
                </div>

                {/* State * | District * */}
                <div className="grid-2" style={{ gap: 10, marginBottom: 10 }}>
                  <div>
                    <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                      {pick('State', 'రాష్ట్రం', 'राज्य')} <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <select
                      className="input-control"
                      style={{ minHeight: 42, fontSize: '0.92rem' }}
                      value={shared.stateName}
                      onChange={(e) => setShared({ ...shared, stateName: e.target.value })}
                    >
                      <option value="Andhra Pradesh">{pick('Andhra Pradesh', 'ఆంధ్రప్రదేశ్', 'आंध्र प्रदेश')}</option>
                      <option value="Telangana">{pick('Telangana', 'తెలంగాణ', 'तेलंगाना')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                      {pick('District', 'జిల్లా', 'जिला')} <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <select
                      className="input-control"
                      style={{ minHeight: 42, fontSize: '0.92rem' }}
                      value={shared.districtId}
                      onChange={(e) => {
                        const nextDist = e.target.value;
                        const nextMandals = mandals.filter((m) => String(m.district_id) === String(nextDist));
                        const nextMandalId = nextMandals[0]?.mandal_id ? String(nextMandals[0].mandal_id) : '';
                        const nextVillages = villages.filter((v) => String(v.mandal_id) === String(nextMandalId));
                        setShared({
                          ...shared,
                          districtId: nextDist,
                          mandalId: nextMandalId,
                          villageId: nextVillages[0]?.village_id ? String(nextVillages[0].village_id) : '',
                        });
                      }}
                    >
                      {districts.map((d) => (
                        <option key={d.district_id} value={d.district_id}>
                          {pickName(d.district_name_en, d.district_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Mandal * | Village * */}
                <div className="grid-2" style={{ gap: 10, marginBottom: 10 }}>
                  <div>
                    <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                      {pick('Mandal', 'మండలం', 'मंडल')} <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <select
                      className="input-control"
                      style={{ minHeight: 42, fontSize: '0.92rem' }}
                      value={shared.mandalId}
                      onChange={(e) => {
                        const nextMandalId = e.target.value;
                        const nextVillages = villages.filter((v) => String(v.mandal_id) === String(nextMandalId));
                        setShared({
                          ...shared,
                          mandalId: nextMandalId,
                          villageId: nextVillages[0]?.village_id ? String(nextVillages[0].village_id) : '',
                        });
                      }}
                    >
                      <option value="">{pick('-- Select --', '-- ఎంచుకోండి --', '-- चुनें --')}</option>
                      {filteredMandals.map((m) => (
                        <option key={m.mandal_id} value={m.mandal_id}>
                          {pickName(m.mandal_name_en, m.mandal_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                      {pick('Village', 'గ్రామం', 'गाँव')} <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <select
                      className="input-control"
                      style={{ minHeight: 42, fontSize: '0.92rem' }}
                      value={shared.villageId}
                      onChange={(e) => {
                        const vObj = villages.find((v) => String(v.village_id) === String(e.target.value));
                        setShared({
                          ...shared,
                          villageId: e.target.value,
                          latitude: vObj?.latitude || shared.latitude,
                          longitude: vObj?.longitude || shared.longitude,
                        });
                      }}
                    >
                      <option value="">{pick('-- Select --', '-- ఎంచుకోండి --', '-- चुनें --')}</option>
                      {filteredVillages.map((v) => (
                        <option key={v.village_id} value={v.village_id}>
                          {pickName(v.village_name_en, v.village_name_te)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Pickup Location / Farm Address * */}
                <div style={{ marginBottom: 10 }}>
                  <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                    {pick('Pickup Location / Farm Address', 'పికప్ లొకేషన్ / ఫారమ్ చిరునామా', 'पिकअप स्थान / फ़ार्म का पता')} <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={16} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      className="input-control"
                      style={{ minHeight: 42, paddingLeft: 36, fontSize: '0.92rem' }}
                      placeholder={pick(
                        'Near Village Landmark / Farm Address',
                        'ఉదా: ప్రధాన రహదారి దగ్గర, గ్రామం',
                        'उदा.: मुख्य सड़क के पास, गाँव / फ़ार्म का पता'
                      )}
                      value={shared.pickupAddress}
                      onChange={(e) => setShared({ ...shared, pickupAddress: e.target.value })}
                    />
                  </div>
                </div>

                {/* Contact Number * | Preferred Contact Time */}
                <div className="grid-2" style={{ gap: 10, marginBottom: 12 }}>
                  <div>
                    <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                      {pick('Contact Number', 'సంప్రదింపు నంబర్', 'संपर्क नंबर')} <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={15} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        className="input-control"
                        style={{ minHeight: 42, paddingLeft: 34, fontSize: '0.92rem' }}
                        value={shared.contactNumber}
                        onChange={(e) => setShared({ ...shared, contactNumber: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="input-label" style={{ display: 'block', marginBottom: 4, fontSize: '0.85rem' }}>
                      {pick('Preferred Contact Time', 'సంప్రదించడానికి అనుకూల సమయం', 'संपर्क करने का उपयुक्त समय')}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Clock size={15} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        className="input-control"
                        style={{ minHeight: 42, paddingLeft: 34, fontSize: '0.9rem' }}
                        value={shared.preferredContactTime}
                        onChange={(e) => setShared({ ...shared, preferredContactTime: e.target.value })}
                      >
                        {CONTACT_TIME_OPTIONS.map((tOpt) => (
                          <option key={tOpt.value} value={tOpt.value}>
                            {pick(tOpt.en, tOpt.te, tOpt.hi)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {animals.length > 1 && (
                <div
                  style={{
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: 10,
                    padding: '8px 12px',
                    marginBottom: 10,
                    fontSize: '0.82rem',
                    color: '#14532d',
                  }}
                >
                  <strong>
                    {pick(
                      `Publishing ${animals.length} independent animal listings:`,
                      `${animals.length} వేర్వేరు జాబితాలు ప్రచురించబడుతున్నాయి:`,
                      `${animals.length} अलग पशु लिस्टिंग प्रकाशित की जा रही हैं:`
                    )}
                  </strong>
                  <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {animals.map((a, idx) => {
                      const p = livestockProducts.find((item) => String(item.product_id) === String(a.productId));
                      return (
                        <span key={a.key} className="badge badge-green" style={{ fontSize: '0.74rem' }}>
                          #{idx + 1} {a.isOtherProduct ? formatCustomAnimalLabel(a.customProductName) : pickName(p?.product_name_en, p?.product_name_te)} • ₹{Number(a.expectedPrice || 0).toLocaleString('en-IN')}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Publish Now Toggle Switch */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  paddingTop: 8,
                  borderTop: '1px solid #f1f5f9',
                }}
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={shared.publishNow}
                  onClick={() => setShared((prev) => ({ ...prev, publishNow: !prev.publishNow }))}
                  style={{
                    width: 46,
                    height: 25,
                    borderRadius: 999,
                    border: 'none',
                    background: shared.publishNow ? '#15803d' : '#cbd5e1',
                    padding: 2,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: shared.publishNow ? 'flex-end' : 'flex-start',
                    transition: 'background-color 0.2s ease',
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

          {/* Step 2 Bottom Footer */}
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
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStep(1)}
                style={{ minHeight: 44, background: '#ffffff' }}
              >
                <ArrowLeft size={17} />
                <span>{pick('Back', 'వెనుకకు', 'पीछे')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSave('DRAFT')}
                disabled={submitting}
                className="btn"
                style={{ minHeight: 44, background: '#e5e7eb', color: '#1f2937', borderColor: '#d1d5db' }}
              >
                <Save size={17} />
                <span>{pick('Save as Draft', 'డ్రాఫ్ట్‌గా సేవ్ చేయండి', 'ड्राफ्ट के रूप में सहेजें')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSave()}
              disabled={submitting}
              className="btn btn-primary"
              style={{ minHeight: 46, padding: '10px 26px', background: '#15803d' }}
            >
              <Rocket size={18} />
              <span>
                {submitting
                  ? pick('Publishing...', 'ప్రచురించబడుతోంది...', 'प्रकाशित हो रहा है...')
                  : shared.publishNow
                  ? animals.length > 1
                    ? pick(
                        `Publish All (${animals.length}) Listings`,
                        `అన్నీ ప్రచురించండి (${animals.length})`,
                        `सभी लिस्टिंग प्रकाशित करें (${animals.length})`
                      )
                    : pick('Publish Listing', 'జాబితాను ప్రచురించండి', 'लिस्टिंग प्रकाशित करें')
                  : pick('Save Listing', 'డ్రాఫ్ట్ సేవ్ చేయండి', 'लिस्टिंग सहेजें')}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
