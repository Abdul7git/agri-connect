import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  Fuel,
  IndianRupee,
  MapPin,
  PlusCircle,
  Rocket,
  Save,
  ShieldCheck,
  Tractor,
  Trash2,
  Truck,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompress';
import MapLocationPicker from '../../components/MapLocationPicker';

const STEPS = [
  { id: 1, titleEn: 'Equipment Details & Pricing', titleTe: 'యంత్ర వివరాలు & అద్దె ధరలు' },
  { id: 2, titleEn: 'Photos, Location & Publish', titleTe: 'ఫోటోలు, ప్రాంతం & ప్రచురణ' },
];

const DEFAULT_TIME_SLOTS = ['06:00-12:00', '12:00-18:00', '18:00-22:00', '06:00-18:00'];

function createInitialForm(districts = []) {
  const today = new Date().toISOString().slice(0, 10);
  const plus60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  return {
    categoryId: '',
    equipmentName: '',
    brand: '',
    model: '',
    manufacturingYear: String(new Date().getFullYear() - 1),
    capacityHp: '',
    conditionStatus: 'GOOD',
    registrationNumber: '',
    descriptionText: '',

    ratePerHour: '',
    ratePerDay: '',
    ratePerAcre: '',
    ratePerOperation: '',
    primaryPricingUnit: 'HOUR',
    minRentalDuration: '1',
    minDurationUnit: 'HOUR',
    securityDeposit: '1000',
    operatorCharge: '150',
    operatorAvailable: true,
    transportCharge: '300',
    deliveryAvailable: true,
    fuelPolicy: 'EXCLUDED',
    priceNegotiable: true,

    stateName: 'Andhra Pradesh',
    districtId: districts[0]?.district_id ? String(districts[0].district_id) : '',
    mandalId: '',
    villageId: '',
    pickupAddress: '',
    latitude: 16.3067,
    longitude: 80.4365,
    serviceRadiusKm: '25',
    availableFromDate: today,
    availableToDate: plus60,
    availableTimeSlots: ['06:00-12:00', '12:00-18:00'],
    blockedDates: [],
  };
}

export default function ListEquipmentWizardPage() {
  const { id: editId } = useParams();
  const isEditMode = Boolean(editId);
  const { lang } = useLanguage();
  const { user, farmerProfile } = useAuth();
  const { districts, mandals, villages } = useMasterData();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(() => createInitialForm(districts));

  // New files queued for upload + existing saved media when editing
  const [photos, setPhotos] = useState([]); // [{ file, preview }]
  const [videos, setVideos] = useState([]);
  const [ownershipProof, setOwnershipProof] = useState([]);
  const [registrationDocs, setRegistrationDocs] = useState([]);
  const [insuranceDocs, setInsuranceDocs] = useState([]);
  const [existingMedia, setExistingMedia] = useState([]);
  const [removeMediaIds, setRemoveMediaIds] = useState([]);

  // Estimator preview state in Step 2
  const [simDuration, setSimDuration] = useState(4);
  const [simOperator, setSimOperator] = useState(true);
  const [simTransport, setSimTransport] = useState(true);

  const [newBlockDate, setNewBlockDate] = useState('');
  const [customSlot, setCustomSlot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [publishedResult, setPublishedResult] = useState(null);

  useEffect(() => {
    apiRequest('/equipment-rental/categories')
      .then((d) => {
        const list = d.categories || [];
        setCategories(list);
        if (list.length > 0 && !form.categoryId) {
          setForm((prev) => ({ ...prev, categoryId: String(list[0].category_id) }));
        }
      })
      .catch(() => {});
  }, []);

  // Pre-fill owner location from farmer profile or first district
  useEffect(() => {
    if (isEditMode) return;
    if (farmerProfile && !form.mandalId) {
      setForm((prev) => ({
        ...prev,
        districtId: String(farmerProfile.district_id || prev.districtId),
        mandalId: String(farmerProfile.mandal_id || prev.mandalId),
        villageId: String(farmerProfile.village_id || prev.villageId),
        pickupAddress: prev.pickupAddress || farmerProfile.village_name_en || '',
      }));
    } else if (districts.length > 0 && !form.districtId) {
      setForm((prev) => ({ ...prev, districtId: String(districts[0].district_id) }));
    }
  }, [farmerProfile, districts, isEditMode]);

  // Load existing equipment when editing
  useEffect(() => {
    if (!editId) return;
    apiRequest(`/equipment-rental/listings/${editId}`)
      .then((d) => {
        const eq = d.equipment;
        if (!eq) return;
        setForm({
          categoryId: String(eq.category_id),
          equipmentName: eq.equipment_name || '',
          brand: eq.brand || '',
          model: eq.model || '',
          manufacturingYear: eq.manufacturing_year ? String(eq.manufacturing_year) : '',
          capacityHp: eq.capacity_hp || '',
          conditionStatus: eq.condition_status || 'GOOD',
          registrationNumber: eq.registration_number || '',
          descriptionText: eq.description_text || '',
          ratePerHour: eq.rate_per_hour ? String(eq.rate_per_hour) : '',
          ratePerDay: eq.rate_per_day ? String(eq.rate_per_day) : '',
          ratePerAcre: eq.rate_per_acre ? String(eq.rate_per_acre) : '',
          ratePerOperation: eq.rate_per_operation ? String(eq.rate_per_operation) : '',
          primaryPricingUnit: eq.primary_pricing_unit || 'HOUR',
          minRentalDuration: String(eq.min_rental_duration || 1),
          minDurationUnit: eq.min_duration_unit || 'HOUR',
          securityDeposit: String(eq.security_deposit ?? 0),
          operatorCharge: String(eq.operator_charge ?? 0),
          operatorAvailable: Number(eq.operator_available) === 1,
          transportCharge: String(eq.transport_charge ?? 0),
          deliveryAvailable: Number(eq.delivery_available) === 1,
          fuelPolicy: eq.fuel_policy || 'EXCLUDED',
          priceNegotiable: Number(eq.price_negotiable) === 1,
          stateName: eq.state_name || 'Andhra Pradesh',
          districtId: String(eq.district_id),
          mandalId: String(eq.mandal_id),
          villageId: eq.village_id ? String(eq.village_id) : '',
          pickupAddress: eq.pickup_address || '',
          latitude: eq.latitude || 16.3067,
          longitude: eq.longitude || 80.4365,
          serviceRadiusKm: String(eq.service_radius_km || 25),
          availableFromDate: eq.available_from_date || '',
          availableToDate: eq.available_to_date || '',
          availableTimeSlots: Array.isArray(eq.available_time_slots) ? eq.available_time_slots : ['06:00-12:00'],
          blockedDates: Array.isArray(eq.blocked_dates) ? eq.blocked_dates : [],
        });
        setExistingMedia(eq.media || []);
      })
      .catch((e) => setError(e.message));
  }, [editId]);

  const filteredMandals = useMemo(
    () => mandals.filter((m) => String(m.district_id) === String(form.districtId)),
    [mandals, form.districtId]
  );
  const filteredVillages = useMemo(
    () => villages.filter((v) => String(v.mandal_id) === String(form.mandalId)),
    [villages, form.mandalId]
  );

  useEffect(() => {
    if (filteredMandals.length > 0 && !filteredMandals.some((m) => String(m.mandal_id) === String(form.mandalId))) {
      setForm((prev) => ({ ...prev, mandalId: String(filteredMandals[0].mandal_id), villageId: '' }));
    }
  }, [form.districtId, filteredMandals]);

  useEffect(() => {
    if (filteredVillages.length > 0 && !filteredVillages.some((v) => String(v.village_id) === String(form.villageId))) {
      const firstV = filteredVillages[0];
      setForm((prev) => ({
        ...prev,
        villageId: String(firstV.village_id),
        latitude: firstV.latitude || prev.latitude,
        longitude: firstV.longitude || prev.longitude,
      }));
    }
  }, [form.mandalId, filteredVillages]);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const estimatedPricing = useMemo(() => {
    const unit = form.primaryPricingUnit || 'HOUR';
    const rateMap = {
      HOUR: Number(form.ratePerHour || 0),
      DAY: Number(form.ratePerDay || 0),
      ACRE: Number(form.ratePerAcre || 0),
      OPERATION: Number(form.ratePerOperation || 0),
    };
    const rate = rateMap[unit] || rateMap.HOUR || rateMap.DAY || rateMap.ACRE || rateMap.OPERATION || 0;
    const dur = Math.max(1, Number(simDuration || 1));
    const base = rate * dur;
    const op = simOperator && form.operatorAvailable
      ? (unit === 'HOUR' ? Number(form.operatorCharge || 0) * dur : Number(form.operatorCharge || 0))
      : 0;
    const tr = simTransport && form.deliveryAvailable ? Number(form.transportCharge || 0) : 0;
    const rentalTotal = base + op + tr;
    const deposit = Number(form.securityDeposit || 0);
    return { unit, rate, base, op, tr, rentalTotal, deposit, grandTotal: rentalTotal + deposit };
  }, [form, simDuration, simOperator, simTransport]);

  const handleImagePick = async (e, setter, maxCount = 6, isImageOnly = true) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const processed = [];
    for (const f of files.slice(0, maxCount)) {
      if (isImageOnly && f.type.startsWith('image/')) {
        const compressed = await compressImageFile(f).catch(() => f);
        processed.push({ file: compressed, preview: URL.createObjectURL(compressed), name: f.name, mime: compressed.type });
      } else {
        processed.push({ file: f, preview: URL.createObjectURL(f), name: f.name, mime: f.type });
      }
    }
    setter((prev) => [...prev, ...processed].slice(0, maxCount));
    e.target.value = '';
  };

  const handleReplaceFile = async (e, idx, setter, isImage = true) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const finalFile = isImage && f.type.startsWith('image/') ? await compressImageFile(f).catch(() => f) : f;
    setter((prev) =>
      prev.map((item, i) => (i === idx ? { file: finalFile, preview: URL.createObjectURL(finalFile), name: f.name, mime: finalFile.type } : item))
    );
    e.target.value = '';
  };

  const toggleTimeSlot = (slot) => {
    setForm((prev) => {
      const exists = prev.availableTimeSlots.includes(slot);
      return {
        ...prev,
        availableTimeSlots: exists
          ? prev.availableTimeSlots.filter((s) => s !== slot)
          : [...prev.availableTimeSlots, slot],
      };
    });
  };

  const addBlockedDate = () => {
    if (!newBlockDate) return;
    if (!form.blockedDates.includes(newBlockDate)) {
      setField('blockedDates', [...form.blockedDates, newBlockDate].sort());
    }
    setNewBlockDate('');
  };

  const validateStep = (targetStep) => {
    setError('');
    if (targetStep >= 1) {
      if (!form.categoryId || !form.equipmentName.trim() || !form.brand.trim() || !form.model.trim() || !form.capacityHp.trim() || !form.descriptionText.trim()) {
        setError(lang === 'te' ? 'దయచేసి యంత్రం పేరు, బ్రాండ్, మోడల్, సామర్థ్యం మరియు వివరణ నమోదు చేయండి.' : 'Please complete Equipment Category, Name, Brand, Model, Horsepower/Capacity, and Description.');
        return false;
      }
      if (!form.ratePerHour && !form.ratePerDay && !form.ratePerAcre && !form.ratePerOperation) {
        setError(lang === 'te' ? 'కనీసం ఒక అద్దె ధర (గంట/రోజు/ఎకరం/పని) నమోదు చేయండి.' : 'Please enter at least one rental rate (Per Hour, Per Day, Per Acre, or Per Operation).');
        return false;
      }
    }
    if (targetStep >= 2) {
      if (!form.districtId || !form.mandalId || !form.pickupAddress.trim()) {
        setError(lang === 'te' ? 'జిల్లా, మండలం మరియు పికప్ చిరునామా తప్పనిసరి.' : 'District, Mandal, and Pickup Address are required.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(1)) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const submitListing = async (saveAsDraft) => {
    if (!saveAsDraft && !validateStep(2)) return;
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('categoryId', form.categoryId);
      fd.append('equipmentName', form.equipmentName.trim());
      fd.append('brand', form.brand.trim());
      fd.append('model', form.model.trim());
      fd.append('manufacturingYear', form.manufacturingYear || '');
      fd.append('capacityHp', form.capacityHp.trim());
      fd.append('conditionStatus', form.conditionStatus);
      fd.append('registrationNumber', form.registrationNumber.trim());
      fd.append('descriptionText', form.descriptionText.trim());

      fd.append('ratePerHour', form.ratePerHour || '');
      fd.append('ratePerDay', form.ratePerDay || '');
      fd.append('ratePerAcre', form.ratePerAcre || '');
      fd.append('ratePerOperation', form.ratePerOperation || '');
      fd.append('primaryPricingUnit', form.primaryPricingUnit);
      fd.append('minRentalDuration', form.minRentalDuration || '1');
      fd.append('minDurationUnit', form.minDurationUnit || form.primaryPricingUnit);
      fd.append('securityDeposit', form.securityDeposit || '0');
      fd.append('operatorCharge', form.operatorCharge || '0');
      fd.append('operatorAvailable', String(form.operatorAvailable));
      fd.append('transportCharge', form.transportCharge || '0');
      fd.append('deliveryAvailable', String(form.deliveryAvailable));
      fd.append('fuelPolicy', form.fuelPolicy);
      fd.append('priceNegotiable', String(form.priceNegotiable));

      fd.append('stateName', form.stateName || 'Andhra Pradesh');
      fd.append('districtId', form.districtId);
      fd.append('mandalId', form.mandalId);
      fd.append('villageId', form.villageId || '');
      fd.append('pickupAddress', form.pickupAddress.trim());
      fd.append('latitude', String(form.latitude || 16.3067));
      fd.append('longitude', String(form.longitude || 80.4365));
      fd.append('serviceRadiusKm', form.serviceRadiusKm || '25');
      fd.append('availableFromDate', form.availableFromDate || '');
      fd.append('availableToDate', form.availableToDate || '');
      fd.append('availableTimeSlots', JSON.stringify(form.availableTimeSlots));
      fd.append('blockedDates', JSON.stringify(form.blockedDates));
      fd.append('saveAsDraft', String(saveAsDraft));
      if (removeMediaIds.length > 0) fd.append('removeMediaIds', JSON.stringify(removeMediaIds));

      photos.forEach((p) => fd.append('photos', p.file));
      videos.forEach((v) => fd.append('videos', v.file));
      ownershipProof.forEach((d) => fd.append('ownershipProof', d.file));
      registrationDocs.forEach((d) => fd.append('registrationDocs', d.file));
      insuranceDocs.forEach((d) => fd.append('insuranceDocs', d.file));

      const data = isEditMode
        ? await apiRequest(`/equipment-rental/owner/equipment/${editId}`, { method: 'PUT', body: fd, isFormData: true })
        : await apiRequest('/equipment-rental/owner/equipment', { method: 'POST', body: fd, isFormData: true });

      setPublishedResult({
        equipmentId: data.equipmentId,
        saveAsDraft,
        name: form.equipmentName,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnotherMachine = () => {
    setPublishedResult(null);
    setForm(createInitialForm(districts));
    setPhotos([]);
    setVideos([]);
    setOwnershipProof([]);
    setRegistrationDocs([]);
    setInsuranceDocs([]);
    setExistingMedia([]);
    setRemoveMediaIds([]);
    setStep(1);
  };

  if (!user) {
    return (
      <div className="container" style={{ padding: '40px 16px' }}>
        <div className="card" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', padding: 32 }}>
          <Tractor size={44} color="var(--green-primary)" style={{ marginBottom: 10 }} />
          <h2>{lang === 'te' ? 'యంత్రాన్ని అద్దెకు పెట్టడానికి లాగిన్ అవ్వండి' : 'Sign in to List Equipment for Rent'}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {lang === 'te'
              ? 'మీ ప్రస్తుత రైతు / విక్రేత / కొనుగోలుదారు ఖాతాతో నేరుగా యంత్రాలను నమోదు చేయవచ్చు.'
              : 'Use your existing AgriConnect account to register tractors, harvesters, drones, and tools independently.'}
          </p>
          <Link to="/login" className="btn btn-primary">
            {lang === 'te' ? 'ఇప్పుడే లాగిన్ అవ్వండి' : 'Login / Register Now'}
          </Link>
        </div>
      </div>
    );
  }

  if (publishedResult) {
    return (
      <div className="container" style={{ padding: '32px 16px 64px' }}>
        <div className="card" style={{ maxWidth: 660, margin: '0 auto', textAlign: 'center', padding: 34, borderTop: '6px solid var(--green-primary)' }}>
          <CheckCircle2 size={56} color="var(--green-primary)" style={{ marginBottom: 12 }} />
          <h1 style={{ margin: '0 0 8px' }}>
            {publishedResult.saveAsDraft
              ? lang === 'te' ? 'డ్రాఫ్ట్‌గా సేవ్ చేయబడింది!' : 'Equipment Saved as Draft!'
              : lang === 'te' ? 'మీ యంత్రం అద్దెకు ప్రచురించబడింది!' : 'Equipment Published for Rent!'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: 22 }}>
            <strong>{publishedResult.name}</strong> (#{publishedResult.equipmentId}) {publishedResult.saveAsDraft ? 'saved safely.' : 'is now live on the AgriConnect Farm Equipment Marketplace.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" onClick={resetForAnotherMachine} className="btn btn-primary">
              <PlusCircle size={18} />
              <span>{lang === 'te' ? 'మరొక యంత్రం చేర్చండి' : 'Register Another Equipment'}</span>
            </button>
            <Link to="/equipment-rental/owner" className="btn btn-secondary">
              <Tractor size={18} />
              <span>{lang === 'te' ? 'యజమాని డాష్‌బోర్డ్' : 'Owner Dashboard'}</span>
            </Link>
            <Link to={`/equipment-rental/${publishedResult.equipmentId}`} className="btn btn-outline">
              <span>{lang === 'te' ? 'లిస్టింగ్ చూడండి' : 'View Listing'}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectedCat = categories.find((c) => String(c.category_id) === String(form.categoryId));
  const distName = districts.find((d) => String(d.district_id) === String(form.districtId))?.district_name_en || '';
  const mandalName = mandals.find((m) => String(m.mandal_id) === String(form.mandalId))?.mandal_name_en || '';
  const villageName = villages.find((v) => String(v.village_id) === String(form.villageId))?.village_name_en || '';

  return (
    <div className="container" style={{ padding: '20px 16px 64px' }}>
      {/* Top Header & Stepper */}
      <div className="card" style={{ marginBottom: 12, padding: '12px 18px', background: 'linear-gradient(125deg, #0d3b20 0%, #15803d 100%)', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isEditMode ? 'Edit Equipment Listing' : 'Equipment Owner Registration'}
            </div>
            <h1 style={{ margin: '2px 0 0', fontSize: '1.38rem', fontWeight: 800 }}>
              🚜 {lang === 'te' ? 'వ్యవసాయ యంత్రం అద్దెకు నమోదు (2 దశలు)' : 'List Your Farm Equipment for Rent'}
            </h1>
          </div>
          <Link to="/equipment-rental/owner" className="btn" style={{ minHeight: 34, padding: '5px 12px', fontSize: '0.84rem', background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            <Tractor size={15} />
            <span>{lang === 'te' ? 'నా యంత్రాలు' : 'Owner Dashboard'}</span>
          </Link>
        </div>

        {/* 2-Step Progress Indicator */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 10 }}>
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => { if (s.id < step) setStep(s.id); }}
                style={{
                  textAlign: 'left',
                  padding: '7px 11px',
                  borderRadius: 10,
                  border: active ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.22)',
                  background: active ? 'rgba(255,255,255,0.18)' : done ? 'rgba(134,239,172,0.2)' : 'rgba(0,0,0,0.16)',
                  color: '#fff',
                  cursor: s.id < step ? 'pointer' : 'default',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span style={{ width: 20, height: 20, borderRadius: 999, background: done ? '#4ade80' : active ? '#fde047' : 'rgba(255,255,255,0.25)', color: '#111827', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.75rem', flexShrink: 0 }}>
                  {done ? '✓' : s.id}
                </span>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Step {s.id}: {lang === 'te' ? s.titleTe : s.titleEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card eq-wizard-compact" style={{ padding: '16px 20px' }}>
        {/* STEP 1: EQUIPMENT DETAILS */}
        {step === 1 && (
          <div>
            <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tractor size={19} color="var(--green-primary)" />
              <span>Step 1 – {lang === 'te' ? 'యంత్ర వివరాలు' : 'Equipment Details'}</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0, marginBottom: 12, fontSize: '0.85rem' }}>
              Register each machine independently with accurate make, model, horsepower, and working condition.
            </p>

            <div className="grid-4" style={{ gap: 10 }}>
              <div className="input-group">
                <label className="input-label">Equipment Category *</label>
                <select className="input-control" value={form.categoryId} onChange={(e) => setField('categoryId', e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {lang === 'te' ? `${c.name_te} (${c.name_en})` : c.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Equipment Name *</label>
                <input
                  className="input-control"
                  value={form.equipmentName}
                  onChange={(e) => setField('equipmentName', e.target.value)}
                  placeholder="e.g. Mahindra Arjun 605"
                />
              </div>

              <div className="input-group">
                <label className="input-label">Brand *</label>
                <input className="input-control" value={form.brand} onChange={(e) => setField('brand', e.target.value)} placeholder="e.g. Mahindra / Kubota" />
              </div>

              <div className="input-group">
                <label className="input-label">Model *</label>
                <input className="input-control" value={form.model} onChange={(e) => setField('model', e.target.value)} placeholder="e.g. 605 DI-i / DC-68G" />
              </div>

              <div className="input-group">
                <label className="input-label">Manufacturing Year</label>
                <input className="input-control" type="number" min="1995" max={new Date().getFullYear() + 1} value={form.manufacturingYear} onChange={(e) => setField('manufacturingYear', e.target.value)} />
              </div>

              <div className="input-group">
                <label className="input-label">Horsepower / Capacity *</label>
                <input className="input-control" value={form.capacityHp} onChange={(e) => setField('capacityHp', e.target.value)} placeholder="e.g. 57 HP / 7 Feet" />
              </div>

              <div className="input-group">
                <label className="input-label">Equipment Condition *</label>
                <select className="input-control" value={form.conditionStatus} onChange={(e) => setField('conditionStatus', e.target.value)}>
                  <option value="EXCELLENT">Excellent (Like New)</option>
                  <option value="GOOD">Good (Well Maintained)</option>
                  <option value="FAIR">Fair (Working Order)</option>
                  <option value="NEEDS_REPAIR">Needs Minor Repair</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Registration Number (optional)</label>
                <input className="input-control" value={form.registrationNumber} onChange={(e) => setField('registrationNumber', e.target.value)} placeholder="e.g. AP-07-AG-4512" />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Equipment Description & Key Attachments *</label>
              <textarea
                rows={2}
                className="input-control"
                value={form.descriptionText}
                onChange={(e) => setField('descriptionText', e.target.value)}
                placeholder="Describe attachments, blade condition, fuel efficiency, suitability for wet/dry soil, operator skill, etc."
              />
            </div>

            <div style={{ borderTop: '1px solid #e2e8f0', margin: '14px 0 12px', paddingTop: 14 }}>
              <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <IndianRupee size={19} color="var(--green-primary)" />
                <span>{lang === 'te' ? 'అద్దె ధరలు & షరతులు' : 'Rental Pricing & Charges'}</span>
              </h2>

            <div className="grid-4" style={{ gap: 10 }}>
              <div className="input-group">
                <label className="input-label">Rate Per Hour (₹)</label>
                <input type="number" min="0" className="input-control" value={form.ratePerHour} onChange={(e) => setField('ratePerHour', e.target.value)} placeholder="850" />
              </div>
              <div className="input-group">
                <label className="input-label">Rate Per Day (₹)</label>
                <input type="number" min="0" className="input-control" value={form.ratePerDay} onChange={(e) => setField('ratePerDay', e.target.value)} placeholder="5200" />
              </div>
              <div className="input-group">
                <label className="input-label">Rate Per Acre (₹)</label>
                <input type="number" min="0" className="input-control" value={form.ratePerAcre} onChange={(e) => setField('ratePerAcre', e.target.value)} placeholder="1100" />
              </div>
              <div className="input-group">
                <label className="input-label">Rate Per Operation (₹)</label>
                <input type="number" min="0" className="input-control" value={form.ratePerOperation} onChange={(e) => setField('ratePerOperation', e.target.value)} placeholder="900" />
              </div>
            </div>

            <div className="grid-3" style={{ gap: 14 }}>
              <div className="input-group">
                <label className="input-label">Primary Display Pricing Unit *</label>
                <select className="input-control" value={form.primaryPricingUnit} onChange={(e) => setField('primaryPricingUnit', e.target.value)}>
                  <option value="HOUR">Per Hour</option>
                  <option value="DAY">Per Day</option>
                  <option value="ACRE">Per Acre</option>
                  <option value="OPERATION">Per Operation</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Minimum Rental Duration</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="number" min="1" className="input-control" value={form.minRentalDuration} onChange={(e) => setField('minRentalDuration', e.target.value)} />
                  <select className="input-control" value={form.minDurationUnit} onChange={(e) => setField('minDurationUnit', e.target.value)}>
                    <option value="HOUR">Hours</option>
                    <option value="DAY">Days</option>
                    <option value="ACRE">Acres</option>
                    <option value="OPERATION">Ops</option>
                  </select>
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">Refundable Security Deposit (₹)</label>
                <input type="number" min="0" className="input-control" value={form.securityDeposit} onChange={(e) => setField('securityDeposit', e.target.value)} placeholder="1000" />
              </div>
            </div>

            <div className="grid-3" style={{ gap: 14, alignItems: 'end' }}>
              <div className="input-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                  <input type="checkbox" checked={form.operatorAvailable} onChange={(e) => setField('operatorAvailable', e.target.checked)} />
                  <span>Operator Available (+ Charge ₹)</span>
                </label>
                <input type="number" min="0" disabled={!form.operatorAvailable} className="input-control" value={form.operatorCharge} onChange={(e) => setField('operatorCharge', e.target.value)} placeholder="150 per hr / flat" />
              </div>

              <div className="input-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                  <input type="checkbox" checked={form.deliveryAvailable} onChange={(e) => setField('deliveryAvailable', e.target.checked)} />
                  <span>Delivery Available (+ Transport ₹)</span>
                </label>
                <input type="number" min="0" disabled={!form.deliveryAvailable} className="input-control" value={form.transportCharge} onChange={(e) => setField('transportCharge', e.target.value)} placeholder="300" />
              </div>

              <div className="input-group">
                <label className="input-label">Fuel Policy</label>
                <select className="input-control" value={form.fuelPolicy} onChange={(e) => setField('fuelPolicy', e.target.value)}>
                  <option value="EXCLUDED">Fuel Excluded (Renter pays fuel)</option>
                  <option value="INCLUDED">Fuel Included in Rent</option>
                </select>
              </div>
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, marginTop: 4, marginBottom: 18 }}>
              <input type="checkbox" checked={form.priceNegotiable} onChange={(e) => setField('priceNegotiable', e.target.checked)} />
              <span>Rental Price is Negotiable for bulk days / acres</span>
            </label>

            {/* Dynamic Cost Estimator Preview */}
            <div className="card" style={{ background: '#f0fdf4', borderColor: '#86efac', padding: 18 }}>
              <div style={{ fontWeight: 800, color: '#14532d', marginBottom: 10 }}>Dynamic Estimated Rental Cost Calculator</div>
              <div className="grid-3" style={{ gap: 12, marginBottom: 12 }}>
                <div>
                  <label className="input-label">Sample Duration ({estimatedPricing.unit})</label>
                  <input type="number" min="1" className="input-control" value={simDuration} onChange={(e) => setSimDuration(e.target.value)} />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, paddingTop: 22 }}>
                  <input type="checkbox" checked={simOperator} disabled={!form.operatorAvailable} onChange={(e) => setSimOperator(e.target.checked)} />
                  <span>Include Operator</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, paddingTop: 22 }}>
                  <input type="checkbox" checked={simTransport} disabled={!form.deliveryAvailable} onChange={(e) => setSimTransport(e.target.checked)} />
                  <span>Include Transport</span>
                </label>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.94rem' }}>
                <span>Base Rent: <strong>₹{estimatedPricing.base.toLocaleString()}</strong></span>
                <span>Operator: <strong>₹{estimatedPricing.op.toLocaleString()}</strong></span>
                <span>Transport: <strong>₹{estimatedPricing.tr.toLocaleString()}</strong></span>
                <span style={{ color: '#15803d' }}>Rental Total: <strong>₹{estimatedPricing.rentalTotal.toLocaleString()}</strong></span>
                <span style={{ color: '#0369a1' }}>Refundable Deposit: <strong>₹{estimatedPricing.deposit.toLocaleString()}</strong></span>
              </div>
            </div>
            </div>
          </div>
        )}

        {/* STEP 2: PHOTOS, DOCUMENTS, LOCATION, AVAILABILITY & PUBLISH */}
        {step === 2 && (
          <div>
            <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Camera size={22} color="var(--green-primary)" />
              <span>Step 2 – {lang === 'te' ? 'ఫోటోలు, పత్రాలు, ప్రాంతం & ప్రచురణ' : 'Photos, Documents, Location & Publish'}</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              Upload clear machinery photos, an optional working video, and verification documents (Ownership Proof, Registration Certificate, Insurance). You can preview, replace, or remove files anytime.
            </p>

            {/* Photos Upload */}
            <div className="card" style={{ marginBottom: 14, background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong>Equipment Photographs (Up to 6 photos)</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Front, side, hitch/blade & hour-meter photos attract 3x more bookings</div>
                </div>
                <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                  <Upload size={16} />
                  <span>Add Photos</span>
                  <input type="file" accept="image/*" multiple hidden onChange={(e) => handleImagePick(e, setPhotos, 6, true)} />
                </label>
              </div>

              {(photos.length > 0 || existingMedia.some((m) => m.media_type === 'IMAGE' && !removeMediaIds.includes(m.media_id))) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
                  {existingMedia
                    .filter((m) => m.media_type === 'IMAGE' && !removeMediaIds.includes(m.media_id))
                    .map((m) => (
                      <div key={m.media_id} style={{ position: 'relative', width: 120, borderRadius: 10, overflow: 'hidden', border: '1px solid #cbd5e1', background: '#fff' }}>
                        <img src={m.file_url} alt="Saved" style={{ width: 120, height: 92, objectFit: 'cover', display: 'block' }} />
                        <button type="button" onClick={() => setRemoveMediaIds((p) => [...p, m.media_id])} style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 999, background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer' }}>×</button>
                      </div>
                    ))}
                  {photos.map((p, idx) => (
                    <div key={`${p.name}-${idx}`} style={{ width: 132, borderRadius: 10, overflow: 'hidden', border: '1px solid #cbd5e1', background: '#fff', paddingBottom: 6 }}>
                      <div style={{ position: 'relative' }}>
                        <img src={p.preview} alt={p.name} style={{ width: 132, height: 92, objectFit: 'cover', display: 'block' }} />
                        <button type="button" onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))} style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 999, background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer' }}>×</button>
                      </div>
                      <label style={{ display: 'block', textAlign: 'center', fontSize: '0.74rem', fontWeight: 700, color: '#0369a1', cursor: 'pointer', marginTop: 4 }}>
                        Replace
                        <input type="file" accept="image/*" hidden onChange={(e) => handleReplaceFile(e, idx, setPhotos, true)} />
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video + Docs */}
            <div className="grid-2" style={{ gap: 14 }}>
              {[
                { label: 'Working Video (Optional)', accept: 'video/*', state: videos, setter: setVideos, max: 1, icon: <Video size={17} color="#7c3aed" />, isImg: false, type: 'VIDEO' },
                { label: 'Ownership Proof / Invoice', accept: 'image/*,.pdf', state: ownershipProof, setter: setOwnershipProof, max: 3, icon: <FileText size={17} color="#0284c7" />, isImg: true, type: 'OWNERSHIP_PROOF' },
                { label: 'Registration Certificate (RC)', accept: 'image/*,.pdf', state: registrationDocs, setter: setRegistrationDocs, max: 3, icon: <FileText size={17} color="#15803d" />, isImg: true, type: 'REGISTRATION_DOC' },
                { label: 'Insurance Document (if applicable)', accept: 'image/*,.pdf', state: insuranceDocs, setter: setInsuranceDocs, max: 3, icon: <ShieldCheck size={17} color="#d97706" />, isImg: true, type: 'INSURANCE_DOC' },
              ].map((docBox) => (
                <div key={docBox.type} className="card" style={{ background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      {docBox.icon}
                      <span>{docBox.label}</span>
                    </span>
                    <label className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem', cursor: 'pointer' }}>
                      <span>+ Upload</span>
                      <input type="file" accept={docBox.accept} multiple={docBox.max > 1} hidden onChange={(e) => handleImagePick(e, docBox.setter, docBox.max, docBox.isImg)} />
                    </label>
                  </div>
                  {existingMedia
                    .filter((m) => m.media_type === docBox.type && !removeMediaIds.includes(m.media_id))
                    .map((m) => (
                      <div key={m.media_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 6, fontSize: '0.82rem' }}>
                        <a href={m.file_url} target="_blank" rel="noreferrer" style={{ color: '#0369a1', fontWeight: 700 }}>Saved File #{m.media_id}</a>
                        <button type="button" onClick={() => setRemoveMediaIds((p) => [...p, m.media_id])} className="btn btn-outline" style={{ minHeight: 28, padding: '2px 8px', color: '#dc2626' }}>Remove</button>
                      </div>
                    ))}
                  {docBox.state.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1', marginBottom: 6, fontSize: '0.82rem' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>{item.name}</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <label style={{ color: '#0369a1', fontWeight: 700, cursor: 'pointer' }}>
                          Replace
                          <input type="file" accept={docBox.accept} hidden onChange={(e) => handleReplaceFile(e, idx, docBox.setter, docBox.isImg)} />
                        </label>
                        <button type="button" onClick={() => docBox.setter((prev) => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}>Remove</button>
                      </div>
                    </div>
                  ))}
                  {docBox.state.length === 0 && existingMedia.filter((m) => m.media_type === docBox.type && !removeMediaIds.includes(m.media_id)).length === 0 && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No file selected yet.</div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ borderTop: '2px solid #e2e8f0', margin: '24px 0 20px', paddingTop: 20 }}>
              <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={22} color="var(--green-primary)" />
                <span>{lang === 'te' ? 'ప్రాంతం & లభ్యత షెడ్యూల్' : 'Location, Service Radius & Availability'}</span>
              </h2>

            <div className="grid-4" style={{ gap: 14 }}>
              <div className="input-group">
                <label className="input-label">State</label>
                <input className="input-control" value={form.stateName} onChange={(e) => setField('stateName', e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">District *</label>
                <select className="input-control" value={form.districtId} onChange={(e) => setField('districtId', e.target.value)}>
                  {districts.map((d) => (
                    <option key={d.district_id} value={d.district_id}>{lang === 'te' ? d.district_name_te : d.district_name_en}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Mandal *</label>
                <select className="input-control" value={form.mandalId} onChange={(e) => setField('mandalId', e.target.value)}>
                  {filteredMandals.map((m) => (
                    <option key={m.mandal_id} value={m.mandal_id}>{lang === 'te' ? m.mandal_name_te : m.mandal_name_en}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Village</label>
                <select
                  className="input-control"
                  value={form.villageId}
                  onChange={(e) => {
                    const v = filteredVillages.find((item) => String(item.village_id) === String(e.target.value));
                    setForm((prev) => ({
                      ...prev,
                      villageId: e.target.value,
                      latitude: v?.latitude || prev.latitude,
                      longitude: v?.longitude || prev.longitude,
                    }));
                  }}
                >
                  <option value="">-- Optional Village --</option>
                  {filteredVillages.map((v) => (
                    <option key={v.village_id} value={v.village_id}>{lang === 'te' ? v.village_name_te : v.village_name_en}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-3" style={{ gap: 14 }}>
              <div className="input-group" style={{ gridColumn: 'span 2' }}>
                <label className="input-label">Exact Pickup / Parking Address *</label>
                <input className="input-control" value={form.pickupAddress} onChange={(e) => setField('pickupAddress', e.target.value)} placeholder="e.g. Near Rythu Bharosa Kendra, Main Road" />
              </div>
              <div className="input-group">
                <label className="input-label">Service Radius (km)</label>
                <input type="number" min="1" max="300" className="input-control" value={form.serviceRadiusKm} onChange={(e) => setField('serviceRadiusKm', e.target.value)} />
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <MapLocationPicker
                lat={form.latitude}
                lng={form.longitude}
                onChange={({ lat, lng }) => setForm((p) => ({ ...p, latitude: lat, longitude: lng }))}
              />
            </div>

            <div className="grid-2" style={{ gap: 16 }}>
              <div className="card" style={{ background: '#f8fafc' }}>
                <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Availability Window & Time Slots</h3>
                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">Available From</label>
                    <input type="date" className="input-control" value={form.availableFromDate} onChange={(e) => setField('availableFromDate', e.target.value)} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Available Until</label>
                    <input type="date" className="input-control" value={form.availableToDate} onChange={(e) => setField('availableToDate', e.target.value)} />
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>Available Time Slots</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  {Array.from(new Set([...DEFAULT_TIME_SLOTS, ...form.availableTimeSlots])).map((slot) => {
                    const active = form.availableTimeSlots.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleTimeSlot(slot)}
                        className={`btn ${active ? 'btn-primary' : 'btn-outline'}`}
                        style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.82rem' }}
                      >
                        {active && <Check size={14} />}
                        <span>{slot}</span>
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input-control" value={customSlot} onChange={(e) => setCustomSlot(e.target.value)} placeholder="Custom slot e.g. 05:00-09:00" />
                  <button
                    type="button"
                    onClick={() => {
                      if (customSlot.trim()) {
                        toggleTimeSlot(customSlot.trim());
                        setCustomSlot('');
                      }
                    }}
                    className="btn btn-secondary"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="card" style={{ background: '#fff7ed', borderColor: '#fed7aa' }}>
                <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Block Unavailable Dates</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 0 }}>
                  Add dates when this machinery is under maintenance or booked offline.
                </p>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <input type="date" className="input-control" value={newBlockDate} onChange={(e) => setNewBlockDate(e.target.value)} />
                  <button type="button" onClick={addBlockedDate} className="btn btn-secondary">Block Date</button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {form.blockedDates.length === 0 ? (
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No blocked dates added.</span>
                  ) : (
                    form.blockedDates.map((d) => (
                      <span key={d} className="badge badge-amber" style={{ gap: 6 }}>
                        <span>{d}</span>
                        <button
                          type="button"
                          onClick={() => setField('blockedDates', form.blockedDates.filter((x) => x !== d))}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 800, color: '#9a3412' }}
                        >
                          ×
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Listing Summary & Preview before Publish */}
            <div style={{ borderTop: '2px solid #e2e8f0', margin: '24px 0 20px', paddingTop: 20 }}>
              <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={22} color="var(--green-primary)" />
                <span>{lang === 'te' ? 'లిస్టింగ్ సమీక్ష' : 'Listing Summary & Preview'}</span>
              </h2>

            <div className="grid-2" style={{ gap: 18 }}>
              <div className="card" style={{ background: '#f8fafc' }}>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  {photos.length > 0 ? (
                    photos.map((p, idx) => (
                      <img key={idx} src={p.preview} alt="" style={{ width: 110, height: 82, objectFit: 'cover', borderRadius: 10 }} />
                    ))
                  ) : existingMedia.filter((m) => m.media_type === 'IMAGE' && !removeMediaIds.includes(m.media_id)).length > 0 ? (
                    existingMedia
                      .filter((m) => m.media_type === 'IMAGE' && !removeMediaIds.includes(m.media_id))
                      .map((m) => <img key={m.media_id} src={m.file_url} alt="" style={{ width: 110, height: 82, objectFit: 'cover', borderRadius: 10 }} />)
                  ) : (
                    <img src={selectedCat?.image_url || '/equipment/cat-tractors.jpg'} alt="" style={{ width: 140, height: 96, objectFit: 'cover', borderRadius: 10 }} />
                  )}
                </div>

                <span className="badge badge-green">{selectedCat ? (lang === 'te' ? selectedCat.name_te : selectedCat.name_en) : 'Equipment'}</span>
                <h3 style={{ margin: '8px 0 4px' }}>{form.equipmentName}</h3>
                <div style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.92rem' }}>
                  {form.brand} • {form.model} ({form.manufacturingYear}) • {form.capacityHp} • Condition: {form.conditionStatus}
                </div>
                {form.registrationNumber && <div style={{ fontSize: '0.86rem', marginTop: 4 }}>Reg No: <strong>{form.registrationNumber}</strong></div>}
                <p style={{ fontSize: '0.92rem', lineHeight: 1.5 }}>{form.descriptionText}</p>

                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, marginTop: 10, fontSize: '0.88rem' }}>
                  <div><strong>Provider:</strong> {user.full_name} ({user.mobile_number})</div>
                  <div><strong>Location:</strong> {villageName ? `${villageName}, ` : ''}{mandalName}, {distName}, {form.stateName}</div>
                  <div><strong>Pickup Address:</strong> {form.pickupAddress} (Radius: {form.serviceRadiusKm} km)</div>
                </div>
              </div>

              <div className="card" style={{ background: '#f0fdf4', borderColor: '#bbf7d0' }}>
                <h3 style={{ marginTop: 0 }}>Rental Rates & Conditions</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                  {form.ratePerHour && <div className="card" style={{ padding: 10 }}><div>Per Hour</div><strong>₹{Number(form.ratePerHour).toLocaleString()}</strong></div>}
                  {form.ratePerDay && <div className="card" style={{ padding: 10 }}><div>Per Day</div><strong>₹{Number(form.ratePerDay).toLocaleString()}</strong></div>}
                  {form.ratePerAcre && <div className="card" style={{ padding: 10 }}><div>Per Acre</div><strong>₹{Number(form.ratePerAcre).toLocaleString()}</strong></div>}
                  {form.ratePerOperation && <div className="card" style={{ padding: 10 }}><div>Per Operation</div><strong>₹{Number(form.ratePerOperation).toLocaleString()}</strong></div>}
                </div>
                <div style={{ display: 'grid', gap: 6, fontSize: '0.9rem' }}>
                  <div><strong>Primary Display Rate:</strong> Per {form.primaryPricingUnit}</div>
                  <div><strong>Min Rental Duration:</strong> {form.minRentalDuration} {form.minDurationUnit}</div>
                  <div><strong>Refundable Security Deposit:</strong> ₹{Number(form.securityDeposit || 0).toLocaleString()}</div>
                  <div><strong>Operator:</strong> {form.operatorAvailable ? `Available (₹${form.operatorCharge || 0})` : 'Not Provided'}</div>
                  <div><strong>Delivery / Transport:</strong> {form.deliveryAvailable ? `Available (₹${form.transportCharge || 0})` : 'Pickup Only'}</div>
                  <div><strong>Fuel Policy:</strong> {form.fuelPolicy === 'INCLUDED' ? 'Fuel Included' : 'Fuel Excluded (Renter pays fuel)'}</div>
                  <div><strong>Price Negotiable:</strong> {form.priceNegotiable ? 'Yes' : 'Fixed'}</div>
                  <div><strong>Availability:</strong> {form.availableFromDate || 'Today'} to {form.availableToDate || 'Open'}</div>
                  <div><strong>Time Slots:</strong> {form.availableTimeSlots.join(', ') || 'Flexible'}</div>
                  <div><strong>Blocked Dates:</strong> {form.blockedDates.length > 0 ? form.blockedDates.join(', ') : 'None'}</div>
                  <div><strong>Docs Attached:</strong> {photos.length} new photos, {videos.length} video, {ownershipProof.length + registrationDocs.length + insuranceDocs.length} verification docs</div>
                </div>
              </div>
            </div>
            </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        {error && <div className="alert alert-error" style={{ marginTop: 16, marginBottom: 0 }}>{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 10 }}>
          <div>
            {step > 1 && (
              <button type="button" onClick={() => setStep(1)} className="btn btn-outline">
                <ArrowLeft size={17} />
                <span>{lang === 'te' ? 'వెనుకకు' : 'Back'}</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {step < 2 ? (
              <button type="button" onClick={handleNext} className="btn btn-primary">
                <span>{lang === 'te' ? 'తదుపరి: ఫోటోలు, ప్రాంతం & ప్రచురణ' : 'Next: Photos, Location & Publish'}</span>
                <ArrowRight size={17} />
              </button>
            ) : (
              <>
                <button type="button" disabled={submitting} onClick={() => submitListing(true)} className="btn btn-secondary">
                  <Save size={17} />
                  <span>{submitting ? 'Saving...' : 'Save as Draft'}</span>
                </button>
                <button type="button" disabled={submitting} onClick={() => submitListing(false)} className="btn btn-primary">
                  <Rocket size={17} />
                  <span>{submitting ? 'Publishing...' : 'Publish Listing'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
