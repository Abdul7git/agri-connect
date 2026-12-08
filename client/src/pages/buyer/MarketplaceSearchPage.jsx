import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Navigation } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import ListingCard from '../../components/ListingCard';
import SellerProductAdsStrip from '../../components/SellerProductAdsStrip';

export default function MarketplaceSearchPage() {
  const { lang, pick, t } = useLanguage();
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
            placeholder={lang === 'te' ? 'పంట, రకం లేదా గ్రామం పేరు వెతకండి...' : 'Search crop, variety, village, or farmer...'}
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && runSearch()}
          />
          <button type="button" onClick={runSearch} className="btn btn-primary">
            <Search size={18} /> {t('common.search')}
          </button>
          <button type="button" onClick={useMyLocation} className="btn btn-secondary">
            <Navigation size={18} /> {lang === 'te' ? 'సమీప రైతులు' : 'Use My Location'}
          </button>
        </div>

        <div className="grid-4">
          <select className="input-control" value={filters.categoryId} onChange={(e) => setFilters({ ...filters, categoryId: e.target.value, productId: '', varietyId: '' })}>
            <option value="">{lang === 'te' ? 'అన్ని వర్గాలు' : 'All Categories'}</option>
            {categories.map((c) => <option key={c.category_id} value={c.category_id}>{pick(c.category_name_en, c.category_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.productId} onChange={(e) => setFilters({ ...filters, productId: e.target.value, varietyId: '' })}>
            <option value="">{lang === 'te' ? 'అన్ని పంటలు' : 'All Products'}</option>
            {filteredProducts.map((p) => <option key={p.product_id} value={p.product_id}>{pick(p.product_name_en, p.product_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.varietyId} onChange={(e) => setFilters({ ...filters, varietyId: e.target.value })} disabled={!filters.productId}>
            <option value="">{lang === 'te' ? 'అన్ని రకాలు' : 'All Varieties'}</option>
            {filteredVarieties.map((v) => <option key={v.variety_id} value={v.variety_id}>{pick(v.variety_name_en, v.variety_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.harvestStatus} onChange={(e) => setFilters({ ...filters, harvestStatus: e.target.value })}>
            <option value="">{lang === 'te' ? 'అన్ని కోత స్థితులు' : 'All Harvest Statuses'}</option>
            <option value="UPCOMING">{t('harvestStatus.UPCOMING')}</option>
            <option value="READY_FOR_HARVEST">{t('harvestStatus.READY_FOR_HARVEST')}</option>
            <option value="ALREADY_HARVESTED">{t('harvestStatus.ALREADY_HARVESTED')}</option>
          </select>

          <select className="input-control" value={filters.districtId} onChange={(e) => setFilters({ ...filters, districtId: e.target.value, mandalId: '', villageId: '' })}>
            <option value="">{lang === 'te' ? 'అన్ని జిల్లాలు' : 'All Districts'}</option>
            {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pick(d.district_name_en, d.district_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.mandalId} onChange={(e) => setFilters({ ...filters, mandalId: e.target.value, villageId: '' })} disabled={!filters.districtId}>
            <option value="">{lang === 'te' ? 'అన్ని మండలాలు' : 'All Mandals'}</option>
            {filteredMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pick(m.mandal_name_en, m.mandal_name_te)}</option>)}
          </select>

          <select className="input-control" value={filters.villageId} onChange={(e) => setFilters({ ...filters, villageId: e.target.value })} disabled={!filters.mandalId}>
            <option value="">{lang === 'te' ? 'అన్ని గ్రామాలు' : 'All Villages'}</option>
            {filteredVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pick(v.village_name_en, v.village_name_te)}</option>)}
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
            <option value="">{lang === 'te' ? 'దూరం (KM)' : 'Any Distance'}</option>
            <option value="25">Within 25 KM</option>
            <option value="50">Within 50 KM</option>
            <option value="100">Within 100 KM</option>
            <option value="200">Within 200 KM</option>
          </select>

          <select className="input-control" value={filters.gradeId} onChange={(e) => setFilters({ ...filters, gradeId: e.target.value })}>
            <option value="">{lang === 'te' ? 'అన్ని నాణ్యత గ్రేడ్లు' : 'All Quality Grades'}</option>
            {grades.map((g) => <option key={g.grade_id} value={g.grade_id}>{pick(g.grade_name_en, g.grade_name_te)}</option>)}
          </select>

          <input type="number" className="input-control" placeholder={lang === 'te' ? 'కనీస పరిమాణం' : 'Min Qty'} value={filters.minQty} onChange={(e) => setFilters({ ...filters, minQty: e.target.value })} />
          <input type="number" className="input-control" placeholder={lang === 'te' ? 'గరిష్ట ధర (₹)' : 'Max Price (₹)'} value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />

          <select className="input-control" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
            <option value="newest">{lang === 'te' ? 'కొత్తవి ముందు' : 'Sort: Newest'}</option>
            <option value="price_asc">{lang === 'te' ? 'ధర: తక్కువ నుండి ఎక్కువ' : 'Price: Low to High'}</option>
            <option value="price_desc">{lang === 'te' ? 'ధర: ఎక్కువ నుండి తక్కువ' : 'Price: High to Low'}</option>
            <option value="harvest_date">{lang === 'te' ? 'కోత తేదీ ప్రకారం' : 'Harvest Date'}</option>
            <option value="distance">{lang === 'te' ? 'దగ్గరి దూరం ప్రకారం' : 'Nearest First'}</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
            <SlidersHorizontal size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {total} {lang === 'te' ? 'పంటలు లభించాయి' : 'listings found'}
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
          {lang === 'te' ? 'ఈ ఫిల్టర్లకు సరిపోయే పంటలు లేవు.' : 'No crop listings match your selected filters.'}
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
