import React, { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Plus, Edit3, CheckCircle2, XCircle, History, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

export default function FarmerProductsPage() {
  const { lang, pick, t } = useLanguage();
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
    setBanner(lang === 'te' ? 'పంట స్థితి నవీకరించబడింది!' : 'Listing status updated!');
    loadListings();
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    await apiRequest(`/listings/${editing.listing_id}`, {
      method: 'PUT',
      body: {
        expectedPrice: Number(editing.expected_price),
        availableQuantity: Number(editing.available_quantity),
        expectedHarvestDate: editing.expected_harvest_date,
        listingStatus: editing.listing_status === 'DRAFT' ? 'ACTIVE' : editing.listing_status,
        remarks: 'Updated by farmer',
      },
    });
    setEditing(null);
    setBanner(lang === 'te' ? 'మార్పులు సేవ్ చేయబడ్డాయి!' : 'Changes saved!');
    loadListings();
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
    <div className="container" style={{ padding: '24px 16px 64px', maxWidth: 1050 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>{t('farmer.myProducts')}</h1>
        <Link to="/farmer/add-product" className="btn btn-primary">
          <Plus size={20} />
          <span>{t('farmer.addNewProduct')}</span>
        </Link>
      </div>

      {banner && <div className="alert alert-success">{banner}</div>}

      {loading ? (
        <div className="card">{t('common.loading')}</div>
      ) : displayed.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            {lang === 'te' ? 'ఇంకా ఏ పంటలు నమోదు చేయలేదు.' : 'No crop listings yet.'}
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
                      {pick(item.product_name_en, item.product_name_te)}
                    </h3>
                    <span className={`badge ${item.listing_status === 'ACTIVE' ? 'badge-green' : item.listing_status === 'DRAFT' ? 'badge-amber' : 'badge-gray'}`}>
                      {item.listing_status}
                    </span>
                    <span className="badge badge-blue">{t(`harvestStatus.${item.harvest_status}`)}</span>
                  </div>
                  <div style={{ marginTop: 6, fontWeight: 700, color: 'var(--green-primary)', fontSize: '1.08rem' }}>
                    ₹{Number(item.expected_price).toLocaleString('en-IN')} / {pick(item.price_unit_name_en, item.price_unit_name_te)} •{' '}
                    {item.available_quantity} / {item.total_quantity} {pick(item.unit_name_en, item.unit_name_te)}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {lang === 'te' ? 'కోత తేదీ:' : 'Harvest Date:'} {item.expected_harvest_date} •{' '}
                    {lang === 'te' ? 'విచారణలు:' : 'Enquiries:'} {item.enquiries_count}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => setEditing({ ...item })} className="btn btn-secondary">
                    <Edit3 size={16} /> {t('common.edit')}
                  </button>
                  {item.listing_status === 'DRAFT' && (
                    <button type="button" onClick={() => handleQuickAction(item, 'ACTIVE')} className="btn btn-primary">
                      {lang === 'te' ? 'ప్రచురించండి' : 'Publish'}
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
          <form onSubmit={handleSaveEdit} className="card" style={{ width: '100%', maxWidth: 460 }}>
            <h2 style={{ margin: '0 0 14px' }}>{t('common.edit')} — {pick(editing.product_name_en, editing.product_name_te)}</h2>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'కొత్త ధర (₹)' : 'Price (₹)'}</label>
              <input type="number" required className="input-control" value={editing.expected_price} onChange={(e) => setEditing({ ...editing, expected_price: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'అందుబాటులో ఉన్న పరిమాణం' : 'Available Quantity'}</label>
              <input type="number" step="0.5" min="0" required className="input-control" value={editing.available_quantity} onChange={(e) => setEditing({ ...editing, available_quantity: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'కోత తేదీ' : 'Expected Harvest Date'}</label>
              <input type="date" required className="input-control" value={editing.expected_harvest_date} onChange={(e) => setEditing({ ...editing, expected_harvest_date: e.target.value })} />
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
              <p>{lang === 'te' ? 'ప్రస్తుతం సరిపోయే కొనుగోలుదారుల అవసరాలు లేవు.' : 'No matching buyer requirements right now.'}</p>
            ) : (
              matchesModal.matches.map((m) => (
                <div key={m.requirement_id} className="card" style={{ marginBottom: 10, background: 'var(--bg-mint)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{m.business_name}</strong>
                    <span className="badge badge-green">{m.matchScore}% Match</span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {m.required_quantity} {pick(m.unit_name_en, m.unit_name_te)} • Max ₹{m.max_price}/{m.price_unit_name_en} • {m.delivery_location_text}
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
