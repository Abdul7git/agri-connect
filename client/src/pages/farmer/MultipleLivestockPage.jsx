import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Copy, Trash2, Camera, Upload, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompress';

function makeEmptyLot(defaultProduct, units) {
  const defaultUnitId = String(
    defaultProduct?.default_unit_id ||
      units.find((u) => u.unit_code === 'HEAD')?.unit_id ||
      units[0]?.unit_id ||
      ''
  );
  return {
    key: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    productId: defaultProduct ? String(defaultProduct.product_id) : '',
    customProductName: '',
    isOtherProduct: false,
    varietyId: '',
    customVarietyText: '',
    isOtherVariety: false,
    cattleStage: 'MILKING',
    milkCapacityLiters: '',
    pregnancyMonths: '',
    calvingNumber: '',
    totalQuantity: '1',
    unitId: defaultUnitId,
    expectedPrice: '',
    priceUnitId: defaultUnitId,
    descriptionText: '',
    imageUrls: [],
    uploading: false,
  };
}

export default function MultipleLivestockPage() {
  const { lang, pick, t } = useLanguage();
  const { farmerProfile } = useAuth();
  const { categories, products, varieties, units, grades, districts, mandals, villages } = useMasterData();
  const navigate = useNavigate();

  const livestockCat = categories.find((c) => c.category_code === 'LIVESTOCK');
  const livestockProducts = products.filter((p) => String(p.category_id) === String(livestockCat?.category_id));

  const [shared, setShared] = useState({
    harvestStatus: 'READY_FOR_HARVEST',
    expectedHarvestDate: new Date().toISOString().slice(0, 10),
    gradeId: '',
    deliveryOption: 'FARM_PICKUP',
    districtId: '',
    mandalId: '',
    villageId: '',
    latitude: 16.3067,
    longitude: 80.4365,
  });

  const [lots, setLots] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setShared((prev) => ({
      ...prev,
      gradeId: prev.gradeId || String(grades[0]?.grade_id || ''),
      districtId: prev.districtId || String(farmerProfile?.district_id || districts[0]?.district_id || ''),
      mandalId: prev.mandalId || String(farmerProfile?.mandal_id || ''),
      villageId: prev.villageId || String(farmerProfile?.village_id || ''),
      latitude: farmerProfile?.latitude || prev.latitude,
      longitude: farmerProfile?.longitude || prev.longitude,
    }));
  }, [farmerProfile, grades, districts]);

  useEffect(() => {
    if (lots.length === 0 && livestockProducts.length > 0 && units.length > 0) {
      const def = livestockProducts.find((p) => p.product_code === 'BUFFALO') || livestockProducts[0];
      setLots([makeEmptyLot(def, units)]);
    }
  }, [livestockProducts.length, units.length]);

  const updateLot = (idx, patch) => {
    setLots((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const addAnotherLot = () => {
    const def = livestockProducts.find((p) => p.product_code === 'BUFFALO') || livestockProducts[0];
    setLots((prev) => [...prev, makeEmptyLot(def, units)]);
  };

  const duplicateLot = (idx) => {
    const src = lots[idx];
    setLots((prev) => [
      ...prev.slice(0, idx + 1),
      {
        ...src,
        key: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        expectedPrice: '',
        imageUrls: [],
      },
      ...prev.slice(idx + 1),
    ]);
  };

  const removeLot = (idx) => {
    if (lots.length <= 1) return;
    setLots((prev) => prev.filter((_, i) => i !== idx));
  };

  const uploadPhotosForLot = async (idx, fileList) => {
    const files = Array.from(fileList || []).slice(0, 5);
    if (files.length === 0) return;
    updateLot(idx, { uploading: true });
    setError('');
    try {
      const fd = new FormData();
      for (const f of files) {
        const compressed = await compressImageFile(f);
        fd.append('images', compressed);
      }
      const data = await apiRequest('/listings/upload-images', { method: 'POST', body: fd, isFormData: true });
      const urls = (data.files || []).map((f) => f.url);
      setLots((prev) =>
        prev.map((l, i) => (i === idx ? { ...l, imageUrls: [...l.imageUrls, ...urls].slice(0, 5), uploading: false } : l))
      );
    } catch (err) {
      setError(err.message);
      updateLot(idx, { uploading: false });
    }
  };

  const handlePublishBatch = async (listingStatus = 'ACTIVE') => {
    setError('');
    if (!livestockCat) return;

    for (let i = 0; i < lots.length; i++) {
      const lot = lots[i];
      const num = i + 1;
      const prod = livestockProducts.find((p) => String(p.product_id) === String(lot.productId));
      const isDairy = prod?.product_code === 'DAIRY_COW' || prod?.product_code === 'BUFFALO';
      if (!lot.productId && (!lot.isOtherProduct || !lot.customProductName.trim())) {
        return setError(lang === 'te' ? `వరుస #${num}: జంతువు/పశువు రకం ఎంచుకోండి` : `Listing #${num}: Please select an animal or enter name`);
      }
      if (!lot.totalQuantity || Number(lot.totalQuantity) <= 0 || !lot.expectedPrice || Number(lot.expectedPrice) <= 0) {
        return setError(lang === 'te' ? `వరుస #${num}: పరిమాణం మరియు ధర నమోదు చేయండి` : `Listing #${num}: Enter valid quantity and price (₹)`);
      }
      if (isDairy && listingStatus !== 'DRAFT') {
        const hasBreed = Boolean(lot.varietyId || lot.customVarietyText?.trim());
        const hasMilkOrPreg =
          (lot.milkCapacityLiters !== '' && Number(lot.milkCapacityLiters) > 0) ||
          (lot.pregnancyMonths !== '' && Number(lot.pregnancyMonths) >= 0);
        const hasCalving = lot.calvingNumber !== '' && Number(lot.calvingNumber) >= 0;
        if (!hasBreed || !hasMilkOrPreg || !hasCalving) {
          return setError(
            lang === 'te'
              ? `వరుస #${num} (ఆవు/గేదె): జాతి (Breed), పాలు లేదా చూడి నెలలు మరియు ఈత సంఖ్య తప్పనిసరి`
              : `Listing #${num} (Cow/Buffalo): Breed, Milking Capacity or Months Pregnant, and Calving Number are required`
          );
        }
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        categoryId: Number(livestockCat.category_id),
        harvestStatus: shared.harvestStatus,
        expectedHarvestDate: shared.expectedHarvestDate,
        gradeId: Number(shared.gradeId || grades[0]?.grade_id),
        deliveryOption: shared.deliveryOption,
        districtId: shared.districtId ? Number(shared.districtId) : undefined,
        mandalId: shared.mandalId ? Number(shared.mandalId) : undefined,
        villageId: shared.villageId ? Number(shared.villageId) : undefined,
        latitude: Number(shared.latitude),
        longitude: Number(shared.longitude),
        listingStatus,
        items: lots.map((lot) => {
          const prod = livestockProducts.find((p) => String(p.product_id) === String(lot.productId));
          const isDairy = prod?.product_code === 'DAIRY_COW' || prod?.product_code === 'BUFFALO';
          return {
            productId: lot.isOtherProduct ? null : Number(lot.productId),
            customProductName: lot.isOtherProduct ? lot.customProductName.trim() : null,
            varietyId: lot.varietyId ? Number(lot.varietyId) : null,
            customVarietyText: lot.customVarietyText?.trim() || null,
            milkCapacityLiters: isDairy && lot.milkCapacityLiters !== '' ? Number(lot.milkCapacityLiters) : null,
            pregnancyMonths: isDairy && lot.pregnancyMonths !== '' ? Number(lot.pregnancyMonths) : null,
            calvingNumber: isDairy && lot.calvingNumber !== '' ? Number(lot.calvingNumber) : null,
            totalQuantity: Number(lot.totalQuantity),
            unitId: Number(lot.unitId),
            expectedPrice: Number(lot.expectedPrice),
            priceUnitId: Number(lot.priceUnitId || lot.unitId),
            descriptionText: lot.descriptionText?.trim() || null,
            imageUrls: lot.imageUrls,
          };
        }),
      };

      const res = await apiRequest('/listings/batch', { method: 'POST', body: payload });
      navigate('/farmer/products', {
        state: {
          banner: lang === 'te' ? res.te : res.en,
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMandals = mandals.filter((m) => String(m.district_id) === String(shared.districtId));
  const filteredVillages = villages.filter((v) => String(v.mandal_id) === String(shared.mandalId));

  return (
    <div className="container" style={{ maxWidth: 960, padding: '24px 16px 72px' }}>
      <div className="card" style={{ marginBottom: 18, background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', borderColor: '#f59e0b' }}>
        <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#92400e' }}>
          🐄 {lang === 'te' ? 'బహుళ పశుసంపద జాబితాలు (Multiple Livestock Listings)' : 'Add Multiple Livestock Listings'}
        </h1>
        <p style={{ margin: '6px 0 0', color: '#78350f', fontWeight: 600, fontSize: '0.92rem' }}>
          {lang === 'te'
            ? 'ప్రతి పశువు లేదా జాతి సమూహానికి వేర్వేరు ధర, జాతి, పరిమాణం మరియు ఫోటోలు జోడించండి — ఉదా: 5 గేదెలకు వేర్వేరు ధరలు లేదా 10 కోడి పుంజులకు జాతి వారీ ధరలు.'
            : 'Add each animal or breed group as its own independent listing with separate breed, quantity, photos, and price (e.g., 5 buffaloes at different prices or 10 cocks across different breeds).'}
        </p>
      </div>

      {/* Shared Farm & Location Details */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>
          📍 {lang === 'te' ? 'అన్నింటికీ ఒకే పొలం / లొకేషన్ వివరాలు' : 'Shared Farm & Delivery Settings (Applied to All Listings Below)'}
        </div>
        <div className="grid-3" style={{ gap: 10 }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">{t('auth.district')}</label>
            <select className="input-control" value={shared.districtId} onChange={(e) => setShared({ ...shared, districtId: e.target.value, mandalId: '', villageId: '' })}>
              {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">{t('auth.mandal')}</label>
            <select className="input-control" value={shared.mandalId} onChange={(e) => setShared({ ...shared, mandalId: e.target.value, villageId: '' })}>
              <option value="">--</option>
              {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pick(m.mandal_name_en, m.mandal_name_te)}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">{t('auth.village')}</label>
            <select
              className="input-control"
              value={shared.villageId}
              onChange={(e) => {
                const v = filteredVillages.find((it) => String(it.village_id) === e.target.value);
                setShared({ ...shared, villageId: e.target.value, latitude: v?.latitude || shared.latitude, longitude: v?.longitude || shared.longitude });
              }}
            >
              <option value="">--</option>
              {filteredVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pick(v.village_name_en, v.village_name_te)}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">{lang === 'te' ? 'అందుబాటు తేదీ' : 'Available Date'}</label>
            <input type="date" className="input-control" value={shared.expectedHarvestDate} onChange={(e) => setShared({ ...shared, expectedHarvestDate: e.target.value })} />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">{lang === 'te' ? 'నాణ్యత గ్రేడ్' : 'Grade'}</label>
            <select className="input-control" value={shared.gradeId} onChange={(e) => setShared({ ...shared, gradeId: e.target.value })}>
              {grades.map((g) => <option key={g.grade_id} value={g.grade_id}>{pick(g.grade_name_en, g.grade_name_te)}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">{lang === 'te' ? 'డెలివరీ' : 'Delivery'}</label>
            <select className="input-control" value={shared.deliveryOption} onChange={(e) => setShared({ ...shared, deliveryOption: e.target.value })}>
              <option value="FARM_PICKUP">{lang === 'te' ? 'పొలం వద్ద తీసుకోవడం' : 'Farm Pickup'}</option>
              <option value="LOCAL_DELIVERY">{lang === 'te' ? 'లోకల్ డెలివరీ' : 'Local Delivery'}</option>
              <option value="BOTH">{lang === 'te' ? 'రెండూ' : 'Both'}</option>
            </select>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Independent Animal / Breed Group Listings */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {lots.map((lot, idx) => {
          const prod = livestockProducts.find((p) => String(p.product_id) === String(lot.productId));
          const prodVarieties = varieties.filter((v) => String(v.product_id) === String(lot.productId));
          const isDairy = prod?.product_code === 'DAIRY_COW' || prod?.product_code === 'BUFFALO';

          return (
            <div key={lot.key} className="card" style={{ borderLeft: '5px solid var(--green-primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--green-primary)' }}>
                  {lang === 'te' ? `జాబితా #${idx + 1}` : `Independent Listing #${idx + 1}`}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => duplicateLot(idx)} className="btn btn-outline" style={{ minHeight: 34, fontSize: '0.82rem' }}>
                    <Copy size={14} /> {lang === 'te' ? 'మరొకటి ఇలాంటిది జోడించు' : 'Duplicate as Next'}
                  </button>
                  {lots.length > 1 && (
                    <button type="button" onClick={() => removeLot(idx)} className="btn btn-danger" style={{ minHeight: 34, fontSize: '0.82rem' }}>
                      <Trash2 size={14} /> {lang === 'te' ? 'తొలగించు' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'పశువు / కోడి రకం *' : 'Animal / Poultry *'}</label>
                  <select
                    className="input-control"
                    value={lot.isOtherProduct ? 'OTHER' : lot.productId}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'OTHER') {
                        updateLot(idx, { isOtherProduct: true, productId: '', varietyId: '' });
                      } else {
                        const p = livestockProducts.find((item) => String(item.product_id) === String(val));
                        const unitId = String(p?.default_unit_id || lot.unitId);
                        updateLot(idx, {
                          isOtherProduct: false,
                          productId: val,
                          varietyId: '',
                          customVarietyText: '',
                          isOtherVariety: false,
                          unitId,
                          priceUnitId: unitId,
                        });
                      }
                    }}
                  >
                    <option value="">-- Select --</option>
                    {livestockProducts.map((p) => (
                      <option key={p.product_id} value={p.product_id}>{pick(p.product_name_en, p.product_name_te)}</option>
                    ))}
                    <option value="OTHER">➕ {lang === 'te' ? 'ఇతర పశువు (పేరు రాయండి)' : 'Other (Type Name)'}</option>
                  </select>
                </div>

                {lot.isOtherProduct ? (
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label">{lang === 'te' ? 'పేరు రాయండి *' : 'Animal Name *'}</label>
                    <input
                      type="text"
                      className="input-control"
                      placeholder={lang === 'te' ? 'ఉదా: దూడ / ఎద్దు / బాతు' : 'e.g. Calf / Bull / Duck'}
                      value={lot.customProductName}
                      onChange={(e) => updateLot(idx, { customProductName: e.target.value })}
                    />
                  </div>
                ) : (
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label">
                      {lang === 'te' ? 'జాతి (Breed)' : 'Breed'} {isDairy ? '*' : ''}
                    </label>
                    <select
                      className="input-control"
                      value={lot.isOtherVariety ? 'OTHER' : lot.varietyId}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'OTHER') updateLot(idx, { varietyId: '', isOtherVariety: true });
                        else updateLot(idx, { varietyId: val, isOtherVariety: false, customVarietyText: '' });
                      }}
                    >
                      <option value="">{lang === 'te' ? '-- జాతి ఎంచుకోండి --' : '-- Select Breed --'}</option>
                      {prodVarieties.map((vr) => (
                        <option key={vr.variety_id} value={vr.variety_id}>{pick(vr.variety_name_en, vr.variety_name_te)}</option>
                      ))}
                      <option value="OTHER">➕ {lang === 'te' ? 'ఇతర జాతి (టైప్ చేయండి)' : 'Other Breed (Type Custom)'}</option>
                    </select>
                  </div>
                )}
              </div>

              {(lot.isOtherVariety || lot.isOtherProduct) && (
                <div className="input-group" style={{ marginTop: 10, marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'జాతి పేరు రాయండి' : 'Custom Breed Name'}</label>
                  <input
                    type="text"
                    className="input-control"
                    placeholder={lang === 'te' ? 'ఉదా: కాకి / డేగ / పుంగనూరు' : 'e.g. Kaki / Dega / Punganur'}
                    value={lot.customVarietyText}
                    onChange={(e) => updateLot(idx, { customVarietyText: e.target.value })}
                  />
                </div>
              )}

              {isDairy && !lot.isOtherProduct && (
                <div className="card" style={{ marginTop: 12, background: '#fffbeb', borderColor: '#f59e0b', padding: 12 }}>
                  <div style={{ fontWeight: 800, color: '#92400e', fontSize: '0.9rem', marginBottom: 8 }}>
                    🐄 {lang === 'te' ? 'ఆవు / గేదె పాడి & ఈత వివరాలు *' : 'Dairy Cattle Details (Required for Cow / Buffalo) *'}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                    {[
                      { id: 'MILKING', label: lang === 'te' ? '🥛 పాలు' : '🥛 Milking' },
                      { id: 'PREGNANT', label: lang === 'te' ? '🤰 చూడి' : '🤰 Pregnant' },
                      { id: 'BOTH', label: lang === 'te' ? '🥛🤰 రెండూ' : '🥛🤰 Both' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateLot(idx, {
                            cattleStage: opt.id,
                            milkCapacityLiters: opt.id === 'PREGNANT' ? '' : lot.milkCapacityLiters,
                            pregnancyMonths: opt.id === 'MILKING' ? '' : lot.pregnancyMonths,
                          })
                        }
                        className={`btn ${lot.cattleStage === opt.id ? 'btn-primary' : 'btn-outline'}`}
                        style={{ minHeight: 34, fontSize: '0.82rem' }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid-3" style={{ gap: 10 }}>
                    {(lot.cattleStage === 'MILKING' || lot.cattleStage === 'BOTH') && (
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">{lang === 'te' ? 'పాలు (లీ/రోజు) *' : 'Milking (L/day) *'}</label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          className="input-control"
                          placeholder="12"
                          value={lot.milkCapacityLiters}
                          onChange={(e) => updateLot(idx, { milkCapacityLiters: e.target.value })}
                        />
                      </div>
                    )}
                    {(lot.cattleStage === 'PREGNANT' || lot.cattleStage === 'BOTH') && (
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">{lang === 'te' ? 'చూడి నెలలు *' : 'Months Pregnant *'}</label>
                        <input
                          type="number"
                          min="0"
                          max="12"
                          className="input-control"
                          placeholder="5"
                          value={lot.pregnancyMonths}
                          onChange={(e) => updateLot(idx, { pregnancyMonths: e.target.value })}
                        />
                      </div>
                    )}
                    <div className="input-group" style={{ marginBottom: 0 }}>
                      <label className="input-label">{lang === 'te' ? 'ఈత సంఖ్య *' : 'Calving No. *'}</label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        className="input-control"
                        placeholder="2"
                        value={lot.calvingNumber}
                        onChange={(e) => updateLot(idx, { calvingNumber: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid-4" style={{ gap: 10, marginTop: 12 }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'సంఖ్య (Qty) *' : 'Quantity *'}</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input-control"
                    value={lot.totalQuantity}
                    onChange={(e) => updateLot(idx, { totalQuantity: e.target.value })}
                  />
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'యూనిట్ *' : 'Unit *'}</label>
                  <select
                    className="input-control"
                    value={lot.unitId}
                    onChange={(e) => updateLot(idx, { unitId: e.target.value, priceUnitId: e.target.value })}
                  >
                    {units.map((u) => <option key={u.unit_id} value={u.unit_id}>{pick(u.unit_name_en, u.unit_name_te)}</option>)}
                  </select>
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'ధర (₹) *' : 'Price (₹) *'}</label>
                  <input
                    type="number"
                    min="1"
                    className="input-control"
                    placeholder={isDairy ? '85000' : '2200'}
                    value={lot.expectedPrice}
                    onChange={(e) => updateLot(idx, { expectedPrice: e.target.value })}
                  />
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'ధర యూనిట్' : 'Price Per'}</label>
                  <select
                    className="input-control"
                    value={lot.priceUnitId}
                    onChange={(e) => updateLot(idx, { priceUnitId: e.target.value })}
                  >
                    {units.map((u) => <option key={u.unit_id} value={u.unit_id}>{pick(u.unit_name_en, u.unit_name_te)}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12, marginTop: 12, alignItems: 'center' }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{lang === 'te' ? 'అదనపు వివరాలు' : 'Notes (Age / Health / Weight)'}</label>
                  <input
                    type="text"
                    className="input-control"
                    placeholder={lang === 'te' ? 'ఉదా: 4 ఏళ్ల వయసు, టీకాలు వేయబడింది' : 'e.g. Healthy, vaccinated, weight/age details'}
                    value={lot.descriptionText}
                    onChange={(e) => updateLot(idx, { descriptionText: e.target.value })}
                  />
                </div>

                <div>
                  <label className="input-label">📷 {lang === 'te' ? 'ఈ పశువు ఫోటోలు' : 'Photographs for This Listing'}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <label className="btn btn-outline" style={{ cursor: 'pointer', minHeight: 40 }}>
                      <Camera size={16} />
                      <span>{lot.uploading ? t('common.loading') : (lang === 'te' ? 'ఫోటో జతచేయి' : 'Add Photos')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        style={{ display: 'none' }}
                        onChange={(e) => uploadPhotosForLot(idx, e.target.files)}
                      />
                    </label>
                    {lot.imageUrls.map((url, uIdx) => (
                      <div key={uIdx} style={{ position: 'relative' }}>
                        <img src={url} alt="Animal" style={{ width: 52, height: 42, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-subtle)' }} />
                        <button
                          type="button"
                          onClick={() => updateLot(idx, { imageUrls: lot.imageUrls.filter((_, k) => k !== uIdx) })}
                          style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', background: '#dc2626', color: '#fff', border: 'none', fontSize: 11, cursor: 'pointer' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, flexWrap: 'wrap', gap: 12 }}>
        <button type="button" onClick={addAnotherLot} className="btn btn-secondary btn-lg">
          <PlusCircle size={20} />
          <span>{lang === 'te' ? 'మరొక పశువు / జాతి జోడించండి' : 'Add Another Animal / Breed Group'}</span>
        </button>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" disabled={submitting} onClick={() => handlePublishBatch('DRAFT')} className="btn btn-outline btn-lg">
            {t('common.saveDraft')}
          </button>
          <button type="button" disabled={submitting} onClick={() => handlePublishBatch('ACTIVE')} className="btn btn-primary btn-lg">
            <Upload size={20} />
            <span>
              {submitting
                ? t('common.loading')
                : lang === 'te'
                ? `అన్ని (${lots.length}) జాబితాలు ప్రచురించండి`
                : `Publish All ${lots.length} Independent Listings`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
