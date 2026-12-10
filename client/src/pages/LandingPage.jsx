import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Landmark,
  LayoutDashboard,
  Leaf,
  Megaphone,
  PhoneCall,
  PlusCircle,
  Settings,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Sprout,
  Truck,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMasterData } from '../context/MasterDataContext';
import { apiRequest } from '../utils/api';
import ListingCard from '../components/ListingCard';

const CURATED_SPONSORED = [
  {
    id: 'curated-paddy',
    title_en: 'Paddy Seeds (High Yield)',
    title_te: 'వరి విత్తనాలు (అధిక దిగుబడి)',
    price: 1250,
    pack: '25 kg',
    img: '/home/sp-paddy-seeds.svg',
    link: '/agri-store?category=SEEDS',
  },
  {
    id: 'curated-npk',
    title_en: 'NPK 19:19:19 Fertilizer',
    title_te: 'NPK 19:19:19 ఎరువు',
    price: 1400,
    pack: '50 kg',
    img: '/home/sp-npk.svg',
    link: '/agri-store?category=FERTILIZERS',
  },
  {
    id: 'curated-sprayer',
    title_en: 'Battery Sprayer 16 L',
    title_te: 'బ్యాటరీ స్ప్రేయర్ 16 లీ',
    price: 3200,
    pack: '1 Unit',
    img: '/home/sp-sprayer.svg',
    link: '/agri-store?category=EQUIPMENT',
  },
  {
    id: 'curated-pesticide',
    title_en: 'Bio Pesticide (Organic)',
    title_te: 'సేంద్రీయ పురుగుమందు',
    price: 650,
    pack: '1 L',
    img: '/home/sp-pesticide.svg',
    link: '/agri-store?category=PESTICIDES',
  },
  {
    id: 'curated-drip',
    title_en: 'Drip Irrigation Kit (1 Acre)',
    title_te: 'డ్రిప్ ఇరిగేషన్ కిట్ (1 ఎకరం)',
    price: 12500,
    pack: '1 Kit',
    img: '/home/sp-drip.svg',
    link: '/agri-store?category=EQUIPMENT',
  },
  {
    id: 'curated-feed',
    title_en: 'Cattle Feed (Protein Rich)',
    title_te: 'పశువుల దాణా (ప్రోటీన్)',
    price: 980,
    pack: '50 kg',
    img: '/home/sp-cattlefeed.svg',
    link: '/agri-store',
  },
];

function LivestockTileIcon() {
  return (
    <svg width="36" height="30" viewBox="0 0 48 38" fill="none" aria-hidden="true">
      <path
        d="M9 14c0-2.5 2-4 5-4h16c4 0 7 2 8 6l4 2c1 .5 1.5 1.8 1 2.8l-1 2c-.4.8-1.4 1.2-2.2.8L38 22.8V33a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-6H17v6a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V21.5L7.5 24A1.5 1.5 0 0 1 5 22.8V18c0-2.2 1.8-4 4-4Zm29-5c1.5-2 3.5-2.5 5-2-.6 1.8-1.7 3-3.2 3.5L38 9Z"
        fill="#a16247"
      />
    </svg>
  );
}

export default function LandingPage() {
  const { lang, pick, t } = useLanguage();
  const { user } = useAuth();
  const { categories, districts } = useMasterData();
  const location = useLocation();
  const navigate = useNavigate();

  const [slideIdx, setSlideIdx] = useState(0);
  const [recentListings, setRecentListings] = useState([]);
  const [storeProducts, setStoreProducts] = useState([]);
  const [favorites, setFavorites] = useState({});
  const [infoModal, setInfoModal] = useState(null); // 'SCHEMES' | 'SERVICES' | null
  const adsTrackRef = useRef(null);

  const livestockCat = categories.find((c) => c.category_code === 'LIVESTOCK');
  const livestockLink =
    user?.role === 'FARMER'
      ? '/farmer/livestock-multi'
      : livestockCat
      ? `/marketplace?categoryId=${livestockCat.category_id}`
      : '/marketplace';

  const heroSlides = [
    {
      id: 'seeds',
      badge: lang === 'te' ? 'మాన్సూన్ స్పెషల్' : 'Monsoon Special',
      title: lang === 'te' ? 'ప్రీమియం విత్తనాలు' : 'Premium Seeds',
      subPrefix: lang === 'te' ? 'గరిష్టంగా' : 'Upto',
      highlight: lang === 'te' ? '25% తగ్గింపు' : '25% OFF',
      cta: lang === 'te' ? 'ఇప్పుడే కొనండి' : 'Buy Now',
      to: '/agri-store?category=SEEDS',
      img: '/home/hero-seeds.jpg',
      overlay: 'linear-gradient(90deg, rgba(10,36,16,0.74) 0%, rgba(10,36,16,0.42) 45%, rgba(10,36,16,0.04) 72%)',
    },
    {
      id: 'produce',
      badge: lang === 'te' ? 'నేరుగా రైతు నుండి' : 'Direct Farm Trade',
      title: lang === 'te' ? 'తాజా పంటల మార్కెట్' : 'Fresh Harvest Marketplace',
      subPrefix: lang === 'te' ? 'జీరో కమిషన్' : 'Zero Commission •',
      highlight: lang === 'te' ? 'నేరుగా అమ్మకం' : 'Verified Buyers',
      cta: lang === 'te' ? 'పంటలు చూడండి' : 'Explore Crops',
      to: '/marketplace',
      img: '/home/hero-seeds.jpg',
      overlay: 'linear-gradient(90deg, rgba(20,62,32,0.82) 0%, rgba(20,62,32,0.48) 52%, rgba(20,62,32,0.12) 85%)',
    },
    {
      id: 'livestock',
      badge: lang === 'te' ? 'పాడి & పశుసంపద' : 'Dairy & Livestock',
      title: lang === 'te' ? 'ఆవులు, గేదెలు & కోళ్లు' : 'Quality Dairy Cattle & Livestock',
      subPrefix: lang === 'te' ? 'జాతి, పాలు & చూడి వివరాలతో' : 'With Breed & Milk Yield •',
      highlight: lang === 'te' ? 'ప్రత్యేక జాబితాలు' : 'Direct Farm Deals',
      cta: user?.role === 'FARMER' ? (lang === 'te' ? 'పశువులు చేర్చండి' : 'Add Livestock') : (lang === 'te' ? 'పశువులు చూడండి' : 'Browse Livestock'),
      to: livestockLink,
      img: '/home/promo-tractor.jpg',
      overlay: 'linear-gradient(90deg, rgba(30,41,59,0.78) 0%, rgba(20,83,45,0.52) 55%, rgba(20,83,45,0.12) 85%)',
    },
    {
      id: 'ai',
      badge: lang === 'te' ? 'AI వ్యవసాయ సలహా' : 'Smart Farming',
      title: lang === 'te' ? 'పంట రక్షణ & వాతావరణం' : 'AI Crop Doctor & Alerts',
      subPrefix: lang === 'te' ? 'తెలుగులో తక్షణ సూచనలు' : 'Instant Leaf Scan •',
      highlight: lang === 'te' ? 'ఉచిత సేవ' : '24x7 Advisory',
      cta: lang === 'te' ? 'సలహా పొందండి' : 'Ask AI Assistant',
      to: '/ai-assistant',
      img: '/home/promo-advisory.jpg',
      overlay: 'linear-gradient(90deg, rgba(6,52,25,0.86) 0%, rgba(6,52,25,0.45) 55%, rgba(6,52,25,0.1) 90%)',
    },
  ];

  useEffect(() => {
    apiRequest('/listings?limit=6')
      .then((d) => setRecentListings(d.listings || []))
      .catch(() => {});
    apiRequest('/agri-store/products?sort=recent')
      .then((d) => setStoreProducts(d.products || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.replace('#', ''));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  // Combine real approved store products (excluding obvious single-letter/test entries) with curated showcase products
  const liveCards = storeProducts
    .filter((p) => p.product_name_en && p.product_name_en.trim().length > 2)
    .map((p) => ({
      id: `live-${p.listing_id}`,
      title_en: p.product_name_en,
      title_te: p.product_name_te || p.product_name_en,
      price: Number(p.selling_price),
      pack: p.pack_size || '1 Unit',
      img: p.primary_image_url || '/crops/cat-commercial.svg',
      link: `/agri-store?category=${encodeURIComponent(p.category_code || '')}`,
    }));

  const sponsoredCards = [...CURATED_SPONSORED.slice(0, 6)];
  liveCards.forEach((liveItem, i) => {
    if (i < sponsoredCards.length) {
      // Keep the crisp 6-card balance while mixing in real verified seller listings after the primary showcase
      sponsoredCards.push(liveItem);
    }
  });

  const scrollSponsored = (dir) => {
    if (!adsTrackRef.current) return;
    adsTrackRef.current.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  const toggleFav = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const currentSlide = heroSlides[slideIdx];

  const quickTiles = [
    {
      key: 'sell',
      label: lang === 'te' ? 'పంట అమ్మండి' : 'Sell Produce',
      sub: '',
      bg: '#fff3df',
      icon: <ShoppingBasket size={30} color="#d97706" />,
      onClick: () => navigate(user?.role === 'FARMER' ? '/farmer/add-product' : '/login?role=FARMER'),
    },
    {
      key: 'buy',
      label: lang === 'te' ? 'పంట కొనండి' : 'Buy Produce',
      sub: '',
      bg: '#dff7e8',
      icon: <ShoppingCart size={30} color="#16a34a" />,
      onClick: () => navigate('/marketplace'),
    },
    {
      key: 'inputs',
      label: lang === 'te' ? 'వ్యవసాయ ఇన్‌పుట్స్' : 'Inputs',
      sub: lang === 'te' ? '(విత్తనాలు, ఎరువులు, మందులు)' : '(Seeds, Fertilizers, Pesticides)',
      bg: '#e9f9d8',
      icon: <Leaf size={30} color="#22c55e" />,
      onClick: () => navigate('/agri-store'),
    },
    {
      key: 'livestock',
      label: lang === 'te' ? 'పశుసంపద' : 'Livestock',
      sub: '',
      bg: '#fde8ef',
      icon: <LivestockTileIcon />,
      onClick: () => navigate(livestockLink),
    },
    {
      key: 'services',
      label: lang === 'te' ? 'సేవలు' : 'Services',
      sub: lang === 'te' ? '(బీమా, సలహా, రవాణా)' : '(Insurance, Advisory, Transport)',
      bg: '#f1e8ff',
      icon: <Settings size={30} color="#9333ea" />,
      onClick: () => setInfoModal('SERVICES'),
    },
    {
      key: 'schemes',
      label: lang === 'te' ? 'ప్రభుత్వ పథకాలు' : 'Government Schemes',
      sub: '',
      bg: '#e5effa',
      icon: <Landmark size={30} color="#334155" />,
      onClick: () => setInfoModal('SCHEMES'),
    },
  ];

  const dashboardPath = user
    ? user.role === 'FARMER'
      ? '/farmer'
      : user.role === 'BUYER'
      ? '/buyer'
      : user.role === 'AGRI_SELLER'
      ? '/seller'
      : '/admin'
    : '/login';

  return (
    <div style={{ paddingBottom: 48, background: '#f7faf7' }}>
      {/* Main 3/4th Screen Container */}
      <div className="container" style={{ paddingTop: 14 }}>
        {/* Compact Signed-in Quick Bar (keeps the hero front and center even when logged in) */}
        {user && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              background: '#ffffff',
              border: '1px solid var(--green-border)',
              borderRadius: 12,
              padding: '8px 14px',
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge badge-green">
                <Sprout size={13} />
                {user.role}
              </span>
              <strong style={{ fontSize: '0.94rem' }}>
                {lang === 'te' ? `నమస్కారం, ${user.full_name}` : `Welcome, ${user.full_name}`}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {user.role === 'FARMER' && (
                <>
                  <Link to="/farmer/add-product" className="btn btn-primary" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                    <PlusCircle size={15} />
                    <span>{lang === 'te' ? 'పంట చేర్చండి' : 'Add Crop'}</span>
                  </Link>
                  <Link to="/farmer/livestock-multi" className="btn btn-secondary" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                    <span>🐄 {lang === 'te' ? 'బహుళ పశువులు' : 'Multiple Livestock'}</span>
                  </Link>
                  <Link to="/equipment-rental/list" className="btn btn-secondary" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                    <span>🚜 {lang === 'te' ? 'యంత్రం అద్దెకు పెట్టండి' : 'List Equipment for Rent'}</span>
                  </Link>
                </>
              )}
              <Link to="/equipment-rental" className="btn btn-outline" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                <span>🚜 {lang === 'te' ? 'యంత్రాల అద్దె' : 'Rent Equipment'}</span>
              </Link>
              <Link to={dashboardPath} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                <LayoutDashboard size={15} />
                <span>{lang === 'te' ? 'డాష్‌బోర్డ్' : 'Open Dashboard'}</span>
              </Link>
            </div>
          </div>
        )}

        {/* ROW 1: Hero Carousel (Left) + 2 Promo Cards (Right) */}
        <section className="home-hero-grid">
          {/* Left Hero Carousel */}
          <div
            className="home-hero-card"
            style={{
              position: 'relative',
              minHeight: 318,
              borderRadius: 20,
              overflow: 'hidden',
              boxShadow: '0 16px 36px rgba(15, 23, 42, 0.11)',
              background: '#14532d',
            }}
          >
            <img
              src={currentSlide.img}
              alt={currentSlide.title}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            <div style={{ position: 'absolute', inset: 0, background: currentSlide.overlay }} />

            <div
              style={{
                position: 'relative',
                zIndex: 2,
                height: '100%',
                minHeight: 304,
                padding: '28px 54px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                maxWidth: 480,
              }}
            >
              <span
                style={{
                  background: '#fde047',
                  color: '#111827',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  padding: '5px 16px',
                  borderRadius: 999,
                  marginBottom: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
              >
                {currentSlide.badge}
              </span>

              <h1
                style={{
                  margin: 0,
                  color: '#ffffff',
                  fontSize: 'clamp(1.85rem, 3.1vw, 2.55rem)',
                  fontWeight: 800,
                  lineHeight: 1.12,
                  textShadow: '0 2px 10px rgba(0,0,0,0.28)',
                }}
              >
                {currentSlide.title}
              </h1>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginTop: 10,
                  marginBottom: 20,
                }}
              >
                <span style={{ color: '#ffffff', fontSize: 'clamp(1.25rem, 2.2vw, 1.8rem)', fontWeight: 700 }}>
                  {currentSlide.subPrefix}
                </span>
                <span
                  style={{
                    background: '#fde047',
                    color: '#111827',
                    fontWeight: 900,
                    fontSize: 'clamp(1.1rem, 1.8vw, 1.4rem)',
                    padding: '4px 14px',
                    borderRadius: 10,
                  }}
                >
                  {currentSlide.highlight}
                </span>
              </div>

              <Link
                to={currentSlide.to}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#ffffff',
                  color: '#14532d',
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  padding: '10px 22px',
                  borderRadius: 999,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                }}
              >
                <span>{currentSlide.cta}</span>
                <ArrowRight size={17} />
              </Link>
            </div>

            {/* Left / Right Carousel Arrows */}
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
              aria-label="Previous slide"
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 3,
                width: 34,
                height: 34,
                borderRadius: 999,
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                color: '#111827',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
              aria-label="Next slide"
              style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 3,
                width: 34,
                height: 34,
                borderRadius: 999,
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                color: '#111827',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}
            >
              <ChevronRight size={18} />
            </button>

            {/* Bottom Pagination Dots */}
            <div
              style={{
                position: 'absolute',
                bottom: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 3,
                display: 'flex',
                gap: 6,
              }}
            >
              {heroSlides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  style={{
                    width: idx === slideIdx ? 18 : 8,
                    height: 8,
                    borderRadius: 999,
                    border: 'none',
                    background: idx === slideIdx ? '#ffffff' : 'rgba(255,255,255,0.55)',
                    cursor: 'pointer',
                    padding: 0,
                    transition: 'width 0.2s ease',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Right Promo Stack */}
          <div className="home-promo-stack">
            {/* Top Promo: Farm Equipment at Best Price */}
            <div
              className="home-promo-card"
              style={{
                position: 'relative',
                borderRadius: 18,
                overflow: 'hidden',
                minHeight: 152,
                background: '#e6f6e8',
                border: '1px solid #cce8d0',
                boxShadow: '0 8px 20px rgba(15,23,42,0.06)',
              }}
            >
              <img
                src="/home/promo-tractor.jpg"
                alt="Farm Equipment"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(90deg, rgba(232,248,236,0.96) 0%, rgba(232,248,236,0.82) 52%, rgba(232,248,236,0.05) 82%)',
                }}
              />
              <div style={{ position: 'relative', zIndex: 2, padding: '16px 18px', maxWidth: '62%' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#142919', lineHeight: 1.2 }}>
                  {lang === 'te' ? 'ఉత్తమ ధరలో వ్యవసాయ పరికరాలు' : 'Farm Equipment at Best Price'}
                </h2>
                <div style={{ margin: '7px 0 10px' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#fde047',
                      color: '#111827',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      padding: '2px 10px',
                      borderRadius: 999,
                    }}
                  >
                    {lang === 'te' ? 'ధృవీకరించిన విక్రేతలు' : 'Verified Sellers'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Link
                    to="/equipment-rental"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#15803d',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      padding: '6px 13px',
                      borderRadius: 999,
                      boxShadow: '0 2px 6px rgba(21,128,61,0.22)',
                    }}
                  >
                    <span>{lang === 'te' ? 'యంత్రాలు అద్దెకు' : 'Rent Equipment'}</span>
                    <ArrowRight size={14} />
                  </Link>
                  <Link
                    to={user ? '/equipment-rental/list' : '/login'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#ffffff',
                      color: '#111827',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      padding: '6px 13px',
                      borderRadius: 999,
                      border: '1px solid rgba(0,0,0,0.08)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                    }}
                  >
                    <span>{lang === 'te' ? 'అద్దెకు పెట్టండి' : 'List Equipment'}</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Bottom Promo: Dairy Cattle & Livestock */}
            <div
              className="home-promo-card"
              style={{
                position: 'relative',
                borderRadius: 18,
                overflow: 'hidden',
                minHeight: 152,
                background: '#fce7f3',
                border: '1px solid #f5d0e6',
                boxShadow: '0 8px 20px rgba(15,23,42,0.06)',
              }}
            >
              <img
                src="/home/promo-livestock.jpg"
                alt="Dairy Cattle and Livestock"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'right center' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(90deg, rgba(253,242,248,0.97) 0%, rgba(253,242,248,0.84) 50%, rgba(253,242,248,0.06) 80%)',
                }}
              />
              <div style={{ position: 'relative', zIndex: 2, padding: '16px 18px', maxWidth: '62%' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#3b152b', lineHeight: 1.2 }}>
                  {lang === 'te' ? 'నాణ్యమైన పాడి & పశుసంపద' : 'Dairy Cattle & Livestock'}
                </h2>
                <div style={{ margin: '7px 0 10px' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#fde047',
                      color: '#111827',
                      fontWeight: 800,
                      fontSize: '0.73rem',
                      padding: '2px 10px',
                      borderRadius: 999,
                    }}
                  >
                    {lang === 'te' ? 'ఆవులు • గేదెలు • మేకలు' : 'Cow • Buffalo • Poultry'}
                  </span>
                </div>
                <Link
                  to={livestockLink}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: '#ffffff',
                    color: '#111827',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
                  }}
                >
                  <span>{user?.role === 'FARMER' ? (lang === 'te' ? 'పశువులు చేర్చండి' : 'Sell Livestock') : lang === 'te' ? 'పశువులు చూడండి' : 'Explore Livestock'}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ROW 2: 6 Pastel Quick Category Tiles */}
        <section className="home-quick-grid" style={{ marginTop: 14 }}>
          {quickTiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              className="home-quick-tile"
              style={{ background: tile.bg }}
            >
              <div className="home-quick-icon-ring">
                {tile.icon}
              </div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#111827', lineHeight: 1.2 }}>
                {tile.label}
              </div>
              {tile.sub ? (
                <div style={{ fontSize: '0.73rem', color: '#475569', fontWeight: 600, marginTop: 2, lineHeight: 1.2 }}>
                  {tile.sub}
                </div>
              ) : null}
            </button>
          ))}
        </section>

        {/* ROW 3: Sponsored Products (Left) + Crop Advisory & Weather Alerts (Right) */}
        <section className="home-bottom-grid" style={{ marginTop: 14 }}>
          {/* Sponsored Products White Container */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 18,
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
              padding: '14px 16px',
              position: 'relative',
              minWidth: 0,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Megaphone size={20} color="#d97706" />
                <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#111827' }}>
                  {lang === 'te' ? 'ప్రాయోజిత ఉత్పత్తులు (Sponsored Products)' : 'Sponsored Products'}
                </h2>
              </div>
              <Link
                to="/agri-store"
                style={{ color: 'var(--green-primary)', fontWeight: 700, fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>{lang === 'te' ? 'అన్నీ చూడండి' : 'View All Ads'}</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => scrollSponsored(-1)}
                aria-label="Scroll sponsored left"
                style={{
                  position: 'absolute',
                  left: -8,
                  top: '44%',
                  transform: 'translateY(-50%)',
                  zIndex: 4,
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  boxShadow: '0 3px 10px rgba(0,0,0,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ChevronLeft size={16} />
              </button>

              <div className="home-sponsored-track" ref={adsTrackRef}>
                {sponsoredCards.map((item) => {
                  const isFav = Boolean(favorites[item.id]);
                  return (
                    <Link
                      key={item.id}
                      to={item.link}
                      className="home-sponsored-card"
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span
                            style={{
                              background: '#16a34a',
                              color: '#ffffff',
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: 5,
                            }}
                          >
                            Ad
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleFav(e, item.id)}
                            aria-label="Save product"
                            style={{ border: 'none', background: 'transparent', padding: 2, cursor: 'pointer', color: isFav ? '#dc2626' : '#64748b' }}
                          >
                            <Heart size={15} fill={isFav ? '#dc2626' : 'none'} />
                          </button>
                        </div>

                        <div
                          style={{
                            height: 84,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: 8,
                            background: '#f8faf8',
                            borderRadius: 8,
                            overflow: 'hidden',
                          }}
                        >
                          <img
                            src={item.img}
                            alt={item.title_en}
                            onError={(e) => {
                              e.currentTarget.src = '/crops/cat-commercial.svg';
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }}
                          />
                        </div>

                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            color: '#1e293b',
                            lineHeight: 1.25,
                            minHeight: 32,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {lang === 'te' ? item.title_te : item.title_en}
                        </div>
                      </div>

                      <div style={{ marginTop: 6, fontSize: '0.94rem', fontWeight: 800, color: '#16a34a' }}>
                        ₹{Number(item.price).toLocaleString('en-IN')}{' '}
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>/ {item.pack}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollSponsored(1)}
                aria-label="Scroll sponsored right"
                style={{
                  position: 'absolute',
                  right: -8,
                  top: '44%',
                  transform: 'translateY(-50%)',
                  zIndex: 4,
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  boxShadow: '0 3px 10px rgba(0,0,0,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Right Panel: Crop Advisory & Weather Alerts */}
          <Link
            to="/ai-assistant"
            className="home-advisory-card"
            style={{
              position: 'relative',
              borderRadius: 18,
              overflow: 'hidden',
              minHeight: 224,
              display: 'flex',
              alignItems: 'flex-start',
              background: '#14532d',
              boxShadow: '0 10px 24px rgba(15, 23, 42, 0.12)',
            }}
          >
            <img
              src="/home/promo-advisory.jpg"
              alt="Crop Advisory and Weather Alerts"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(90deg, rgba(8,58,28,0.92) 0%, rgba(8,58,28,0.72) 55%, rgba(8,58,28,0.08) 100%)',
              }}
            />
            <div style={{ position: 'relative', zIndex: 2, padding: '20px 18px', maxWidth: '62%' }}>
              <h2 style={{ margin: '0 0 8px', color: '#ffffff', fontSize: '1.22rem', fontWeight: 800, lineHeight: 1.2 }}>
                {lang === 'te' ? 'పంట సలహా & వాతావరణ హెచ్చరికలు' : 'Crop Advisory & Weather Alerts'}
              </h2>
              <p style={{ margin: '0 0 14px', color: 'rgba(255,255,255,0.92)', fontSize: '0.84rem', lineHeight: 1.38 }}>
                {lang === 'te'
                  ? 'తక్షణ పంట మార్గదర్శకత్వం, మార్కెట్ ధరలు & వాతావరణ అప్‌డేట్లు పొందండి'
                  : 'Get real-time crop guidance, market prices & weather updates'}
              </p>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#ffffff',
                  color: '#14532d',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  padding: '6px 12px',
                  borderRadius: 999,
                }}
              >
                <span>{lang === 'te' ? 'AI సలహా తెరవండి' : 'Open Advisory'}</span>
                <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        </section>

        {/* BELOW THE FOLD: Live Produce & Livestock Listings */}
        {recentListings.length > 0 && (
          <section style={{ marginTop: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>
                {lang === 'te' ? 'తాజా పంట & పశుసంపద జాబితాలు' : 'Latest Farm & Livestock Listings'}
              </h2>
              <Link to="/marketplace" className="btn btn-outline" style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.88rem' }}>
                {lang === 'te' ? 'మార్కెట్‌ప్లేస్ చూడండి' : 'Browse Marketplace'} <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid-3">
              {recentListings.map((item) => (
                <ListingCard key={item.listing_id} listing={item} />
              ))}
            </div>
          </section>
        )}

        {/* BELOW THE FOLD: Browse Categories & Active Districts */}
        <section style={{ marginTop: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>{t('buyer.browseCategories')}</h2>
            <Link to="/marketplace" style={{ color: 'var(--green-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {lang === 'te' ? 'అన్నీ చూడండి' : 'View All'} <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid-4">
            {categories.map((cat) => (
              <Link
                key={cat.category_id}
                to={`/marketplace?categoryId=${cat.category_id}`}
                className="card card-interactive"
                style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, minHeight: 88 }}
              >
                <img
                  src={cat.image_url}
                  alt={pick(cat.category_name_en, cat.category_name_te)}
                  style={{ width: 72, height: 62, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{pick(cat.category_name_en, cat.category_name_te)}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {pick(cat.description_en, cat.description_te)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* BELOW THE FOLD: Govt Schemes & Subsidies Summary */}
        <section id="schemes" style={{ marginTop: 32 }}>
          <div className="card" style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)', borderColor: '#bfdbfe', padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Landmark size={22} color="#1d4ed8" />
                <span>{lang === 'te' ? 'ప్రభుత్వ రైతు పథకాలు & సబ్సిడీలు' : 'Government Schemes & Subsidies'}</span>
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                {districts.slice(0, 3).map((d) => (
                  <Link key={d.district_id} to={`/marketplace?districtId=${d.district_id}`} className="badge badge-green">
                    {pick(d.district_name_en, d.district_name_te)}
                  </Link>
                ))}
              </div>
            </div>
            <div className="grid-3">
              <div className="card" style={{ padding: 14 }}>
                <strong style={{ color: '#14532d' }}>PM-KISAN & Farmer Assistance</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {lang === 'te'
                    ? 'అర్హులైన రైతులకు పంట పెట్టుబడి సహాయం కోసం వార్షిక నేరుగా నగదు బదిలీ.'
                    : 'Annual direct income support to eligible farmer families for seasonal crop inputs.'}
                </p>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <strong style={{ color: '#14532d' }}>PMFBY Crop Insurance</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {lang === 'te'
                    ? 'తక్కువ ప్రీమియం (ఖరీఫ్ 2%, రబీ 1.5%) తో వర్షాలు, కరువు & తెగుళ్ల నష్టాలకు పంట బీమా.'
                    : 'Comprehensive weather & yield risk protection at 2% Kharif / 1.5% Rabi farmer premium.'}
                </p>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <strong style={{ color: '#14532d' }}>Dairy & Farm Mechanization Subsidy</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {lang === 'te'
                    ? 'పశువుల పెంపకం (NLM) & వ్యవసాయ యంత్రాలు, డ్రిప్ ఇరిగేషన్ కిట్లపై ప్రభుత్వ సబ్సిడీ.'
                    : 'National Livestock Mission & SMAM equipment subsidy support for dairy units and farm tools.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* BELOW THE FOLD: Support Footer */}
        <section id="support" style={{ marginTop: 24 }}>
          <div className="grid-3">
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 12, background: '#dcfce7', color: '#15803d' }}>
                <ShieldCheck size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {lang === 'te' ? 'ధృవీకరించిన రైతులు & వ్యాపారులు' : 'Field-Verified Profiles'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {lang === 'te' ? 'గుంటూరు • కృష్ణా • బాపట్ల కోఆర్డినేటర్ సహాయం' : 'Guntur • Krishna • Bapatla local coordinators'}
                </div>
              </div>
            </div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 12, background: '#e0f2fe', color: '#0369a1' }}>
                <PhoneCall size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {lang === 'te' ? 'నేరుగా ఫోన్ & వాట్సాప్' : 'Zero-Commission Direct Call'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {lang === 'te' ? 'మధ్యవర్తులు లేకుండా నేరుగా ధర మాట్లాడుకోండి' : 'Connect directly with farmers, buyers & agri stores'}
                </div>
              </div>
            </div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 12, background: '#f3e8ff', color: '#7e22ce' }}>
                <Truck size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {lang === 'te' ? 'రవాణా & స్టోర్ సహాయం' : 'Kisan Call & Support'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {lang === 'te' ? 'సహాయ కేంద్రం: 1800-180-1551' : 'Toll-free Farmer Helpline: 1800-180-1551'}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Modal for Services / Government Schemes */}
      {infoModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setInfoModal(null)}
        >
          <div
            className="card"
            style={{ maxWidth: 560, width: '100%', padding: 22, borderRadius: 18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                {infoModal === 'SERVICES'
                  ? lang === 'te' ? 'వ్యవసాయ సేవలు (బీమా, సలహా, రవాణా)' : 'Agri Services (Insurance, Advisory, Transport)'
                  : lang === 'te' ? 'ప్రభుత్వ రైతు పథకాలు' : 'Government Schemes for Farmers'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: 999, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 10, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              {infoModal === 'SERVICES' && (
                <>
                  <div className="card" style={{ padding: 12 }}>
                    <strong>1. Crop & Livestock Insurance (PMFBY)</strong>
                    <div>Low-premium coverage against unseasonal rain, cyclone, and yield loss.</div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <strong>2. Farm Pickup & Transport</strong>
                    <div>Filter listings by Farm Pickup or Delivery-Ready traders across Guntur, Krishna & Bapatla.</div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <strong>3. AI Crop Doctor & Weather Alerts</strong>
                    <div>Instant leaf disease scan & fertilizer guidance in Telugu, English & Hindi.</div>
                  </div>
                </>
              )}
              {infoModal === 'SCHEMES' && (
                <>
                  <div className="card" style={{ padding: 12, background: '#eff6ff' }}>
                    <strong>PM-KISAN & State Farmer Assistance</strong>
                    <div>Annual direct benefit transfer to eligible landholding farmers for seasonal crop inputs.</div>
                  </div>
                  <div className="card" style={{ padding: 12, background: '#f0fdf4' }}>
                    <strong>Sub-Mission on Agricultural Mechanization (SMAM)</strong>
                    <div>Up to 40–50% subsidy on tractors, power tillers, sprayers, and drip irrigation kits.</div>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn btn-outline" onClick={() => setInfoModal(null)}>
                {lang === 'te' ? 'మూసివేయండి' : 'Close'}
              </button>
              <Link
                to={infoModal === 'SERVICES' ? '/ai-assistant' : '/marketplace'}
                className="btn btn-primary"
                onClick={() => setInfoModal(null)}
              >
                {infoModal === 'SERVICES' ? (lang === 'te' ? 'AI సహాయకుడు తెరవండి' : 'Open AI Advisory') : (lang === 'te' ? 'మార్కెట్‌ప్లేస్ తెరవండి' : 'Explore Marketplace')}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
