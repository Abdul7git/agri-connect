import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ShoppingBag,
  PhoneCall,
  ShieldCheck,
  ArrowRight,
  PlusCircle,
  Package,
  CalendarClock,
  ShoppingBasket,
  MessageSquare,
  UserCog,
  Search,
  Heart,
  BarChart3,
  LayoutDashboard,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMasterData } from '../context/MasterDataContext';
import { apiRequest } from '../utils/api';
import ListingCard from '../components/ListingCard';
import SellerProductAdsStrip from '../components/SellerProductAdsStrip';

export default function LandingPage() {
  const { lang, pick, t } = useLanguage();
  const { user, farmerProfile, buyerProfile } = useAuth();
  const { categories, districts, products } = useMasterData();

  const [recentListings, setRecentListings] = useState([]);
  const [totalListings, setTotalListings] = useState(0);
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [roleStats, setRoleStats] = useState(null);

  useEffect(() => {
    apiRequest('/listings?limit=6')
      .then((d) => {
        setRecentListings(d.listings || []);
        setTotalListings(d.total || 0);
      })
      .catch(() => {});
    apiRequest('/listings?harvestStatus=UPCOMING&limit=1')
      .then((d) => setUpcomingCount(d.total || 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setRoleStats(null);
      return;
    }
    if (user.role === 'FARMER') {
      apiRequest('/farmers/dashboard').then((d) => setRoleStats(d.stats || {})).catch(() => {});
    } else if (user.role === 'BUYER') {
      apiRequest('/buyers/dashboard').then((d) => setRoleStats(d.stats || {})).catch(() => {});
    } else if (['ADMIN', 'FIELD_COORDINATOR'].includes(user.role)) {
      apiRequest('/admin/analytics').then((d) => setRoleStats(d.kpis || {})).catch(() => {});
    }
  }, [user]);

  return (
    <div style={{ paddingBottom: 48 }}>
      {/* Hero Banner OR Personalized Logged-in Home Dashboard */}
      {user ? (
        <section
          style={{
            background: 'linear-gradient(135deg, #e8f5e9 0%, #f5f9f4 70%, #ffffff 100%)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '28px 0 36px',
          }}
        >
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
              <div>
                <span className="badge badge-green" style={{ marginBottom: 8 }}>
                  <LayoutDashboard size={14} />
                  {lang === 'te' ? 'నా హోమ్ డాష్‌బోర్డ్' : 'My Home Dashboard'}
                </span>
                <h1 style={{ margin: 0, fontSize: 'clamp(1.45rem, 3vw, 2rem)', fontWeight: 800 }}>
                  {lang === 'te' ? `నమస్కారం, ${user.full_name}` : `Welcome, ${user.full_name}`}
                </h1>
                <div style={{ color: 'var(--text-secondary)', fontWeight: 600, marginTop: 4 }}>
                  {user.role === 'FARMER' && farmerProfile
                    ? `${pick(farmerProfile.village_name_en, farmerProfile.village_name_te)}, ${pick(farmerProfile.mandal_name_en, farmerProfile.mandal_name_te)}, ${pick(farmerProfile.district_name_en, farmerProfile.district_name_te)}`
                    : user.role === 'BUYER' && buyerProfile
                    ? `${buyerProfile.business_name} • ${buyerProfile.address_line}`
                    : `${user.role} • AgriConnect`}
                </div>
              </div>

              <Link
                to={user.role === 'FARMER' ? '/farmer' : user.role === 'BUYER' ? '/buyer' : '/admin'}
                className="btn btn-secondary"
              >
                <LayoutDashboard size={18} />
                <span>{lang === 'te' ? 'పూర్తి డాష్‌బోర్డ్ తెరవండి' : 'Open Full Dashboard'}</span>
              </Link>
            </div>

            {/* FARMER HOME DASHBOARD */}
            {user.role === 'FARMER' && (
              <div className="grid-3">
                <Link to="/farmer/add-product" className="farmer-big-card primary-cta">
                  <PlusCircle size={28} />
                  <div style={{ fontSize: '1.02rem', fontWeight: 800 }}>{t('farmer.addNewProduct')}</div>
                  <div style={{ fontSize: '0.82rem', opacity: 0.92 }}>{t('farmer.addNewSubtitle')}</div>
                </Link>

                <Link to="/farmer/products" className="farmer-big-card">
                  <Package size={26} color="#1b7f3b" />
                  <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.myProducts')}</div>
                  <span className="badge badge-green">
                    {roleStats?.totalProducts ?? 0} {lang === 'te' ? 'పంటలు' : 'Listings'}
                  </span>
                </Link>

                <Link to="/farmer/products?filter=UPCOMING" className="farmer-big-card">
                  <CalendarClock size={26} color="#d97706" />
                  <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.upcomingHarvest')}</div>
                  <span className="badge badge-amber">
                    {roleStats?.upcomingHarvest ?? 0} {lang === 'te' ? 'రాబోయేవి' : 'Upcoming'}
                  </span>
                </Link>

                <Link to="/farmer/products?filter=AVAILABLE" className="farmer-big-card">
                  <ShoppingBasket size={26} color="#0284c7" />
                  <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.availableForSale')}</div>
                  <span className="badge badge-blue">
                    {roleStats?.availableForSale ?? 0} {lang === 'te' ? 'సిద్ధంగా' : 'Ready'}
                  </span>
                </Link>

                <Link to="/farmer/enquiries" className="farmer-big-card">
                  <MessageSquare size={26} color="#16a34a" />
                  <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.buyerEnquiries')}</div>
                  <span className="badge badge-green">
                    {roleStats?.enquiriesCount ?? 0} {lang === 'te' ? 'విచారణలు' : 'Enquiries'}
                  </span>
                </Link>

                <Link to="/farmer/profile" className="farmer-big-card">
                  <UserCog size={26} color="#6b4f2a" />
                  <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.myProfile')}</div>
                  <span className="badge badge-gray">{user.verification_status}</span>
                </Link>
              </div>
            )}

            {/* BUYER HOME DASHBOARD */}
            {user.role === 'BUYER' && (
              <div className="grid-4">
                <Link to="/marketplace" className="card card-interactive" style={{ background: 'var(--green-primary)', color: '#fff' }}>
                  <Search size={30} />
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 10 }}>{t('buyer.searchProducts')}</div>
                  <div style={{ fontSize: '0.9rem', opacity: 0.92, marginTop: 4 }}>
                    {roleStats?.nearbyFarmersCount ?? 0} {t('buyer.nearbyFarmers')}
                  </div>
                </Link>

                <Link to="/marketplace?harvestStatus=UPCOMING" className="card card-interactive">
                  <CalendarClock size={30} color="#d97706" />
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 10 }}>{t('buyer.upcomingHarvests')}</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {roleStats?.upcomingHarvestsCount ?? 0} listings
                  </div>
                </Link>

                <Link to="/buyer" className="card card-interactive">
                  <PlusCircle size={30} color="#0284c7" />
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 10 }}>{t('buyer.postRequirement')}</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {roleStats?.openRequirementsCount ?? 0} open
                  </div>
                </Link>

                <Link to="/buyer" className="card card-interactive">
                  <Heart size={30} color="#dc2626" />
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 10 }}>{t('buyer.savedFarmers')}</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {roleStats?.savedCount ?? 0} saved • {roleStats?.enquiriesCount ?? 0} enquiries
                  </div>
                </Link>
              </div>
            )}

            {/* ADMIN / FIELD COORDINATOR HOME DASHBOARD */}
            {['ADMIN', 'FIELD_COORDINATOR'].includes(user.role) && (
              <div className="grid-4">
                <Link to="/admin" className="card card-interactive">
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Total Farmers</div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--green-primary)' }}>{roleStats?.totalFarmers ?? '-'}</div>
                </Link>
                <Link to="/admin" className="card card-interactive">
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Total Buyers</div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--sky-blue)' }}>{roleStats?.totalBuyers ?? '-'}</div>
                </Link>
                <Link to="/admin" className="card card-interactive">
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Active Listings</div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--green-primary)' }}>{roleStats?.activeListings ?? '-'}</div>
                </Link>
                <Link to="/admin" className="card card-interactive" style={{ background: 'var(--green-primary)', color: '#fff' }}>
                  <BarChart3 size={28} />
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 8 }}>Open Admin Console</div>
                  <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>{roleStats?.totalEnquiries ?? 0} Enquiries</div>
                </Link>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section
          style={{
            background: 'linear-gradient(135deg, #e8f5e9 0%, #f5f9f4 60%, #faf6ee 100%)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '38px 0',
          }}
        >
          <div className="container">
            <div style={{ maxWidth: 820 }}>
              <span className="badge badge-green" style={{ marginBottom: 14, fontSize: '0.9rem' }}>
                <Sprout size={16} />
                {lang === 'te'
                  ? 'గుంటూరు • కృష్ణా • బాపట్ల జిల్లాల రైతు మార్కెట్'
                  : 'Guntur • Krishna • Bapatla Direct Agri Marketplace'}
              </span>
              <h1 style={{ fontSize: 'clamp(1.85rem, 4vw, 2.8rem)', margin: '0 0 14px', lineHeight: 1.2, fontWeight: 800 }}>
                {t('auth.welcomeTitle')}
              </h1>
              <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', margin: '0 0 24px', maxWidth: 680 }}>
                {t('auth.welcomeSubtitle')}
              </p>

              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <Link to="/login?role=FARMER" className="btn btn-primary btn-lg">
                  <Sprout size={22} />
                  <span>{lang === 'te' ? 'నేను రైతును — పంట అమ్మాలి' : 'I am a Farmer — Sell Crop'}</span>
                </Link>
                <Link to="/marketplace" className="btn btn-secondary btn-lg">
                  <ShoppingBag size={22} />
                  <span>{lang === 'te' ? 'నేను కొనుగోలుదారు — పంట కొనాలి' : 'I am a Buyer — Browse Crops'}</span>
                </Link>
              </div>
            </div>

            {/* Live Marketplace Summary Dashboard */}
            <div className="grid-4" style={{ marginTop: 28 }}>
              <Link to="/marketplace" className="card card-interactive">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  {lang === 'te' ? 'అందుబాటులో ఉన్న పంటలు' : 'Active Crop Listings'}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--green-primary)', marginTop: 4 }}>{totalListings}</div>
              </Link>
              <Link to="/marketplace?harvestStatus=UPCOMING" className="card card-interactive">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  {lang === 'te' ? 'రాబోయే కోతలు' : 'Upcoming Harvests'}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--earth-amber)', marginTop: 4 }}>{upcomingCount}</div>
              </Link>
              <div className="card">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  {lang === 'te' ? 'మద్దతు ఉన్న పంట రకాలు' : 'Supported Crops'}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--sky-blue)', marginTop: 4 }}>{products.length}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  {lang === 'te' ? 'ప్రారంభ జిల్లాలు' : 'Active Districts'}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--green-primary)', marginTop: 4 }}>{districts.length}</div>
              </div>
            </div>

            {/* 3-Step Visual Promise */}
            <div className="grid-3" style={{ marginTop: 20 }}>
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-soft-green)', color: 'var(--green-primary)' }}>
                  <Sprout size={26} />
                </div>
                <div>
                  <div style={{ fontWeight: 800 }}>
                    {lang === 'te' ? '1. సులభంగా పంట నమోదు' : '1. Easy Crop Listing'}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {lang === 'te' ? 'ఫోటోలు & తెలుగు వాయిస్‌తో 2 నిమిషాల్లో' : 'Publish with photos & Telugu voice in 2 mins'}
                  </div>
                </div>
              </div>
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ padding: 12, borderRadius: 12, background: '#fef3c7', color: 'var(--earth-amber)' }}>
                  <ShieldCheck size={26} />
                </div>
                <div>
                  <div style={{ fontWeight: 800 }}>
                    {lang === 'te' ? '2. ధృవీకరించిన రైతులు & వ్యాపారులు' : '2. Verified Farmers & Buyers'}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {lang === 'te' ? 'ఫీల్డ్ కోఆర్డినేటర్ల ద్వారా నమ్మకమైన గుర్తింపు' : 'Field coordinator verified local profiles'}
                  </div>
                </div>
              </div>
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ padding: 12, borderRadius: 12, background: '#e0f2fe', color: 'var(--sky-blue)' }}>
                  <PhoneCall size={26} />
                </div>
                <div>
                  <div style={{ fontWeight: 800 }}>
                    {lang === 'te' ? '3. నేరుగా ఫోన్ & వాట్సాప్' : '3. Direct Call & WhatsApp'}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {lang === 'te' ? 'మధ్యవర్తులు లేకుండా నేరుగా ధర మాట్లాడుకోండి' : 'Negotiate directly with zero commission'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Product Categories */}
      <section className="container" style={{ marginTop: 36 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>{t('buyer.browseCategories')}</h2>
          <Link to="/marketplace" style={{ color: 'var(--green-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {lang === 'te' ? 'అన్నీ చూడండి' : 'View All'} <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid-3">
          {categories.map((cat) => (
            <Link
              key={cat.category_id}
              to={`/marketplace?categoryId=${cat.category_id}`}
              className="card card-interactive"
              style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 12 }}
            >
              <img
                src={cat.image_url}
                alt={pick(cat.category_name_en, cat.category_name_te)}
                style={{ width: 84, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                  {pick(cat.category_name_en, cat.category_name_te)}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {pick(cat.description_en, cat.description_te)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Districts */}
      <section className="container" style={{ marginTop: 36 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: '1.35rem', fontWeight: 800 }}>
          {lang === 'te' ? 'ప్రారంభ జిల్లాలు' : 'Launch Districts'}
        </h2>
        <div className="grid-3">
          {districts.map((d) => (
            <Link
              key={d.district_id}
              to={`/marketplace?districtId=${d.district_id}`}
              className="card card-interactive"
              style={{ background: 'var(--bg-mint)', borderColor: 'var(--green-border)' }}
            >
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--green-primary)' }}>
                {pick(d.district_name_en, d.district_name_te)}
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {pick(d.state_name_en, d.state_name_te)} • {lang === 'te' ? 'పంటలు చూడండి →' : 'Browse crops →'}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Harvest Listings */}
      <section className="container" style={{ marginTop: 38 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>
            {lang === 'te' ? 'తాజా పంటల వివరాలు' : 'Latest Crop Listings'}
          </h2>
          <Link to="/marketplace" className="btn btn-outline" style={{ minHeight: 42 }}>
            {t('common.search')}
          </Link>
        </div>

        <div className="grid-3">
          {recentListings.map((item) => (
            <ListingCard key={item.listing_id} listing={item} />
          ))}
        </div>

        <SellerProductAdsStrip />
      </section>
    </div>
  );
}
