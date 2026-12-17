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
    title_hi: 'धान के बीज (अधिक उपज)',
    price: 1250,
    pack: '25 kg',
    img: '/home/sp-paddy-seeds.svg',
    link: '/agri-store?category=SEEDS',
  },
  {
    id: 'curated-npk',
    title_en: 'NPK 19:19:19 Fertilizer',
    title_te: 'NPK 19:19:19 ఎరువు',
    title_hi: 'NPK 19:19:19 उर्वरक',
    price: 1400,
    pack: '50 kg',
    img: '/home/sp-npk.svg',
    link: '/agri-store?category=FERTILIZERS',
  },
  {
    id: 'curated-sprayer',
    title_en: 'Battery Sprayer 16 L',
    title_te: 'బ్యాటరీ స్ప్రేయర్ 16 లీ',
    title_hi: 'बैटरी स्प्रेयर 16 लीटर',
    price: 3200,
    pack: '1 Unit',
    img: '/home/sp-sprayer.svg',
    link: '/agri-store?category=EQUIPMENT',
  },
  {
    id: 'curated-pesticide',
    title_en: 'Bio Pesticide (Organic)',
    title_te: 'సేంద్రీయ పురుగుమందు',
    title_hi: 'जैविक कीटनाशक',
    price: 650,
    pack: '1 L',
    img: '/home/sp-pesticide.svg',
    link: '/agri-store?category=PESTICIDES',
  },
  {
    id: 'curated-drip',
    title_en: 'Drip Irrigation Kit (1 Acre)',
    title_te: 'డ్రిప్ ఇరిగేషన్ కిట్ (1 ఎకరం)',
    title_hi: 'ड्रिप सिंचाई किट (1 एकड़)',
    price: 12500,
    pack: '1 Kit',
    img: '/home/sp-drip.svg',
    link: '/agri-store?category=EQUIPMENT',
  },
  {
    id: 'curated-feed',
    title_en: 'Cattle Feed (Protein Rich)',
    title_te: 'పశువుల దాణా (ప్రోటీన్)',
    title_hi: 'पशु आहार (प्रोटीन युक्त)',
    price: 980,
    pack: '50 kg',
    img: '/home/sp-cattlefeed.svg',
    link: '/agri-store',
  },
];

const CATEGORY_DESC_HI = {
  SPICES: 'गुंटूर मिर्च, हल्दी और सुगंधित मसाले',
  GRAINS: 'सोना मसूरी, स्वर्णा धान, मक्का और मोटे अनाज',
  PULSES: 'उड़द, मूंग, चना और अरहर दालें',
  COMMERCIAL: 'कपास, मूंगफली और गन्ना',
  VEGETABLES: 'ताज़ा टमाटर, बैंगन, भिंडी और प्याज',
  FRUITS: 'केला, आम, नारियल और पपीता',
  LIVESTOCK: 'दुधारू गाय, मुर्रा भैंस, बकरी, भेड़ और मुर्गीपालन',
};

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
  const { pick, pickName, t } = useLanguage();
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
      badge: pick('Monsoon Special', 'మాన్సూన్ స్పెషల్', 'मानसून स्पेशल'),
      title: pick('Premium Seeds', 'ప్రీమియం విత్తనాలు', 'प्रीमियम बीज'),
      subPrefix: pick('Upto', 'గరిష్టంగా', 'अधिकतम'),
      highlight: pick('25% OFF', '25% తగ్గింపు', '25% छूट'),
      cta: pick('Buy Now', 'ఇప్పుడే కొనండి', 'अभी खरीदें'),
      to: '/agri-store?category=SEEDS',
      img: '/home/hero-seeds.jpg',
      overlay: 'linear-gradient(90deg, rgba(10,36,16,0.74) 0%, rgba(10,36,16,0.42) 45%, rgba(10,36,16,0.04) 72%)',
    },
    {
      id: 'produce',
      badge: pick('Direct Farm Trade', 'నేరుగా రైతు నుండి', 'सीधा किसान व्यापार'),
      title: pick('Fresh Harvest Marketplace', 'తాజా పంటల మార్కెట్', 'ताज़ा फसल बाज़ार'),
      subPrefix: pick('Zero Commission •', 'జీరో కమిషన్', 'शून्य कमीशन •'),
      highlight: pick('Verified Buyers', 'నేరుగా అమ్మకం', 'सत्यापित खरीदार'),
      cta: pick('Explore Crops', 'పంటలు చూడండి', 'फसलें देखें'),
      to: '/marketplace',
      img: '/home/hero-seeds.jpg',
      overlay: 'linear-gradient(90deg, rgba(20,62,32,0.82) 0%, rgba(20,62,32,0.48) 52%, rgba(20,62,32,0.12) 85%)',
    },
    {
      id: 'livestock',
      badge: pick('Dairy & Livestock', 'పాడి & పశుసంపద', 'डेयरी और पशुधन'),
      title: pick('Quality Dairy Cattle & Livestock', 'ఆవులు, గేదెలు & కోళ్లు', 'उत्तम दुधारू गाय-भैंस और पशुधन'),
      subPrefix: pick('With Breed & Milk Yield •', 'జాతి, పాలు & చూడి వివరాలతో', 'नस्ल और दूध उत्पादन के साथ •'),
      highlight: pick('Direct Farm Deals', 'ప్రత్యేక జాబితాలు', 'सीधे किसान सौदे'),
      cta:
        user?.role === 'FARMER'
          ? pick('Add Livestock', 'పశువులు చేర్చండి', 'पशुधन जोड़ें')
          : pick('Browse Livestock', 'పశువులు చూడండి', 'पशुधन देखें'),
      to: livestockLink,
      img: '/home/promo-tractor.jpg',
      overlay: 'linear-gradient(90deg, rgba(30,41,59,0.78) 0%, rgba(20,83,45,0.52) 55%, rgba(20,83,45,0.12) 85%)',
    },
    {
      id: 'ai',
      badge: pick('Smart Farming', 'AI వ్యవసాయ సలహా', 'स्मार्ट खेती'),
      title: pick('AI Crop Doctor & Alerts', 'పంట రక్షణ & వాతావరణం', 'AI फसल डॉक्टर और अलर्ट'),
      subPrefix: pick('Instant Leaf Scan •', 'తెలుగులో తక్షణ సూచనలు', 'तुरंत पत्ती जांच •'),
      highlight: pick('24x7 Advisory', 'ఉచిత సేవ', '24x7 सलाह'),
      cta: pick('Ask AI Assistant', 'సలహా పొందండి', 'AI सहायक से पूछें'),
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
      title_hi: p.product_name_hi || null,
      price: Number(p.selling_price),
      pack: p.pack_size || '1 Unit',
      img: p.primary_image_url || '/crops/cat-commercial.svg',
      link: `/agri-store?category=${encodeURIComponent(p.category_code || '')}`,
    }));

  const formatPack = (pack) => {
    if (!pack) return pick('1 Unit', '1 యూనిట్', '1 यूनिट');
    return String(pack)
      .trim()
      .replace(/\bkg\b/gi, pick('kg', 'కిలోలు', 'किग्रा'))
      .replace(/\bUnits?\b/gi, pick('Unit', 'యూనిట్', 'यूनिट'))
      .replace(/\bKits?\b/gi, pick('Kit', 'కిట్', 'किट'))
      .replace(/\bL\b/g, pick('L', 'లీ', 'लीटर'));
  };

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
      label: pick('Sell Produce', 'పంట అమ్మండి', 'फसल बेचें'),
      sub: '',
      bg: '#fff3df',
      icon: <ShoppingBasket size={30} color="#d97706" />,
      onClick: () => navigate(user?.role === 'FARMER' ? '/farmer/add-product' : '/login?role=FARMER'),
    },
    {
      key: 'buy',
      label: pick('Buy Produce', 'పంట కొనండి', 'फसल खरीदें'),
      sub: '',
      bg: '#dff7e8',
      icon: <ShoppingCart size={30} color="#16a34a" />,
      onClick: () => navigate('/marketplace'),
    },
    {
      key: 'inputs',
      label: pick('Inputs', 'వ్యవసాయ ఇన్‌పుట్స్', 'कृषि सामग्री'),
      sub: pick('(Seeds, Fertilizers, Pesticides)', '(విత్తనాలు, ఎరువులు, మందులు)', '(बीज, उर्वरक, कीटनाशक)'),
      bg: '#e9f9d8',
      icon: <Leaf size={30} color="#22c55e" />,
      onClick: () => navigate('/agri-store'),
    },
    {
      key: 'livestock',
      label: pick('Livestock', 'పశుసంపద', 'पशुधन'),
      sub: '',
      bg: '#fde8ef',
      icon: <LivestockTileIcon />,
      onClick: () => navigate(livestockLink),
    },
    {
      key: 'services',
      label: pick('Services', 'సేవలు', 'सेवाएं'),
      sub: pick('(Insurance, Advisory, Transport)', '(బీమా, సలహా, రవాణా)', '(बीमा, सलाह, परिवहन)'),
      bg: '#f1e8ff',
      icon: <Settings size={30} color="#9333ea" />,
      onClick: () => setInfoModal('SERVICES'),
    },
    {
      key: 'schemes',
      label: pick('Government Schemes', 'ప్రభుత్వ పథకాలు', 'सरकारी योजनाएं'),
      sub: '',
      bg: '#e5effa',
      icon: <Landmark size={30} color="#334155" />,
      onClick: () => setInfoModal('SCHEMES'),
    },
  ];

  const roleBadgeLabel = (role) => {
    if (role === 'FARMER') return pick('FARMER', 'రైతు', 'किसान');
    if (role === 'BUYER') return pick('BUYER', 'కొనుగోలుదారు', 'खरीदार');
    if (role === 'AGRI_SELLER') return pick('AGRI_SELLER', 'అగ్రి సెల్లర్', 'कृषि विक्रेता');
    if (role === 'ADMIN') return pick('ADMIN', 'అడ్మిన్', 'एडमिन');
    if (role === 'COORDINATOR') return pick('COORDINATOR', 'కోఆర్డినేటర్', 'समन्वयक');
    return role;
  };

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
                {roleBadgeLabel(user.role)}
              </span>
              <strong style={{ fontSize: '0.94rem' }}>
                {pick(`Welcome, ${user.full_name}`, `నమస్కారం, ${user.full_name}`, `नमस्ते, ${user.full_name}`)}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {user.role === 'FARMER' && (
                <>
                  <Link to="/farmer/add-product" className="btn btn-primary" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                    <PlusCircle size={15} />
                    <span>{pick('Add Crop', 'పంట చేర్చండి', 'फसल जोड़ें')}</span>
                  </Link>
                  <Link to="/farmer/livestock-multi" className="btn btn-secondary" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                    <span>🐄 {pick('Multiple Livestock', 'బహుళ పశువులు', 'अनेक पशुधन')}</span>
                  </Link>
                  <Link to="/equipment-rental/list" className="btn btn-secondary" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                    <span>🚜 {pick('List Equipment for Rent', 'యంత్రం అద్దెకు పెట్టండి', 'किराए पर उपकरण जोड़ें')}</span>
                  </Link>
                </>
              )}
              <Link to="/equipment-rental" className="btn btn-outline" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                <span>🚜 {pick('Rent Equipment', 'యంత్రాల అద్దె', 'उपकरण किराए पर लें')}</span>
              </Link>
              <Link to={dashboardPath} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.84rem' }}>
                <LayoutDashboard size={15} />
                <span>{pick('Open Dashboard', 'డాష్‌బోర్డ్', 'डैशबोर्ड खोलें')}</span>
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
              aria-label={pick('Previous slide', 'మునుపటి స్లైడ్', 'पिछली स्लाइड')}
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
              aria-label={pick('Next slide', 'తదుపరి స్లైడ్', 'अगली स्लाइड')}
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
                  aria-label={pick(`Slide ${idx + 1}`, `స్లైడ్ ${idx + 1}`, `स्लाइड ${idx + 1}`)}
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
                alt={pick('Farm Equipment', 'వ్యవసాయ పరికరాలు', 'कृषि उपकरण')}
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
                  {pick('Farm Equipment at Best Price', 'ఉత్తమ ధరలో వ్యవసాయ పరికరాలు', 'सर्वोत्तम कीमत पर कृषि उपकरण')}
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
                    {pick('Verified Sellers', 'ధృవీకరించిన విక్రేతలు', 'सत्यापित विक्रेता')}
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
                    <span>{pick('Rent Equipment', 'యంత్రాలు అద్దెకు', 'उपकरण किराए पर लें')}</span>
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
                    <span>{pick('List Equipment', 'అద్దెకు పెట్టండి', 'किराए पर दें')}</span>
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
                alt={pick('Dairy Cattle and Livestock', 'పాడి పశువులు మరియు పశుసంపద', 'दुधारू पशु और पशुधन')}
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
                  {pick('Dairy Cattle & Livestock', 'నాణ్యమైన పాడి & పశుసంపద', 'उत्तम दुधारू गाय-भैंस और पशुधन')}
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
                    {pick('Cow • Buffalo • Poultry', 'ఆవులు • గేదెలు • మేకలు', 'गाय • भैंस • मुर्गीपालन')}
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
                  <span>
                    {user?.role === 'FARMER'
                      ? pick('Sell Livestock', 'పశువులు చేర్చండి', 'पशुधन बेचें')
                      : pick('Explore Livestock', 'పశువులు చూడండి', 'पशुधन देखें')}
                  </span>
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
                  {pick('Sponsored Products', 'ప్రాయోజిత ఉత్పత్తులు (Sponsored Products)', 'प्रायोजित उत्पाद')}
                </h2>
              </div>
              <Link
                to="/agri-store"
                style={{ color: 'var(--green-primary)', fontWeight: 700, fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>{pick('View All Ads', 'అన్నీ చూడండి', 'सभी विज्ञापन देखें')}</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => scrollSponsored(-1)}
                aria-label={pick('Scroll sponsored left', 'ఎడమవైపుకు జరపండి', 'बाएं स्क्रॉल करें')}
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
                            {pick('Ad', 'ప్రకటన', 'विज्ञापन')}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleFav(e, item.id)}
                            aria-label={pick('Save product', 'ఉత్పత్తిని సేవ్ చేయండి', 'उत्पाद सहेजें')}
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
                            alt={pickName(item.title_en, item.title_te, item.title_hi)}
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
                          {pickName(item.title_en, item.title_te, item.title_hi)}
                        </div>
                      </div>

                      <div style={{ marginTop: 6, fontSize: '0.94rem', fontWeight: 800, color: '#16a34a' }}>
                        ₹{Number(item.price).toLocaleString('en-IN')}{' '}
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>/ {formatPack(item.pack)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollSponsored(1)}
                aria-label={pick('Scroll sponsored right', 'కుడివైపుకు జరపండి', 'दाएं स्क्रॉल करें')}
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
              alt={pick('Crop Advisory and Weather Alerts', 'పంట సలహా మరియు వాతావరణ హెచ్చరికలు', 'फसल सलाह और मौसम अलर्ट')}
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
                {pick('Crop Advisory & Weather Alerts', 'పంట సలహా & వాతావరణ హెచ్చరికలు', 'फसल सलाह और मौसम अलर्ट')}
              </h2>
              <p style={{ margin: '0 0 14px', color: 'rgba(255,255,255,0.92)', fontSize: '0.84rem', lineHeight: 1.38 }}>
                {pick(
                  'Get real-time crop guidance, market prices & weather updates',
                  'తక్షణ పంట మార్గదర్శకత్వం, మార్కెట్ ధరలు & వాతావరణ అప్‌డేట్లు పొందండి',
                  'तुरंत फसल मार्गदर्शन, बाज़ार भाव और मौसम अपडेट पाएं'
                )}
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
                <span>{pick('Open Advisory', 'AI సలహా తెరవండి', 'सलाह खोलें')}</span>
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
                {pick('Latest Farm & Livestock Listings', 'తాజా పంట & పశుసంపద జాబితాలు', 'ताज़ा फसल और पशुधन सूचियाँ')}
              </h2>
              <Link to="/marketplace" className="btn btn-outline" style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.88rem' }}>
                {pick('Browse Marketplace', 'మార్కెట్‌ప్లేస్ చూడండి', 'बाज़ार देखें')} <ArrowRight size={15} />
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
              {pick('View All', 'అన్నీ చూడండి', 'सभी देखें')} <ArrowRight size={16} />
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
                  alt={pickName(cat.category_name_en, cat.category_name_te, cat.category_name_hi)}
                  style={{ width: 72, height: 62, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{pickName(cat.category_name_en, cat.category_name_te, cat.category_name_hi)}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {pick(cat.description_en, cat.description_te, cat.description_hi || CATEGORY_DESC_HI[cat.category_code])}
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
                <span>{pick('Government Schemes & Subsidies', 'ప్రభుత్వ రైతు పథకాలు & సబ్సిడీలు', 'सरकारी किसान योजनाएं और सब्सिडी')}</span>
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                {districts.slice(0, 3).map((d) => (
                  <Link key={d.district_id} to={`/marketplace?districtId=${d.district_id}`} className="badge badge-green">
                    {pickName(d.district_name_en, d.district_name_te, d.district_name_hi)}
                  </Link>
                ))}
              </div>
            </div>
            <div className="grid-3">
              <div className="card" style={{ padding: 14 }}>
                <strong style={{ color: '#14532d' }}>
                  {pick('PM-KISAN & Farmer Assistance', 'PM-KISAN & రైతు సహాయం', 'PM-KISAN और किसान सहायता')}
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {pick(
                    'Annual direct income support to eligible farmer families for seasonal crop inputs.',
                    'అర్హులైన రైతులకు పంట పెట్టుబడి సహాయం కోసం వార్షిక నేరుగా నగదు బదిలీ.',
                    'पात्र किसान परिवारों को मौसमी फसल निवेश के लिए वार्षिक सीधी आय सहायता।'
                  )}
                </p>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <strong style={{ color: '#14532d' }}>
                  {pick('PMFBY Crop Insurance', 'PMFBY పంట బీమా', 'PMFBY फसल बीमा')}
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {pick(
                    'Comprehensive weather & yield risk protection at 2% Kharif / 1.5% Rabi farmer premium.',
                    'తక్కువ ప్రీమియం (ఖరీఫ్ 2%, రబీ 1.5%) తో వర్షాలు, కరువు & తెగుళ్ల నష్టాలకు పంట బీమా.',
                    'खरीफ 2% / रबी 1.5% के कम प्रीमियम पर मौसम और उपज जोखिम सुरक्षा।'
                  )}
                </p>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <strong style={{ color: '#14532d' }}>
                  {pick('Dairy & Farm Mechanization Subsidy', 'పాడి & వ్యవసాయ యంత్రాల సబ్సిడీ', 'डेयरी और कृषि यंत्रीकरण सब्सिडी')}
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {pick(
                    'National Livestock Mission & SMAM equipment subsidy support for dairy units and farm tools.',
                    'పశువుల పెంపకం (NLM) & వ్యవసాయ యంత్రాలు, డ్రిప్ ఇరిగేషన్ కిట్లపై ప్రభుత్వ సబ్సిడీ.',
                    'डेयरी इकाइयों और कृषि उपकरणों के लिए राष्ट्रीय पशुधन मिशन और SMAM सब्सिडी सहायता।'
                  )}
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
                  {pick('Field-Verified Profiles', 'ధృవీకరించిన రైతులు & వ్యాపారులు', 'फ़ील्ड-सत्यापित प्रोफ़ाइल')}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {pick('Guntur • Krishna • Bapatla local coordinators', 'గుంటూరు • కృష్ణా • బాపట్ల కోఆర్డినేటర్ సహాయం', 'गुंटूर • कृष्णा • बापटला स्थानीय समन्वयक')}
                </div>
              </div>
            </div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 12, background: '#e0f2fe', color: '#0369a1' }}>
                <PhoneCall size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {pick('Zero-Commission Direct Call', 'నేరుగా ఫోన్ & వాట్సాప్', 'शून्य-कमीशन सीधी कॉल')}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {pick('Connect directly with farmers, buyers & agri stores', 'మధ్యవర్తులు లేకుండా నేరుగా ధర మాట్లాడుకోండి', 'बिचौलियों के बिना सीधे किसानों, खरीदारों और कृषि दुकानों से जुड़ें')}
                </div>
              </div>
            </div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 12, background: '#f3e8ff', color: '#7e22ce' }}>
                <Truck size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {pick('Kisan Call & Support', 'రవాణా & స్టోర్ సహాయం', 'किसान कॉल और सहायता')}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {pick('Toll-free Farmer Helpline: 1800-180-1551', 'సహాయ కేంద్రం: 1800-180-1551', 'टोल-फ्री किसान हेल्पलाइन: 1800-180-1551')}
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
                  ? pick('Agri Services (Insurance, Advisory, Transport)', 'వ్యవసాయ సేవలు (బీమా, సలహా, రవాణా)', 'कृषि सेवाएं (बीमा, सलाह, परिवहन)')
                  : pick('Government Schemes for Farmers', 'ప్రభుత్వ రైతు పథకాలు', 'किसानों के लिए सरकारी योजनाएं')}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label={pick('Close', 'మూసివేయండి', 'बंद करें')}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: 999, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 10, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              {infoModal === 'SERVICES' && (
                <>
                  <div className="card" style={{ padding: 12 }}>
                    <strong>{pick('1. Crop & Livestock Insurance (PMFBY)', '1. పంట & పశువుల బీమా (PMFBY)', '1. फसल और पशुधन बीमा (PMFBY)')}</strong>
                    <div>
                      {pick(
                        'Low-premium coverage against unseasonal rain, cyclone, and yield loss.',
                        'అకాల వర్షాలు, తుఫాను మరియు దిగుబడి నష్టాల నుండి తక్కువ ప్రీమియం రక్షణ.',
                        'बेमौसम बारिश, चक्रवात और उपज नुकसान से कम प्रीमियम पर सुरक्षा।'
                      )}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <strong>{pick('2. Farm Pickup & Transport', '2. పొలం వద్ద పికప్ & రవాణా', '2. खेत से पिकअप और परिवहन')}</strong>
                    <div>
                      {pick(
                        'Filter listings by Farm Pickup or Delivery-Ready traders across Guntur, Krishna & Bapatla.',
                        'గుంటూరు, కృష్ణా & బాపట్ల జిల్లాల్లో పొలం పికప్ లేదా డెలివరీ వ్యాపారులను కనుగొనండి.',
                        'गुंटूर, कृष्णा और बापटला में खेत पिकअप या डिलीवरी-तैयार व्यापारियों को फ़िल्टर करें।'
                      )}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <strong>{pick('3. AI Crop Doctor & Weather Alerts', '3. AI పంట డాక్టర్ & వాతావరణ హెచ్చరికలు', '3. AI फसल डॉक्टर और मौसम अलर्ट')}</strong>
                    <div>
                      {pick(
                        'Instant leaf disease scan & fertilizer guidance in Telugu, English & Hindi.',
                        'తెలుగు, ఇంగ్లీష్ & హిందీలో తక్షణ ఆకు వ్యాధి గుర్తింపు మరియు ఎరువుల మార్గదర్శకత్వం.',
                        'तेलुगु, अंग्रेज़ी और हिन्दी में तुरंत पत्ती रोग जांच और उर्वरक मार्गदर्शन।'
                      )}
                    </div>
                  </div>
                </>
              )}
              {infoModal === 'SCHEMES' && (
                <>
                  <div className="card" style={{ padding: 12, background: '#eff6ff' }}>
                    <strong>{pick('PM-KISAN & State Farmer Assistance', 'PM-KISAN & రాష్ట్ర రైతు సహాయం', 'PM-KISAN और राज्य किसान सहायता')}</strong>
                    <div>
                      {pick(
                        'Annual direct benefit transfer to eligible landholding farmers for seasonal crop inputs.',
                        'అర్హులైన భూమి ఉన్న రైతులకు పంట పెట్టుబడి కోసం వార్షిక నేరుగా నగదు బదిలీ.',
                        'पात्र भूमिधारक किसानों को मौसमी फसल निवेश के लिए वार्षिक प्रत्यक्ष लाभ अंतरण।'
                      )}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 12, background: '#f0fdf4' }}>
                    <strong>{pick('Sub-Mission on Agricultural Mechanization (SMAM)', 'వ్యవసాయ యాంత్రీకరణ ఉప-పథకం (SMAM)', 'कृषि यंत्रीकरण उप-मिशन (SMAM)')}</strong>
                    <div>
                      {pick(
                        'Up to 40–50% subsidy on tractors, power tillers, sprayers, and drip irrigation kits.',
                        'ట్రాక్టర్లు, పవర్ టిల్లర్లు, స్ప్రేయర్లు మరియు డ్రిప్ ఇరిగేషన్ కిట్లపై 40–50% వరకు సబ్సిడీ.',
                        'ट्रैक्टर, पावर टिलर, स्प्रेयर और ड्रिप सिंचाई किट पर 40–50% तक सब्सिडी।'
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn btn-outline" onClick={() => setInfoModal(null)}>
                {pick('Close', 'మూసివేయండి', 'बंद करें')}
              </button>
              <Link
                to={infoModal === 'SERVICES' ? '/ai-assistant' : '/marketplace'}
                className="btn btn-primary"
                onClick={() => setInfoModal(null)}
              >
                {infoModal === 'SERVICES'
                  ? pick('Open AI Advisory', 'AI సహాయకుడు తెరవండి', 'AI सलाह खोलें')
                  : pick('Explore Marketplace', 'మార్కెట్‌ప్లేస్ తెరవండి', 'बाज़ार देखें')}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
