import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Navigation } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import ListingCard from '../../components/ListingCard';
import SellerProductAdsStrip from '../../components/SellerProductAdsStrip';

export default function MarketplaceSearchPage() {
  const { pick, pickName, t } = useLanguage();
  const { categories, products, varieties, districts, mandals, villages, grades } = useMasterData();
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    categoryId: searchParams.get('categoryId') || '',
    productId: searchParams.get('productId') || '',
    varietyId: '',
    districtId: searchParams.get('districtId') || '',
    mandalId: '',
    villageId: '',
    harvestStatus: searchParams.get('harvestStatus') || '',
    gradeId: '',
    minQty: '',
    maxPrice: '',
    harvestBefore: '',
    distanceKm: '',
    lat: '',
    lng: '',
    sort: 'newest',
  });

  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const runSearch = () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    apiRequest(`/listings?${params.toString()}`)
      .then((d) => {
        setListings(d.listings || []);
        setTotal(d.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    runSearch();
  }, [filters.categoryId, filters.productId, filters.varietyId, filters.districtId, filters.mandalId, filters.villageId, filters.harvestStatus, filters.gradeId, filters.distanceKm, filters.sort]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      // Fallback to Guntur center
      setFilters((prev) => ({ ...prev, lat: '16.3067', lng: '80.4365', distanceKm: prev.distanceKm || '50', sort: 'distance' }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFilters((prev) => ({
          ...prev,
          lat: String(pos.coords.latitude),
          lng: String(pos.coords.longitude),
          distanceKm: prev.distanceKm || '50',
          sort: 'distance',
        }));
      },
      () => {
        setFilters((prev) => ({ ...prev, lat: '16.3067', lng: '80.4365', distanceKm: prev.distanceKm || '50', sort: 'distance' }));
      }
    );
  };

  const filteredProducts = filters.categoryId
    ? products.filter((p) => String(p.category_id) === String(filters.categoryId))
    : products;
  const filteredVarieties = filters.productId
    ? varieties.filter((v) => String(v.product_id) === String(filters.productId))
    : [];
  const filteredMandals = filters.districtId
    ? mandals.filter((m) => String(m.district_id) === String(filters.districtId))
    : [];
  const filteredVillages = filters.mandalId
    ? villages.filter((v) => String(v.mandal_id) === String(filters.mandalId))
    : [];

  return (
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <h1 style={{ margin: '0 0 16px', fontSize: '1.55rem', fontWeight: 800 }}>{t('buyer.searchProducts')}</h1>

      {/* Search & Filter Panel */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            type="text"
            className="input-control"
            style={{ flex: 1, minWidth: 220 }}
            placeholder={pick('Search crop, variety, village, or farmer...', 'పంట, రకం లేదా గ్రామం పేరు వెతకండి...', 'फसल, किस्म, गाँव या किसान का नाम खोजें...')}
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && runSearch()}
          />
          <button type="button" onClick={runSearch} className="btn btn-primary">
            <Search size={18} /> {t('common.search')}
          </button>
          <button type="button" onClick={useMyLocation} className="btn btn-secondary">
            <Navigation size={18} /> {pick('Use My Location', 'సమీప రైతులు', 'मेरी लोकेशन उपयोग करें')}
          </button>
        </div>

        <div className="grid-4">
          <select className="input-control" value={filters.categoryId} onChange={(e) => setFilters({ ...filters, categoryId: e.target.value, productId: '', varietyId: '' })}>
            <option value="">{pick('All Categories', 'అన్ని వర్గాలు', 'सभी श्रेणियां')}</option>
            {categories.map((c) => <option key={c.category_id} value={c.category_id}>{pickName(c.category_name_en, c.category_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.productId} onChange={(e) => setFilters({ ...filters, productId: e.target.value, varietyId: '' })}>
            <option value="">{pick('All Products', 'అన్ని పంటలు', 'सभी फसलें')}</option>
            {filteredProducts.map((p) => <option key={p.product_id} value={p.product_id}>{pickName(p.product_name_en, p.product_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.varietyId} onChange={(e) => setFilters({ ...filters, varietyId: e.target.value })} disabled={!filters.productId}>
            <option value="">{pick('All Varieties', 'అన్ని రకాలు', 'सभी किस्में')}</option>
            {filteredVarieties.map((v) => <option key={v.variety_id} value={v.variety_id}>{pickName(v.variety_name_en, v.variety_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.harvestStatus} onChange={(e) => setFilters({ ...filters, harvestStatus: e.target.value })}>
            <option value="">{pick('All Harvest Statuses', 'అన్ని కోత స్థితులు', 'सभी कटाई स्थितियां')}</option>
            <option value="UPCOMING">{t('harvestStatus.UPCOMING')}</option>
            <option value="READY_FOR_HARVEST">{t('harvestStatus.READY_FOR_HARVEST')}</option>
            <option value="ALREADY_HARVESTED">{t('harvestStatus.ALREADY_HARVESTED')}</option>
          </select>

          <select className="input-control" value={filters.districtId} onChange={(e) => setFilters({ ...filters, districtId: e.target.value, mandalId: '', villageId: '' })}>
            <option value="">{pick('All Districts', 'అన్ని జిల్లాలు', 'सभी जिले')}</option>
            {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.mandalId} onChange={(e) => setFilters({ ...filters, mandalId: e.target.value, villageId: '' })} disabled={!filters.districtId}>
            <option value="">{pick('All Mandals', 'అన్ని మండలాలు', 'सभी मंडल')}</option>
            {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.villageId} onChange={(e) => setFilters({ ...filters, villageId: e.target.value })} disabled={!filters.mandalId}>
            <option value="">{pick('All Villages', 'అన్ని గ్రామాలు', 'सभी गाँव')}</option>
            {filteredVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pickName(v.village_name_en, v.village_name_te)}</option>)}
          </select>

          <select
            className="input-control"
            value={filters.distanceKm}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                distanceKm: e.target.value,
                lat: prev.lat || '16.3067',
                lng: prev.lng || '80.4365',
              }))
            }
          >
            <option value="">{pick('Any Distance', 'దూరం (KM)', 'कोई भी दूरी (KM)')}</option>
            <option value="25">{pick('Within 25 KM', '25 కి.మీ లోపు', '25 किमी के भीतर')}</option>
            <option value="50">{pick('Within 50 KM', '50 కి.మీ లోపు', '50 किमी के भीतर')}</option>
            <option value="100">{pick('Within 100 KM', '100 కి.మీ లోపు', '100 किमी के भीतर')}</option>
            <option value="200">{pick('Within 200 KM', '200 కి.మీ లోపు', '200 किमी के भीतर')}</option>
          </select>

          <select className="input-control" value={filters.gradeId} onChange={(e) => setFilters({ ...filters, gradeId: e.target.value })}>
            <option value="">{pick('All Quality Grades', 'అన్ని నాణ్యత గ్రేడ్లు', 'सभी गुणवत्ता ग्रेड')}</option>
            {grades.map((g) => <option key={g.grade_id} value={g.grade_id}>{pickName(g.grade_name_en, g.grade_name_te)}</option>)}
          </select>

          <input type="number" className="input-control" placeholder={pick('Min Qty', 'కనీస పరిమాణం', 'न्यूनतम मात्रा')} value={filters.minQty} onChange={(e) => setFilters({ ...filters, minQty: e.target.value })} />
          <input type="number" className="input-control" placeholder={pick('Max Price (₹)', 'గరిష్ట ధర (₹)', 'अधिकतम कीमत (₹)')} value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />

          <select className="input-control" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
            <option value="newest">{pick('Sort: Newest', 'కొత్తవి ముందు', 'क्रम: सबसे नए')}</option>
            <option value="price_asc">{pick('Price: Low to High', 'ధర: తక్కువ నుండి ఎక్కువ', 'कीमत: कम से अधिक')}</option>
            <option value="price_desc">{pick('Price: High to Low', 'ధర: ఎక్కువ నుండి తక్కువ', 'कीमत: अधिक से कम')}</option>
            <option value="harvest_date">{pick('Harvest Date', 'కోత తేదీ ప్రకారం', 'कटाई तिथि के अनुसार')}</option>
            <option value="distance">{pick('Nearest First', 'దగ్గరి దూరం ప్రకారం', 'सबसे नज़दीकी पहले')}</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
            <SlidersHorizontal size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {total} {pick('listings found', 'పంటలు లభించాయి', 'फसलें मिलीं')}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: 38 }}
            onClick={() =>
              setFilters({
                q: '', categoryId: '', productId: '', varietyId: '', districtId: '', mandalId: '', villageId: '',
                harvestStatus: '', gradeId: '', minQty: '', maxPrice: '', harvestBefore: '', distanceKm: '', lat: '', lng: '', sort: 'newest',
              })
            }
          >
            {t('common.clearFilters')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card">{t('common.loading')}</div>
      ) : listings.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          {pick('No crop listings match your selected filters.', 'ఈ ఫిల్టర్లకు సరిపోయే పంటలు లేవు.', 'आपके चुने गए फ़िल्टर से कोई फसल नहीं मिली।')}
        </div>
      ) : (
        <div className="grid-3">
          {listings.map((item) => <ListingCard key={item.listing_id} listing={item} />)}
        </div>
      )}

      <SellerProductAdsStrip />
    </div>
  );
}
