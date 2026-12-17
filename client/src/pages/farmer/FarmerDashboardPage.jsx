import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Package, CalendarClock, ShoppingBasket, MessageSquare, UserCog, Sparkles, BadgeCheck, Bot, Store, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import SellerProductAdsStrip from '../../components/SellerProductAdsStrip';

export default function FarmerDashboardPage() {
  const { pick, pickName, t } = useLanguage();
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
    <div className="container" style={{ padding: '16px 16px 32px' }}>
      {/* Attractive Emerald Welcome Hero */}
      <div
        className="card"
        style={{
          marginBottom: 16,
          padding: '18px 22px',
          background: 'linear-gradient(125deg, #14532d 0%, #1b7f3b 60%, #2e9c50 100%)',
          borderColor: '#14532d',
          color: '#ffffff',
          boxShadow: '0 10px 26px rgba(20, 83, 45, 0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <span
                style={{
                  background: '#fde047',
                  color: '#111827',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: 999,
                }}
              >
                {pick('Farmer Portal', 'రైతు డాష్‌బోర్డ్', 'किसान पोर्टल')}
              </span>
              <span
                className="badge"
                style={{
                  background: verificationStatus === 'VERIFIED' ? 'rgba(255,255,255,0.2)' : 'rgba(253, 224, 71, 0.22)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.3)',
                  fontSize: '0.76rem',
                }}
              >
                <BadgeCheck size={14} />
                {verificationStatus === 'VERIFIED' ? t('common.verified') : t('common.pending')}
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#ffffff' }}>
              {pick(`Welcome, ${user?.full_name || 'Farmer'}`, `నమస్కారం, ${user?.full_name || 'రైతు'}`, `नमस्ते, ${user?.full_name || 'किसान'}`)}
            </h1>
            <div style={{ color: 'rgba(255,255,255,0.88)', marginTop: 4, fontWeight: 600, fontSize: '0.92rem' }}>
              {farmerProfile
                ? `${pickName(farmerProfile.village_name_en, farmerProfile.village_name_te)}, ${pickName(farmerProfile.mandal_name_en, farmerProfile.mandal_name_te)}, ${pickName(farmerProfile.district_name_en, farmerProfile.district_name_te)}`
                : pick('Please complete your profile', 'దయచేసి మీ ప్రొఫైల్ పూర్తి చేయండి', 'कृपया अपनी प्रोफ़ाइल पूरी करें')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: 999,
                padding: '8px 14px',
                fontWeight: 700,
                fontSize: '0.86rem',
              }}
            >
              <span>{pick('Home Portal', 'హోమ్ పేజీ చూడండి', 'होम पोर्टल')}</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              to="/farmer/add-product"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#ffffff',
                color: '#14532d',
                borderRadius: 999,
                padding: '8px 16px',
                fontWeight: 800,
                fontSize: '0.86rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.16)',
              }}
            >
              <PlusCircle size={15} />
              <span>{pick('Sell Harvest', 'పంట అమ్మండి', 'फसल बेचें')}</span>
            </Link>
          </div>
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
            {stats.totalProducts} {pick('Listings', 'పంటలు', 'फसलें')} {stats.drafts > 0 ? `(+${stats.drafts} ${pick('Draft', 'డ్రాఫ్ట్', 'ड्राफ्ट')})` : ''}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('farmer.myProductsSubtitle')}</div>
        </Link>

        <Link to="/farmer/products?filter=UPCOMING" className="farmer-big-card">
          <CalendarClock size={26} color="#d97706" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.upcomingHarvest')}</div>
          <div className="badge badge-amber">
            {stats.upcomingHarvest} {pick('Upcoming', 'పంటలు', 'आगामी')}
          </div>
        </Link>

        <Link to="/farmer/products?filter=AVAILABLE" className="farmer-big-card">
          <ShoppingBasket size={26} color="#0284c7" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.availableForSale')}</div>
          <div className="badge badge-blue">
            {stats.availableForSale} {pick('Ready', 'సిద్ధంగా ఉన్నాయి', 'तैयार')}
          </div>
        </Link>

        <Link to="/farmer/enquiries" className="farmer-big-card">
          <MessageSquare size={26} color="#16a34a" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.buyerEnquiries')}</div>
          <div className="badge badge-green">
            {stats.enquiriesCount} {stats.newEnquiriesCount > 0 ? `(${stats.newEnquiriesCount} ${pick('New!', 'కొత్తవి!', 'नई!')})` : ''}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('farmer.buyerEnquiriesSubtitle')}</div>
        </Link>

        <Link to="/farmer/profile" className="farmer-big-card">
          <UserCog size={26} color="#6b4f2a" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>{t('farmer.myProfile')}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {pick('Farms, KYC & Privacy', 'పొలం వివరాలు & ధృవీకరణ', 'खेत विवरण और सत्यापन')}
          </div>
        </Link>

        <Link
          to="/ai-assistant"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', borderColor: '#86efac' }}
        >
          <Bot size={28} color="#15803d" />
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#14532d' }}>
            {pick('AI Farming Assistant', 'AI వ్యవసాయ సహాయకుడు', 'AI कृषि सहायक')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#166534' }}>
            {pick(
              'Crop Disease • Pests • Weather • Voice',
              'తెగుళ్ల గుర్తింపు • ఎరువులు • వాతావరణం • వాయిస్',
              'रोग व कीट पहचान • उर्वरक • मौसम • वॉयस'
            )}
          </div>
        </Link>

        <Link
          to="/agri-store"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', borderColor: '#93c5fd' }}
        >
          <Store size={28} color="#1d4ed8" />
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#1e3a8a' }}>
            {pick('Agricultural Store', 'వ్యవసాయ దుకాణం (Agri Store)', 'कृषि इनपुट स्टोर')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#1e40af' }}>
            {pick(
              'Seeds • Fertilizers • Pesticides • Tools',
              'విత్తనాలు • ఎరువులు • పురుగుమందులు • పరికరాలు',
              'बीज • उर्वरक • कीटनाशक • कृषि उपकरण'
            )}
          </div>
        </Link>

        <Link
          to="/farmer/livestock-multi"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fde68a 100%)', borderColor: '#f59e0b' }}
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>🐄</span>
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#92400e' }}>
            {pick('Multiple Livestock', 'బహుళ పశుసంపద అమ్మకం', 'पशुपालन (Multiple Livestock)')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#b45309' }}>
            {pick(
              'Separate price, breed & photos per animal',
              'ప్రతి ఆవు/గేదె/కోడికి వేర్వేరు ధర & ఫోటోలు',
              'प्रत्येक पशु के लिए अलग मूल्य और फोटो'
            )}
          </div>
        </Link>

        <Link
          to="/equipment-rental"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', borderColor: '#34d399' }}
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>🚜</span>
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#065f46' }}>
            {pick('Rent Farm Equipment', 'యంత్రం అద్దెకు తీసుకోండి', 'कृषि यंत्र किराए पर लें')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#047857' }}>
            {pick(
              'Book tractors, harvesters, drones & tools nearby',
              'ట్రాక్టర్లు, రోటవేటర్లు, హార్వెస్టర్లు & డ్రోన్లు',
              'आस-पास ट्रैक्टर, हार्वेस्टर, ड्रोन और उपकरण बुक करें'
            )}
          </div>
        </Link>

        <Link
          to="/equipment-rental/list"
          className="farmer-big-card"
          style={{ background: 'linear-gradient(135deg, #fefce8 0%, #fef08a 100%)', borderColor: '#eab308' }}
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>🛠️</span>
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#713f12' }}>
            {pick('List Equipment for Rent', 'యంత్రాన్ని అద్దెకు పెట్టండి', 'अपना यंत्र किराए पर दें')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#854d0e' }}>
            {pick(
              'Register machinery & earn daily/hourly income',
              'మీ వ్యవసాయ యంత్రాలతో అద్దె ఆదాయం పొందండి',
              'अपनी मशीनरी पंजीकृत करें और दैनिक/प्रति घंटा आय कमाएं'
            )}
          </div>
        </Link>

        <Link to="/equipment-rental/owner" className="farmer-big-card">
          <span style={{ fontSize: 26, lineHeight: 1 }}>📋</span>
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>
            {pick('Equipment Owner Portal', 'యజమాని అద్దె డాష్‌బోర్డ్', 'यंत्र मालिक डैशबोर्ड')}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {pick('Manage requests, availability & earnings', 'బుకింగ్‌లు, ఆదాయం & లభ్యత', 'बुकिंग अनुरोध, उपलब्धता और आय प्रबंधित करें')}
          </div>
        </Link>

        <Link to="/equipment-rental/my-bookings" className="farmer-big-card">
          <CalendarClock size={26} color="#0284c7" />
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>
            {pick('My Equipment Rentals', 'నా యంత్ర బుకింగ్‌లు', 'मेरी यंत्र बुकिंग')}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {pick('Track bookings, handover & reviews', 'అద్దె స్థితి, హ్యాండోవర్ & రేటింగ్', 'किराए की स्थिति, हैंडओवर और समीक्षाएं ट्रैक करें')}
          </div>
        </Link>
      </div>

      {/* Live Buyer Requirements Feed for Farmers */}
      {openRequirements.length > 0 && (
        <div className="card" style={{ marginTop: 28 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 800 }}>
            <Sparkles size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--earth-amber)' }} />
            {pick('Active Buyer Purchase Requirements', 'ప్రస్తుతం కొనుగోలుదారులకు కావాల్సిన పంటలు', 'खरीदारों की वर्तमान खरीद आवश्यकताएं')}
          </h2>
          <div className="grid-3">
            {openRequirements.map((r) => (
              <div key={r.requirement_id} className="card" style={{ background: 'var(--bg-mint)', padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                  {pickName(r.product_name_en, r.product_name_te)}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {r.business_name} • {pickName(r.district_name_en, r.district_name_te)}
                </div>
                <div style={{ marginTop: 8, fontWeight: 700, color: 'var(--green-primary)' }}>
                  {r.required_quantity} {pickName(r.unit_name_en, r.unit_name_te)} • ₹{r.max_price}/{pickName(r.price_unit_name_en, r.price_unit_name_te)}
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
