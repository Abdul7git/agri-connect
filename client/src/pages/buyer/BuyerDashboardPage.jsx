import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, PlusCircle, Heart, MessageSquare, Sparkles, CalendarClock, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import ListingCard from '../../components/ListingCard';
import SellerProductAdsStrip from '../../components/SellerProductAdsStrip';

const CATEGORY_DESC_HI = {
  SPICES: 'गुंटूर मिर्च, हल्दी और सुगंधित मसाले',
  GRAINS: 'सोना मसूरी, स्वर्णा धान, मक्का और बाजरा',
  PULSES: 'उड़द, मूंग, चना और अरहर दाल',
  COMMERCIAL: 'कपास, मूंगफली और गन्ना',
  VEGETABLES: 'ताज़ा टमाटर, बैंगन, भिंडी और प्याज',
  FRUITS: 'केला, आम, नारियल और पपीता',
  LIVESTOCK: 'डेयरी गाय, मुर्रा भैंस, बकरी, भेड़ और मुर्गीपालन',
};

export default function BuyerDashboardPage() {
  const { pick, pickName, t } = useLanguage();
  const { user, buyerProfile } = useAuth();
  const { categories, products, units, grades, districts } = useMasterData();

  const [tab, setTab] = useState('OVERVIEW'); // OVERVIEW | REQUIREMENTS | SAVED | ENQUIRIES
  const [stats, setStats] = useState({});
  const [farmerListings, setFarmerListings] = useState([]);
  const [myRequirements, setMyRequirements] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [matchedListings, setMatchedListings] = useState([]);
  const [banner, setBanner] = useState('');

  const [reqForm, setReqForm] = useState({
    categoryId: '',
    productId: '',
    requiredQuantity: '',
    unitId: '',
    minPrice: '',
    maxPrice: '',
    priceUnitId: '',
    preferredGradeId: '',
    requiredByDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    deliveryDistrictId: '',
    deliveryLocationText: '',
    maxDistanceKm: 100,
    notes: '',
  });

  const loadAll = () => {
    apiRequest('/buyers/dashboard').then((d) => setStats(d.stats || {})).catch(() => {});
    apiRequest('/listings?limit=12').then((d) => setFarmerListings(d.listings || [])).catch(() => {});
    apiRequest('/requirements?mine=true').then((d) => setMyRequirements(d.requirements || [])).catch(() => {});
    apiRequest('/buyers/favourites').then((d) => setFavourites(d.favourites || [])).catch(() => {});
    apiRequest('/enquiries/buyer').then((d) => setEnquiries(d.enquiries || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setReqForm((prev) => ({
      ...prev,
      categoryId: prev.categoryId || String(categories[0]?.category_id || ''),
      unitId: prev.unitId || String(units.find((u) => u.unit_code === 'QUINTAL')?.unit_id || units[0]?.unit_id || ''),
      priceUnitId: prev.priceUnitId || String(units.find((u) => u.unit_code === 'QUINTAL')?.unit_id || units[0]?.unit_id || ''),
      deliveryDistrictId: prev.deliveryDistrictId || String(buyerProfile?.district_id || districts[0]?.district_id || ''),
      deliveryLocationText: prev.deliveryLocationText || buyerProfile?.address_line || '',
    }));
  }, [categories, units, districts, buyerProfile]);

  const handlePostRequirement = async (e) => {
    e.preventDefault();
    const res = await apiRequest('/requirements', {
      method: 'POST',
      body: {
        categoryId: Number(reqForm.categoryId),
        productId: Number(reqForm.productId),
        requiredQuantity: Number(reqForm.requiredQuantity),
        unitId: Number(reqForm.unitId),
        minPrice: reqForm.minPrice ? Number(reqForm.minPrice) : null,
        maxPrice: Number(reqForm.maxPrice),
        priceUnitId: Number(reqForm.priceUnitId),
        preferredGradeId: reqForm.preferredGradeId ? Number(reqForm.preferredGradeId) : null,
        requiredByDate: reqForm.requiredByDate,
        deliveryDistrictId: Number(reqForm.deliveryDistrictId),
        deliveryLocationText: reqForm.deliveryLocationText,
        maxDistanceKm: Number(reqForm.maxDistanceKm),
        notes: reqForm.notes || null,
      },
    });
    setMatchedListings(res.matches || []);
    setBanner(
      pick(res.en, res.te, res.hi || 'आपकी खरीद आवश्यकता सफलतापूर्वक पोस्ट हो गई है!') +
        ` (${res.matchesCount} ${pick('matching listings found', 'సరిపోయే పంటలు లభించాయి', 'मेल खाने वाली फसलें मिलीं')})`
    );
    loadAll();
  };

  const viewMatchesForReq = async (reqId) => {
    const res = await apiRequest(`/requirements/${reqId}/matches`);
    setMatchedListings(res.matches || []);
  };

  const filteredProducts = products.filter((p) => String(p.category_id) === String(reqForm.categoryId));
  const livestockCategory = categories.find((c) => c.category_code === 'LIVESTOCK');

  return (
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, #e8f5e9 0%, #ffffff 100%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800 }}>
            {buyerProfile?.business_name || user?.full_name} — {t('buyer.dashboardTitle')}
          </h1>
          <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            {buyerProfile?.buyer_category} • {buyerProfile?.address_line}
          </div>
        </div>
        {livestockCategory && (
          <Link
            to={`/marketplace?categoryId=${livestockCategory.category_id}`}
            className="btn"
            style={{ background: '#fef3c7', color: '#92400e', border: '1.5px solid #f59e0b', fontWeight: 800 }}
          >
            🐄 {pick('Buy Livestock (Cows, Goats...)', 'పశుసంపద కొనండి (Livestock)', 'पशुधन खरीदें (Livestock)')}
          </Link>
        )}
      </div>

      {banner && <div className="alert alert-success">{banner}</div>}

      {/* Quick Action Cards */}
      <div className="grid-4" style={{ marginBottom: 22 }}>
        <Link to="/marketplace" className="card card-interactive" style={{ background: 'var(--green-primary)', color: '#fff' }}>
          <Search size={28} />
          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 8 }}>{t('buyer.searchProducts')}</div>
          <div style={{ fontSize: '0.88rem', opacity: 0.9 }}>{stats.nearbyFarmersCount || 0} {t('buyer.nearbyFarmers')}</div>
        </Link>

        <Link to="/marketplace?harvestStatus=UPCOMING" className="card card-interactive">
          <CalendarClock size={28} color="#d97706" />
          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 8 }}>{t('buyer.upcomingHarvests')}</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{stats.upcomingHarvestsCount || 0} {pick('listings', 'పంటలు', 'फसलें')}</div>
        </Link>

        <button type="button" onClick={() => setTab('REQUIREMENTS')} className="card card-interactive" style={{ textAlign: 'left' }}>
          <PlusCircle size={28} color="#0284c7" />
          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 8 }}>{t('buyer.postRequirement')}</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{stats.openRequirementsCount || 0} {pick('open', 'తెరిచి ఉన్నాయి', 'सक्रिय')}</div>
        </button>

        <button type="button" onClick={() => setTab('SAVED')} className="card card-interactive" style={{ textAlign: 'left' }}>
          <Heart size={28} color="#dc2626" />
          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 8 }}>{t('buyer.savedFarmers')}</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{stats.savedCount || 0} {pick('saved', 'సేవ్ చేసినవి', 'सहेजी गई')}</div>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setTab('OVERVIEW')} className={`btn ${tab === 'OVERVIEW' ? 'btn-primary' : 'btn-outline'}`}>
          {t('buyer.browseCategories')}
        </button>
        <button type="button" onClick={() => setTab('REQUIREMENTS')} className={`btn ${tab === 'REQUIREMENTS' ? 'btn-primary' : 'btn-outline'}`}>
          {t('buyer.postRequirement')} ({myRequirements.length})
        </button>
        <button type="button" onClick={() => setTab('SAVED')} className={`btn ${tab === 'SAVED' ? 'btn-primary' : 'btn-outline'}`}>
          {t('buyer.savedFarmers')} ({favourites.length})
        </button>
        <button type="button" onClick={() => setTab('ENQUIRIES')} className={`btn ${tab === 'ENQUIRIES' ? 'btn-primary' : 'btn-outline'}`}>
          <MessageSquare size={17} /> {t('buyer.myEnquiries')} ({enquiries.length})
        </button>
      </div>

      {tab === 'OVERVIEW' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                {pick('Crops Provided by Farmers', 'రైతులు అందుబాటులో ఉంచిన పంటలు', 'किसानों द्वारा उपलब्ध फसलें')}
              </h2>
              <Link to="/marketplace" className="btn btn-outline" style={{ minHeight: 38 }}>
                {t('common.search')}
              </Link>
            </div>
            <div className="grid-3">
              {farmerListings.map((item) => (
                <ListingCard key={item.listing_id} listing={item} />
              ))}
            </div>
          </div>

          <div>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800 }}>{t('buyer.browseCategories')}</h2>
            <div className="grid-3">
              {categories.map((c) => (
                <Link key={c.category_id} to={`/marketplace?categoryId=${c.category_id}`} className="card card-interactive" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <img src={c.image_url} alt={c.category_name_en} style={{ width: 72, height: 56, borderRadius: 10, objectFit: 'cover' }} />
                  <div>
                    <div style={{ fontWeight: 800 }}>{pickName(c.category_name_en, c.category_name_te)}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{pick(c.description_en, c.description_te, CATEGORY_DESC_HI[c.category_code] || c.description_en)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'REQUIREMENTS' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form onSubmit={handlePostRequirement} className="card">
            <h2 style={{ margin: '0 0 14px', fontSize: '1.2rem' }}>{t('buyer.postRequirement')}</h2>
            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">{pick('Category', 'వర్గం', 'श्रेणी')}</label>
                <select className="input-control" value={reqForm.categoryId} onChange={(e) => setReqForm({ ...reqForm, categoryId: e.target.value, productId: '' })}>
                  {categories.map((c) => <option key={c.category_id} value={c.category_id}>{pickName(c.category_name_en, c.category_name_te)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Product', 'పంట / ఉత్పత్తి', 'फसल / उत्पाद')}</label>
                <select className="input-control" required value={reqForm.productId} onChange={(e) => setReqForm({ ...reqForm, productId: e.target.value })}>
                  <option value="">{pick('-- Select --', '-- ఎంచుకోండి --', '-- चुनें --')}</option>
                  {filteredProducts.map((p) => <option key={p.product_id} value={p.product_id}>{pickName(p.product_name_en, p.product_name_te)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Required Quantity', 'కావాల్సిన పరిమాణం', 'आवश्यक मात्रा')}</label>
                <input type="number" step="0.5" required className="input-control" value={reqForm.requiredQuantity} onChange={(e) => setReqForm({ ...reqForm, requiredQuantity: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Unit', 'యూనిట్', 'इकाई')}</label>
                <select className="input-control" value={reqForm.unitId} onChange={(e) => setReqForm({ ...reqForm, unitId: e.target.value })}>
                  {units.map((u) => <option key={u.unit_id} value={u.unit_id}>{pickName(u.unit_name_en, u.unit_name_te)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Min Price (₹)', 'కనీస ధర (₹)', 'न्यूनतम कीमत (₹)')}</label>
                <input type="number" className="input-control" value={reqForm.minPrice} onChange={(e) => setReqForm({ ...reqForm, minPrice: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Max Price (₹)', 'గరిష్ట ధర (₹)', 'अधिकतम कीमत (₹)')}</label>
                <input type="number" required className="input-control" value={reqForm.maxPrice} onChange={(e) => setReqForm({ ...reqForm, maxPrice: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Required By Date', 'కావాల్సిన తేదీ', 'आवश्यक तिथि')}</label>
                <input type="date" required className="input-control" value={reqForm.requiredByDate} onChange={(e) => setReqForm({ ...reqForm, requiredByDate: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Preferred Quality', 'కోరుకున్న నాణ్యత', 'पसंदीदा गुणवत्ता')}</label>
                <select className="input-control" value={reqForm.preferredGradeId} onChange={(e) => setReqForm({ ...reqForm, preferredGradeId: e.target.value })}>
                  <option value="">{pick('Any Grade', 'ఏదైనా గ్రేడ్', 'कोई भी ग्रेड')}</option>
                  {grades.map((g) => <option key={g.grade_id} value={g.grade_id}>{pickName(g.grade_name_en, g.grade_name_te)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Delivery District', 'డెలివరీ జిల్లా', 'डिलीवरी जिला')}</label>
                <select className="input-control" value={reqForm.deliveryDistrictId} onChange={(e) => setReqForm({ ...reqForm, deliveryDistrictId: e.target.value })}>
                  {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Search Radius (KM)', 'వెతుకు దూరం (KM)', 'खोज दायरा (KM)')}</label>
                <select className="input-control" value={reqForm.maxDistanceKm} onChange={(e) => setReqForm({ ...reqForm, maxDistanceKm: e.target.value })}>
                  <option value="25">{pick('25 KM', '25 కి.మీ', '25 किमी')}</option>
                  <option value="50">{pick('50 KM', '50 కి.మీ', '50 किमी')}</option>
                  <option value="100">{pick('100 KM', '100 కి.మీ', '100 किमी')}</option>
                  <option value="200">{pick('200 KM', '200 కి.మీ', '200 किमी')}</option>
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Delivery Location', 'డెలివరీ ప్రదేశం', 'डिलीवरी स्थान')}</label>
              <input type="text" required className="input-control" value={reqForm.deliveryLocationText} onChange={(e) => setReqForm({ ...reqForm, deliveryLocationText: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              <Sparkles size={18} /> {pick('Publish & Notify Matching Farmers', 'ప్రచురించండి & సరిపోయే రైతులకు తెలియజేయండి', 'प्रकाशित करें और उपयुक्त किसानों को सूचित करें')}
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card">
              <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem' }}>{pick('My Posted Requirements', 'నేను పోస్ట్ చేసిన అవసరాలు', 'मेरी पोस्ट की गई आवश्यकताएं')}</h2>
              {myRequirements.map((r) => (
                <div key={r.requirement_id} className="card" style={{ marginBottom: 10, background: 'var(--bg-mint)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{pickName(r.product_name_en, r.product_name_te)}</strong>
                    <span className="badge badge-green">
                      {r.requirement_status === 'OPEN'
                        ? pick('OPEN', 'తెరిచి ఉంది', 'सक्रिय')
                        : r.requirement_status === 'FULFILLED'
                        ? pick('FULFILLED', 'పూర్తయింది', 'पूर्ण')
                        : r.requirement_status === 'CLOSED'
                        ? pick('CLOSED', 'మూసివేయబడింది', 'बंद')
                        : r.requirement_status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {r.required_quantity} {pickName(r.unit_name_en, r.unit_name_te)} • {pick('Max', 'గరిష్టం', 'अधिकतम')} ₹{r.max_price}/{pickName(r.price_unit_name_en, r.price_unit_name_te)} • <MapPin size={13} /> {r.delivery_location_text}
                  </div>
                  <button type="button" onClick={() => viewMatchesForReq(r.requirement_id)} className="btn btn-secondary" style={{ marginTop: 8, minHeight: 38 }}>
                    <Sparkles size={15} /> {pick('Find Matching Farmers', 'సరిపోయే రైతులను వెతకండి', 'उपयुक्त किसान खोजें')}
                  </button>
                </div>
              ))}
            </div>

            {matchedListings.length > 0 && (
              <div className="card">
                <h3 style={{ margin: '0 0 12px' }}>{pick('Matched Farmer Listings', 'సరిపోయే రైతుల పంటలు', 'उपयुक्त किसान लिस्टिंग')} ({matchedListings.length})</h3>
                {matchedListings.map((m) => (
                  <Link key={m.listing_id} to={`/listings/${m.listing_id}`} className="card card-interactive" style={{ display: 'block', marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{m.farmer_name} — {pickName(m.product_name_en, m.product_name_te)}</strong>
                      <span className="badge badge-green">{m.matchScore}% {pick('Match', 'సరిపోలిక', 'मिलान')}</span>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {m.available_quantity} {pickName(m.unit_name_en, m.unit_name_te)} • ₹{m.expected_price}/{pickName(m.price_unit_name_en, m.price_unit_name_te)} • {pickName(m.district_name_en, m.district_name_te)}
                      {m.distanceKm !== null ? ` (${m.distanceKm} ${pick('km', 'కి.మీ', 'किमी')})` : ''}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'SAVED' && (
        <div className="grid-3">
          {favourites.length === 0 ? (
            <div className="card">{pick('No saved listings yet.', 'ఇంకా ఏ పంటలు సేవ్ చేయలేదు.', 'अभी तक कोई फसल सहेजी नहीं गई है।')}</div>
          ) : (
            favourites.map((f) => <ListingCard key={f.listing_id} listing={f} />)
          )}
        </div>
      )}

      {tab === 'ENQUIRIES' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong>{pickName(e.product_name_en, e.product_name_te)}</strong> — {pick('Farmer:', 'రైతు:', 'किसान:')} {e.farmer_name} ({pickName(e.district_name_en, e.district_name_te)})
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
                    {Number(e.requested_quantity) > 0
                      ? `${pick('Requested:', 'అడిగిన పరిమాణం:', 'अनुरोधित मात्रा:')} ${e.requested_quantity} ${pickName(e.unit_name_en, e.unit_name_te)}`
                      : pick('Direct Enquiry (Quantity open)', 'నేరుగా విచారణ (పరిమాణం తెరిచి ఉంది)', 'सीधी पूछताछ (मात्रा तय नहीं)')}
                    {e.offered_price ? ` • ${pick('Offered', 'ఆఫర్', 'प्रस्तावित')} ₹${e.offered_price}` : ''}
                  </div>
                </div>
                <span className="badge badge-blue">
                  {e.enquiry_status === 'NEW'
                    ? pick('NEW', 'కొత్తది', 'नया')
                    : e.enquiry_status === 'VIEWED'
                    ? pick('VIEWED', 'చూడబడింది', 'देखा गया')
                    : e.enquiry_status === 'RESPONDED'
                    ? pick('RESPONDED', 'స్పందించారు', 'उत्तर दिया गया')
                    : e.enquiry_status === 'CLOSED'
                    ? pick('CLOSED', 'మూసివేయబడింది', 'बंद')
                    : e.enquiry_status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <SellerProductAdsStrip />
    </div>
  );
}
