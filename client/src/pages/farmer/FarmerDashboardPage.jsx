import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Package, CalendarClock, ShoppingBasket, MessageSquare, UserCog, Sparkles, BadgeCheck, Bot, Store } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import SellerProductAdsStrip from '../../components/SellerProductAdsStrip';

export default function FarmerDashboardPage() {
  const { lang, t } = useLanguage();
  const { user, farmerProfile } = useAuth();
  const [stats, setStats] = useState({
    totalProducts: 0,
    upcomingHarvest: 0,
    availableForSale: 0,
    drafts: 0,
    enquiriesCount: 0,
    newEnquiriesCount: 0,
  });
  const [verificationStatus, setVerificationStatus] = useState('PENDING');
  const [openRequirements, setOpenRequirements] = useState([]);

  useEffect(() => {
    apiRequest('/farmers/dashboard')
      .then((d) => {
        if (d.stats) setStats(d.stats);
        if (d.verificationStatus) setVerificationStatus(d.verificationStatus);
      })
      .catch(() => {});
    apiRequest('/requirements')
      .then((d) => setOpenRequirements((d.requirements || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <div className="container" style={{ padding: '14px 16px 28px', maxWidth: 1120 }}>
      {/* Friendly Header */}
      <div className="card" style={{ marginBottom: 12, padding: '10px 16px', background: 'linear-gradient(135deg, #e8f5e9 0%, #ffffff 100%)', borderColor: 'var(--green-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>
              {lang === 'te' ? `నమస్కారం, ${user?.full_name || 'రైతు'}` : `Welcome, ${user?.full_name || 'Farmer'}`}
            </h1>
            <div style={{ color: 'var(--text-secondary)', marginTop: 4, fontWeight: 600 }}>
              {farmerProfile
                ? `${farmerProfile.village_name_te || farmerProfile.village_name_en}, ${farmerProfile.mandal_name_te || farmerProfile.mandal_name_en}, ${farmerProfile.district_name_te || farmerProfile.district_name_en}`
                : lang === 'te'
                ? 'దయచేసి మీ ప్రొఫైల్ పూర్తి చేయండి'
                : 'Please complete your profile'}
            </div>
          </div>
          <span className={`badge ${verificationStatus === 'VERIFIED' ? 'badge-green' : 'badge-amber'}`} style={{ padding: '8px 14px', fontSize: '0.92rem' }}>
            <BadgeCheck size={17} />
            {verificationStatus === 'VERIFIED' ? t('common.verified') : t('common.pending')}
          </span>
        </div>
      </div>

      {/* 8 Compact Visual Cards (2 rows of 4 on desktop so dashboard + ads fit cleanly) */}
      <div className="grid-4">
        <Link to="/farmer/add-product" className="farmer-big-card primary-cta">
          <PlusCircle size={28} />
          <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>{t('farmer.addNewProduct')}</div>
          <div style={{ fontSize: '0.82rem', opacity: 0.92 }}>{t('farmer.addNewSubtitle')}</div>
        </Link>

        <Link to="/farmer/products" className="farmer-big-card">
          <Package size={26} color="#1b7f3b" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.myProducts')}</div>
          <div className="badge badge-green">
            {stats.totalProducts} {lang === 'te' ? 'పంటలు' : 'Listings'} {stats.drafts > 0 ? `(+${stats.drafts} Draft)` : ''}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('farmer.myProductsSubtitle')}</div>
        </Link>

        <Link to="/farmer/products?filter=UPCOMING" className="farmer-big-card">
          <CalendarClock size={26} color="#d97706" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.upcomingHarvest')}</div>
          <div className="badge badge-amber">
            {stats.upcomingHarvest} {lang === 'te' ? 'పంటలు' : 'Upcoming'}
          </div>
        </Link>

        <Link to="/farmer/products?filter=AVAILABLE" className="farmer-big-card">
          <ShoppingBasket size={26} color="#0284c7" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.availableForSale')}</div>
          <div className="badge badge-blue">
            {stats.availableForSale} {lang === 'te' ? 'సిద్ధంగా ఉన్నాయి' : 'Ready'}
          </div>
        </Link>

        <Link to="/farmer/enquiries" className="farmer-big-card">
          <MessageSquare size={26} color="#16a34a" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.buyerEnquiries')}</div>
          <div className="badge badge-green">
            {stats.enquiriesCount} {stats.newEnquiriesCount > 0 ? `(${stats.newEnquiriesCount} New!)` : ''}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('farmer.buyerEnquiriesSubtitle')}</div>
        </Link>

        <Link to="/farmer/profile" className="farmer-big-card">
          <UserCog size={26} color="#6b4f2a" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.myProfile')}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {lang === 'te' ? 'పొలం వివరాలు & ధృవీకరణ' : lang === 'hi' ? 'खेत विवरण और सत्यापन' : 'Farms, KYC & Privacy'}
          </div>
        </Link>

        <Link
          to="/ai-assistant"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', borderColor: '#86efac' }}
        >
          <Bot size={28} color="#15803d" />
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#14532d' }}>
            {lang === 'te' ? 'AI వ్యవసాయ సహాయకుడు' : lang === 'hi' ? 'AI कृषि सहायक' : 'AI Farming Assistant'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#166534' }}>
            {lang === 'te'
              ? 'తెగుళ్ల గుర్తింపు • ఎరువులు • వాతావరణం • వాయిస్'
              : lang === 'hi'
              ? 'रोग व कीट पहचान • उर्वरक • मौसम • वॉयस'
              : 'Crop Disease • Pests • Weather • Voice'}
          </div>
        </Link>

        <Link
          to="/agri-store"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', borderColor: '#93c5fd' }}
        >
          <Store size={28} color="#1d4ed8" />
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#1e3a8a' }}>
            {lang === 'te' ? 'వ్యవసాయ దుకాణం (Agri Store)' : lang === 'hi' ? 'कृषि इनपुट स्टोर' : 'Agricultural Store'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#1e40af' }}>
            {lang === 'te'
              ? 'విత్తనాలు • ఎరువులు • పురుగుమందులు • పరికరాలు'
              : lang === 'hi'
              ? 'बीज • उर्वरक • कीटनाशक • कृषि उपकरण'
              : 'Seeds • Fertilizers • Pesticides • Tools'}
          </div>
        </Link>

        <Link
          to="/farmer/add-product?categoryCode=LIVESTOCK"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fde68a 100%)', borderColor: '#f59e0b' }}
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>🐄</span>
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#92400e' }}>
            {lang === 'te' ? 'పశుసంపద (Livestock)' : lang === 'hi' ? 'पशुपालन (Livestock)' : 'Sell Livestock'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#b45309' }}>
            {lang === 'te'
              ? 'ఆవులు • గేదెలు • మేకలు • గొర్రెలు • కోళ్లు'
              : lang === 'hi'
              ? 'गाय • भैंस • बकरी • भेड़ • मुर्गी'
              : 'Cows • Buffaloes • Goats • Sheep • Poultry'}
          </div>
        </Link>
      </div>

      {/* Live Buyer Requirements Feed for Farmers */}
      {openRequirements.length > 0 && (
        <div className="card" style={{ marginTop: 28 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 800 }}>
            <Sparkles size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--earth-amber)' }} />
            {lang === 'te' ? 'ప్రస్తుతం కొనుగోలుదారులకు కావాల్సిన పంటలు' : 'Active Buyer Purchase Requirements'}
          </h2>
          <div className="grid-3">
            {openRequirements.map((r) => (
              <div key={r.requirement_id} className="card" style={{ background: 'var(--bg-mint)', padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                  {lang === 'te' ? r.product_name_te : r.product_name_en}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {r.business_name} • {lang === 'te' ? r.district_name_te : r.district_name_en}
                </div>
                <div style={{ marginTop: 8, fontWeight: 700, color: 'var(--green-primary)' }}>
                  {r.required_quantity} {lang === 'te' ? r.unit_name_te : r.unit_name_en} • ₹{r.max_price}/{r.price_unit_name_en}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <SellerProductAdsStrip />
    </div>
  );
}
