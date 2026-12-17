import React, { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Plus, Edit3, CheckCircle2, XCircle, History, Sparkles, Camera } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompress';

const HI_LISTING_STATUS = {
  ACTIVE: 'सक्रिय',
  DRAFT: 'ड्राफ्ट',
  PARTIALLY_SOLD: 'आंशिक बिका',
  FULLY_SOLD: 'पूरा बिका',
  INACTIVE: 'निष्क्रिय',
};

const HI_PURPOSE_OF_SALE = {
  DAIRY: 'डेयरी / दूध',
  BREEDING: 'प्रजनन',
  MEAT: 'मांस',
  AGRICULTURE: 'खेती कार्य',
  DRAFT_WORK: 'कृषि कार्य',
  SALE: 'बिक्री',
};

export default function FarmerProductsPage() {
  const { pick, pickName, t } = useLanguage();
  const { varieties } = useMasterData();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(location.state?.banner || '');
  const [editing, setEditing] = useState(null);
  const [matchesModal, setMatchesModal] = useState(null);
  const [historyModal, setHistoryModal] = useState(null);

  const loadListings = () => {
    setLoading(true);
    apiRequest('/listings/my')
      .then((d) => setListings(d.listings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadListings();
  }, []);

  const filterParam = searchParams.get('filter');
  const displayed = listings.filter((l) => {
    if (filterParam === 'UPCOMING') return l.harvest_status === 'UPCOMING' && l.listing_status !== 'DRAFT';
    if (filterParam === 'AVAILABLE')
      return ['READY_FOR_HARVEST', 'ALREADY_HARVESTED'].includes(l.harvest_status) && ['ACTIVE', 'PARTIALLY_SOLD'].includes(l.listing_status);
    return true;
  });

  const handleQuickAction = async (listing, nextStatus, extra = {}) => {
    await apiRequest(`/listings/${listing.listing_id}`, {
      method: 'PUT',
      body: { listingStatus: nextStatus, ...extra },
    });
    setBanner(pick('Listing status updated!', 'పంట స్థితి నవీకరించబడింది!', 'फसल की स्थिति अपडेट हो गई!'));
    loadListings();
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const isDairy = editing.product_code === 'DAIRY_COW' || editing.product_code === 'BUFFALO';
    await apiRequest(`/listings/${editing.listing_id}`, {
      method: 'PUT',
      body: {
        varietyId: editing.variety_id ? Number(editing.variety_id) : null,
        customVarietyText: editing.custom_variety_text || null,
        milkCapacityLiters: isDairy && editing.milk_capacity_liters !== '' && editing.milk_capacity_liters != null ? Number(editing.milk_capacity_liters) : null,
        pregnancyMonths: isDairy && editing.pregnancy_months !== '' && editing.pregnancy_months != null ? Number(editing.pregnancy_months) : null,
        calvingNumber: isDairy && editing.calving_number !== '' && editing.calving_number != null ? Number(editing.calving_number) : null,
        expectedPrice: Number(editing.expected_price),
        availableQuantity: Number(editing.available_quantity),
        totalQuantity: Number(editing.total_quantity || editing.available_quantity),
        expectedHarvestDate: editing.expected_harvest_date,
        descriptionText: editing.description_text || null,
        ...(Array.isArray(editing.newImageUrls) ? { imageUrls: editing.newImageUrls } : {}),
        listingStatus: editing.listing_status === 'DRAFT' ? 'ACTIVE' : editing.listing_status,
        remarks: 'Updated by farmer',
      },
    });
    setEditing(null);
    setBanner(pick('Changes saved!', 'మార్పులు సేవ్ చేయబడ్డాయి!', 'बदलाव सहेजे गए!'));
    loadListings();
  };

  const handleEditPhotoUpload = async (files) => {
    const picked = Array.from(files || []).slice(0, 5);
    if (picked.length === 0) return;
    const fd = new FormData();
    for (const f of picked) {
      fd.append('images', await compressImageFile(f));
    }
    const data = await apiRequest('/listings/upload-images', { method: 'POST', body: fd, isFormData: true });
    const urls = (data.files || []).map((f) => f.url);
    setEditing((prev) => ({
      ...prev,
      newImageUrls: [...(prev.newImageUrls || []), ...urls].slice(0, 5),
    }));
  };

  const openMatches = async (listingId) => {
    const data = await apiRequest(`/listings/${listingId}/matches`);
    setMatchesModal({ listingId, matches: data.matches || [] });
  };

  const openHistory = async (listingId) => {
    const data = await apiRequest(`/listings/${listingId}`);
    setHistoryModal({ listingId, history: data.listing?.history || [] });
  };

  return (
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>{t('farmer.myProducts')}</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/farmer/livestock-multi" className="btn" style={{ background: '#fef3c7', color: '#92400e', border: '1.5px solid #f59e0b', fontWeight: 800 }}>
            🐄 {pick('+ Multiple Livestock', '+ బహుళ పశువులు', '+ अनेक पशु जोड़ें')}
          </Link>
          <Link to="/farmer/add-product" className="btn btn-primary">
            <Plus size={20} />
            <span>{t('farmer.addNewProduct')}</span>
          </Link>
        </div>
      </div>

      {banner && <div className="alert alert-success">{banner}</div>}

      {loading ? (
        <div className="card">{t('common.loading')}</div>
      ) : displayed.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            {pick('No crop listings yet.', 'ఇంకా ఏ పంటలు నమోదు చేయలేదు.', 'अभी तक कोई फसल सूचीबद्ध नहीं है।')}
          </p>
          <Link to="/farmer/add-product" className="btn btn-primary btn-lg">
            {t('farmer.addNewProduct')}
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {displayed.map((item) => (
            <div key={item.listing_id} className="card">
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <img
                  src={item.primary_image_url}
                  alt={item.product_name_en}
                  style={{ width: 110, height: 90, borderRadius: 12, objectFit: 'cover' }}
                />
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                      {pickName(item.product_name_en, item.product_name_te)}
                    </h3>
                    {(item.variety_name_en || item.custom_variety_text) && (
                      <span className="badge badge-amber" style={{ fontSize: '0.8rem' }}>
                        {item.variety_name_en ? pickName(item.variety_name_en, item.variety_name_te) : item.custom_variety_text}
                      </span>
                    )}
                    <span className={`badge ${item.listing_status === 'ACTIVE' ? 'badge-green' : item.listing_status === 'DRAFT' ? 'badge-amber' : 'badge-gray'}`}>
                      {pick(item.listing_status, item.listing_status, HI_LISTING_STATUS[item.listing_status] || item.listing_status)}
                    </span>
                    <span className="badge badge-blue">{t(`harvestStatus.${item.harvest_status}`)}</span>
                  </div>
                  {(item.milk_capacity_liters != null || item.pregnancy_months != null || item.calving_number != null || item.purpose_of_sale || item.animal_age != null || item.animal_gender) && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6, fontSize: '0.82rem', fontWeight: 700, color: '#92400e' }}>
                      {item.purpose_of_sale && (
                        <span>
                          🎯 {pick(item.purpose_of_sale.replace('_', ' '), item.purpose_of_sale.replace('_', ' '), HI_PURPOSE_OF_SALE[item.purpose_of_sale] || item.purpose_of_sale.replace('_', ' '))}
                        </span>
                      )}
                      {item.animal_age != null && <span>{item.animal_age} {item.animal_age_unit === 'MONTHS' ? pick('mo', 'mo', 'माह') : pick('yrs', 'yrs', 'वर्ष')}</span>}
                      {item.animal_gender && <span>{pick(item.animal_gender, item.animal_gender, item.animal_gender === 'FEMALE' ? 'मादा' : item.animal_gender === 'MALE' ? 'नर' : item.animal_gender)}</span>}
                      {item.milk_capacity_liters != null && <span>🥛 {item.milk_capacity_liters} {pick('L/day', 'లీ/రోజు', 'ली/दिन')}</span>}
                      {item.pregnancy_months != null && <span>🤰 {item.pregnancy_months} {pick('mo pregnant', 'నెలల చూడి', 'माह गाभिन')}</span>}
                      {item.calving_number != null && <span>🐄 {pick(`Calving #${item.calving_number}`, `${item.calving_number}వ ఈత`, `${item.calving_number}वां ब्यांत`)}</span>}
                    </div>
                  )}
                  <div style={{ marginTop: 6, fontWeight: 700, color: 'var(--green-primary)', fontSize: '1.08rem' }}>
                    ₹{Number(item.expected_price).toLocaleString('en-IN')} / {pickName(item.price_unit_name_en, item.price_unit_name_te)}{item.price_negotiable ? pick(' (Negotiable)', ' (చర్చించవచ్చు)', ' (भाव तय करने योग्य)') : ''} •{' '}
                    {item.available_quantity} / {item.total_quantity} {pickName(item.unit_name_en, item.unit_name_te)}
                  </div>
                  {item.description_text && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 3 }}>{item.description_text}</div>
                  )}
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {pick('Harvest Date:', 'కోత తేదీ:', 'कटाई तिथि:')} {item.expected_harvest_date} •{' '}
                    {pick('Enquiries:', 'విచారణలు:', 'पूछताछ:')} {item.enquiries_count}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => setEditing({ ...item })} className="btn btn-secondary">
                    <Edit3 size={16} /> {t('common.edit')}
                  </button>
                  {item.listing_status === 'DRAFT' && (
                    <button type="button" onClick={() => handleQuickAction(item, 'ACTIVE')} className="btn btn-primary">
                      {pick('Publish', 'ప్రచురించండి', 'प्रकाशित करें')}
                    </button>
                  )}
                  {['ACTIVE', 'PARTIALLY_SOLD'].includes(item.listing_status) && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickAction(item, 'PARTIALLY_SOLD', {
                            availableQuantity: Math.max(1, Math.floor(item.available_quantity / 2)),
                            remarks: 'Marked partially sold',
                          })
                        }
                        className="btn btn-outline"
                      >
                        {t('farmer.actions.markPartial')}
                      </button>
                      <button type="button" onClick={() => handleQuickAction(item, 'FULLY_SOLD', { availableQuantity: 0 })} className="btn btn-outline">
                        <CheckCircle2 size={16} color="var(--green-primary)" /> {t('farmer.actions.markSold')}
                      </button>
                      <button type="button" onClick={() => handleQuickAction(item, 'INACTIVE')} className="btn btn-danger">
                        <XCircle size={16} /> {t('farmer.actions.deactivate')}
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => openMatches(item.listing_id)} className="btn btn-outline">
                    <Sparkles size={16} color="var(--earth-amber)" /> {t('farmer.matchingBuyers')}
                  </button>
                  <button type="button" onClick={() => openHistory(item.listing_id)} className="btn btn-outline">
                    <History size={16} /> {t('farmer.actions.viewHistory')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Edit Modal */}
      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <form onSubmit={handleSaveEdit} className="card" style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 14px' }}>{t('common.edit')} — {pickName(editing.product_name_en, editing.product_name_te)}</h2>

            <div className="input-group">
              <label className="input-label">{pick('Breed / Variety', 'జాతి / రకం (Breed / Variety)', 'नस्ल / किस्म')}</label>
              <select
                className="input-control"
                value={editing.variety_id || ''}
                onChange={(e) => setEditing({ ...editing, variety_id: e.target.value })}
              >
                <option value="">{pick('-- Custom / Other --', '-- Custom / Other --', '-- कस्टम / अन्य --')}</option>
                {varieties
                  .filter((v) => Number(v.product_id) === Number(editing.product_id))
                  .map((v) => (
                    <option key={v.variety_id} value={v.variety_id}>{pickName(v.variety_name_en, v.variety_name_te)}</option>
                  ))}
              </select>
            </div>
            {!editing.variety_id && (
              <div className="input-group">
                <label className="input-label">{pick('Custom Breed / Variety', 'కస్టమ్ జాతి పేరు', 'कस्टम नस्ल / किस्म')}</label>
                <input type="text" className="input-control" value={editing.custom_variety_text || ''} onChange={(e) => setEditing({ ...editing, custom_variety_text: e.target.value })} />
              </div>
            )}

            {(editing.product_code === 'DAIRY_COW' || editing.product_code === 'BUFFALO') && (
              <div className="grid-3" style={{ gap: 8, marginBottom: 12 }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{pick('Milking (L/day)', 'పాలు (లీ/రోజు)', 'दूध (ली/दिन)')}</label>
                  <input type="number" step="0.5" min="0" className="input-control" value={editing.milk_capacity_liters ?? ''} onChange={(e) => setEditing({ ...editing, milk_capacity_liters: e.target.value })} />
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{pick('Pregnant (mo)', 'చూడి నెలలు', 'गाभिन (माह)')}</label>
                  <input type="number" min="0" max="12" className="input-control" value={editing.pregnancy_months ?? ''} onChange={(e) => setEditing({ ...editing, pregnancy_months: e.target.value })} />
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">{pick('Calving No.', 'ఈత సంఖ్య', 'ब्यांत संख्या')}</label>
                  <input type="number" min="0" max="20" className="input-control" value={editing.calving_number ?? ''} onChange={(e) => setEditing({ ...editing, calving_number: e.target.value })} />
                </div>
              </div>
            )}

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="input-group">
                <label className="input-label">{pick('Price (₹)', 'కొత్త ధర (₹)', 'कीमत (₹)')}</label>
                <input type="number" required className="input-control" value={editing.expected_price} onChange={(e) => setEditing({ ...editing, expected_price: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Available Quantity', 'అందుబాటులో ఉన్న పరిమాణం', 'उपलब्ध मात्रा')}</label>
                <input type="number" step="0.5" min="0" required className="input-control" value={editing.available_quantity} onChange={(e) => setEditing({ ...editing, available_quantity: e.target.value })} />
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Expected Date', 'కోత / అందుబాటు తేదీ', 'अनुमानित तिथि')}</label>
              <input type="date" required className="input-control" value={editing.expected_harvest_date} onChange={(e) => setEditing({ ...editing, expected_harvest_date: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Description / Notes', 'వివరాలు / నోట్స్', 'विवरण / नोट्स')}</label>
              <input type="text" className="input-control" value={editing.description_text || ''} onChange={(e) => setEditing({ ...editing, description_text: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">📷 {pick('Update / Replace Photos', 'కొత్త ఫోటోలు అప్‌లోడ్ చేయండి', 'फ़ोटो अपडेट / बदलें')}</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label className="btn btn-outline" style={{ cursor: 'pointer', minHeight: 38 }}>
                  <Camera size={16} />
                  <span>{pick('Choose Photos', 'ఫోటోలు ఎంచుకోండి', 'फ़ोटो चुनें')}</span>
                  <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => handleEditPhotoUpload(e.target.files)} />
                </label>
                {(editing.newImageUrls || []).map((u, idx) => (
                  <img key={idx} src={u} alt="New" style={{ width: 48, height: 38, borderRadius: 6, objectFit: 'cover' }} />
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setEditing(null)} className="btn btn-outline">{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary">{t('common.save')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Matching Buyers Modal */}
      {matchesModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 560, maxHeight: '80vh', overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 12px' }}>{t('farmer.matchingBuyers')}</h2>
            {matchesModal.matches.length === 0 ? (
              <p>{pick('No matching buyer requirements right now.', 'ప్రస్తుతం సరిపోయే కొనుగోలుదారుల అవసరాలు లేవు.', 'अभी कोई उपयुक्त खरीदार आवश्यकता नहीं है।')}</p>
            ) : (
              matchesModal.matches.map((m) => (
                <div key={m.requirement_id} className="card" style={{ marginBottom: 10, background: 'var(--bg-mint)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{m.business_name}</strong>
                    <span className="badge badge-green">{m.matchScore}% {pick('Match', 'Match', 'मेल')}</span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {m.required_quantity} {pickName(m.unit_name_en, m.unit_name_te)} • {pick('Max', 'Max', 'अधिकतम')} ₹{m.max_price}/{pickName(m.price_unit_name_en, m.price_unit_name_te)} • {m.delivery_location_text}
                  </div>
                </div>
              ))
            )}
            <button type="button" onClick={() => setMatchesModal(null)} className="btn btn-primary" style={{ marginTop: 8 }}>{t('common.cancel')}</button>
          </div>
        </div>
      )}

      {/* Listing History Modal */}
      {historyModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 520, maxHeight: '80vh', overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 12px' }}>{t('farmer.actions.viewHistory')}</h2>
            {historyModal.history.map((h) => (
              <div key={h.history_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ fontWeight: 700 }}>{h.change_type}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{h.remarks || ''} • {h.created_at}</div>
              </div>
            ))}
            <button type="button" onClick={() => setHistoryModal(null)} className="btn btn-primary" style={{ marginTop: 12 }}>{t('common.cancel')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
