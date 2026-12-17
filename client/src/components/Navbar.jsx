import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Store,
  LayoutGrid,
  BookOpen,
  Headphones,
  Search,
  Bell,
  User,
  LogOut,
  ChevronDown,
  Sprout,
  Bot,
  ShoppingBag,
  ShieldCheck,
  Landmark,
  Tractor,
  Wrench,
  Calendar,
  Menu,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { lang, setLang, t, pick } = useLanguage();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [openMenu, setOpenMenu] = useState(null); // 'services' | 'info' | 'equipment' | 'mobile' | null
  const [searchQuery, setSearchQuery] = useState('');
  const navRef = useRef(null);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate('/marketplace');
      return;
    }
    const isInputItem = /seed|fertilizer|npk|urea|pesticide|neem|sprayer|tractor|irrigation|drip|feed|equipment|tool/i.test(q);
    navigate(isInputItem ? `/agri-store?search=${encodeURIComponent(q)}` : `/marketplace?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = () => {
    setOpenMenu(null);
    logout();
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
    <header className="topbar" ref={navRef}>
      <div className="topbar-inner">
        {/* Left Brand */}
        <Link to="/" className="brand" style={{ flexShrink: 0 }}>
          <img
            src="/logo.jpg"
            alt="AgriConnect"
            style={{
              height: 44,
              width: 'auto',
              borderRadius: 10,
              objectFit: 'contain',
              background: '#fff',
              padding: '2px 5px',
              border: '1px solid var(--border-subtle)',
            }}
          />
          <div>
            <div style={{ lineHeight: 1.05, fontSize: '1.22rem', fontWeight: 800, color: '#132a17' }}>AgriConnect</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }} className="topbar-brand-subtitle">
              {pick('Farmers • Buyers • Suppliers', 'రైతులు • కొనుగోలుదారులు • విక్రేతలు', 'किसान • खरीदार • विक्रेता')}
            </div>
          </div>
        </Link>

        {/* Center Navigation Links */}
        <nav className="topbar-nav">
          <Link to="/" className={`topbar-nav-link ${location.pathname === '/' ? 'active' : ''}`}>
            <Home size={16} />
            <span>{t('nav.home')}</span>
          </Link>

          <Link to="/marketplace" className={`topbar-nav-link ${location.pathname === '/marketplace' ? 'active' : ''}`}>
            <ShoppingBag size={16} />
            <span>{t('nav.marketplace')}</span>
          </Link>

          {/* Rent Farm Equipment Dropdown (2 Main Entry Points + Dashboards) */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'equipment' ? null : 'equipment'))}
              className={`topbar-nav-link ${location.pathname.startsWith('/equipment-rental') ? 'active' : ''}`}
            >
              <Tractor size={16} />
              <span>{pick('Rent Farm Equipment', 'యంత్రాల అద్దె', 'कृषि यंत्र किराया')}</span>
              <ChevronDown size={14} />
            </button>
            {openMenu === 'equipment' && (
              <div className="topbar-dropdown-menu" style={{ minWidth: 265 }}>
                <Link to="/equipment-rental" className="topbar-dropdown-item">
                  <Tractor size={16} color="var(--green-primary)" />
                  <div>
                    <div style={{ fontWeight: 700 }}>{pick('Rent Equipment', 'యంత్రం అద్దెకు తీసుకోండి', 'यंत्र किराए पर लें')}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {pick('Browse & book nearby farm machinery', 'రైతుల కోసం ట్రాక్టర్లు, డ్రోన్లు & యంత్రాలు', 'नज़दीकी ट्रैक्टर, ड्रोन और कृषि यंत्र बुक करें')}
                    </div>
                  </div>
                </Link>
                <Link to={user ? '/equipment-rental/list' : '/login'} className="topbar-dropdown-item">
                  <Wrench size={16} color="#d97706" />
                  <div>
                    <div style={{ fontWeight: 700 }}>{pick('List Equipment for Rent', 'యంత్రాన్ని అద్దెకు పెట్టండి', 'यंत्र किराए पर दें')}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {pick('Register machinery & earn rental income', 'యంత్ర యజమానులకు అద్దె ఆదాయం', 'मशीनरी पंजीकृत करें और किराया आय कमाएँ')}
                    </div>
                  </div>
                </Link>
                {user && (
                  <>
                    <Link to="/equipment-rental/my-bookings" className="topbar-dropdown-item">
                      <Calendar size={16} color="#0284c7" />
                      <span>{pick('My Equipment Bookings', 'నా యంత్ర బుకింగ్‌లు', 'मेरी यंत्र बुकिंग')}</span>
                    </Link>
                    <Link to="/equipment-rental/owner" className="topbar-dropdown-item">
                      <LayoutGrid size={16} color="#7c3aed" />
                      <span>{pick('Equipment Owner Dashboard', 'యజమాని అద్దె డాష్‌బోర్డ్', 'यंत्र मालिक डैशबोर्ड')}</span>
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Services Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'services' ? null : 'services'))}
              className={`topbar-nav-link ${['/agri-store', '/farmer', '/buyer', '/seller'].some((p) => location.pathname.startsWith(p)) ? 'active' : ''}`}
            >
              <LayoutGrid size={16} />
              <span>{pick('Services', 'సేవలు', 'सेवाएँ')}</span>
              <ChevronDown size={14} />
            </button>
            {openMenu === 'services' && (
              <div className="topbar-dropdown-menu">
                <Link to="/agri-store" className="topbar-dropdown-item">
                  <Store size={16} color="var(--green-primary)" />
                  <span>{pick('Agri Inputs Store', 'వ్యవసాయ ఇన్‌పుట్ స్టోర్', 'कृषि इनपुट स्टोर')}</span>
                </Link>
                <Link to={user?.role === 'FARMER' ? '/farmer/add-product' : '/login?role=FARMER'} className="topbar-dropdown-item">
                  <Sprout size={16} color="#d97706" />
                  <span>{pick('Sell Produce (Farmer)', 'పంట అమ్మండి (Farmer)', 'उपज बेचें (किसान)')}</span>
                </Link>
                <Link to={user?.role === 'FARMER' ? '/farmer/livestock-multi' : '/marketplace'} className="topbar-dropdown-item">
                  <LayoutGrid size={16} color="#db2777" />
                  <span>{pick('Livestock & Dairy', 'పశుసంపద (Livestock)', 'पशुधन और डेयरी')}</span>
                </Link>
                <Link to={user ? dashboardPath : '/login?role=BUYER'} className="topbar-dropdown-item">
                  <User size={16} color="#0284c7" />
                  <span>
                    {user
                      ? pick('My Dashboard', 'నా డాష్‌బోర్డ్', 'मेरा डैशबोर्ड')
                      : pick('Buyer / Seller Portal', 'కొనుగోలుదారు లాగిన్', 'खरीदार / विक्रेता पोर्टल')}
                  </span>
                </Link>
                {user && ['ADMIN', 'FIELD_COORDINATOR'].includes(user.role) && (
                  <Link to="/admin" className="topbar-dropdown-item">
                    <ShieldCheck size={16} color="var(--green-primary)" />
                    <span>{t('nav.adminDashboard')}</span>
                  </Link>
                )}
                {user && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="topbar-dropdown-item"
                    style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer', color: 'var(--danger-red)' }}
                  >
                    <LogOut size={16} color="var(--danger-red)" />
                    <span>{t('nav.logout')}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Information Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'info' ? null : 'info'))}
              className={`topbar-nav-link ${location.pathname.startsWith('/ai-assistant') ? 'active' : ''}`}
            >
              <BookOpen size={16} />
              <span>{pick('Information', 'సమాచారం', 'जानकारी')}</span>
              <ChevronDown size={14} />
            </button>
            {openMenu === 'info' && (
              <div className="topbar-dropdown-menu">
                <Link to="/ai-assistant" className="topbar-dropdown-item">
                  <Bot size={16} color="var(--green-primary)" />
                  <span>{pick('Crop Advisory & Weather', 'AI పంట సలహా & వాతావరణం', 'AI फसल सलाह और मौसम')}</span>
                </Link>
                <Link to="/#schemes" onClick={() => setOpenMenu(null)} className="topbar-dropdown-item">
                  <Landmark size={16} color="#0284c7" />
                  <span>{pick('Govt Schemes & Subsidies', 'ప్రభుత్వ రైతు పథకాలు', 'सरकारी योजनाएं और सब्सिडी')}</span>
                </Link>
                <Link to="/marketplace" className="topbar-dropdown-item">
                  <ShoppingBag size={16} color="#16a34a" />
                  <span>{pick('Latest Crop Listings', 'తాజా మార్కెట్ ధరలు', 'ताज़ा बाज़ार फसलें')}</span>
                </Link>
              </div>
            )}
          </div>

          <Link to="/#support" className="topbar-nav-link">
            <Headphones size={16} />
            <span>{pick('Support', 'సహాయం', 'सहायता')}</span>
          </Link>
        </nav>

        {/* Right Controls: Search + Lang + Alerts + Auth */}
        <div className="topbar-right">
          <form onSubmit={handleSearchSubmit} className="topbar-search">
            <Search size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pick('Search seeds, products, services...', 'విత్తనాలు, పంటలు వెతకండి...', 'बीज, फसलें, सेवाएं खोजें...')}
              aria-label="Search AgriConnect"
            />
          </form>

          <div className="lang-pill" role="group" aria-label="Language switch" style={{ borderWidth: 1.5 }}>
            <button type="button" className={lang === 'te' ? 'active' : ''} onClick={() => setLang('te')} style={{ padding: '6px 9px', fontSize: '0.78rem' }}>
              తె
            </button>
            <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} style={{ padding: '6px 9px', fontSize: '0.78rem' }}>
              EN
            </button>
            <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => setLang('hi')} style={{ padding: '6px 9px', fontSize: '0.78rem' }}>
              हि
            </button>
          </div>

          <Link
            to={user ? '/notifications' : '/login'}
            style={{
              position: 'relative',
              width: 38,
              height: 38,
              borderRadius: 999,
              border: '1px solid var(--border-subtle)',
              background: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#1f2937',
            }}
            title={t('nav.notifications')}
          >
            <Bell size={18} />
            <span
              style={{
                position: 'absolute',
                top: 3,
                right: 4,
                width: 14,
                height: 14,
                borderRadius: 999,
                background: '#dc2626',
                color: '#fff',
                fontSize: '0.62rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              1
            </span>
          </Link>

          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="btn btn-primary"
                style={{ minHeight: 38, padding: '6px 12px', borderRadius: 999, fontSize: '0.84rem' }}
                title={pick('Open Dashboard', 'నా డాష్‌బోర్డ్', 'डैशबोर्ड खोलें')}
              >
                <User size={15} />
                <span style={{ maxWidth: 96, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.full_name.split(' ')[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-logout"
                style={{ minHeight: 38, padding: '6px 12px', borderRadius: 999, fontSize: '0.84rem', whiteSpace: 'nowrap' }}
                title={t('nav.logout')}
              >
                <LogOut size={15} />
                <span>{t('nav.logout')}</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="btn btn-primary"
              style={{ minHeight: 38, padding: '6px 16px', borderRadius: 999, fontSize: '0.86rem' }}
            >
              <User size={15} />
              <span>{pick('Login / Register', 'లాగిన్ / నమోదు', 'लॉगिन / पंजीकरण')}</span>
            </Link>
          )}

          <button
            type="button"
            className="btn btn-outline topbar-menu-btn"
            onClick={() => setOpenMenu((m) => (m === 'mobile' ? null : 'mobile'))}
            aria-label="Toggle navigation menu"
            style={{ minHeight: 38, padding: '6px 10px', borderRadius: 999 }}
          >
            {openMenu === 'mobile' ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {openMenu === 'mobile' && (
        <div className="topbar-mobile-drawer">
          <form onSubmit={handleSearchSubmit} className="topbar-search" style={{ display: 'flex', width: '100%', maxWidth: '100%', marginBottom: 8 }}>
            <Search size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pick('Search seeds, products, services...', 'విత్తనాలు, పంటలు వెతకండి...', 'बीज, फसलें, सेवाएं खोजें...')}
              aria-label="Search AgriConnect"
            />
          </form>
          <Link to="/" className="topbar-dropdown-item"><Home size={16} /><span>{t('nav.home')}</span></Link>
          <Link to="/marketplace" className="topbar-dropdown-item"><ShoppingBag size={16} /><span>{t('nav.marketplace')}</span></Link>
          <Link to="/equipment-rental" className="topbar-dropdown-item"><Tractor size={16} /><span>{pick('Rent Farm Equipment', 'యంత్రాల అద్దె', 'कृषि यंत्र किराया')}</span></Link>
          <Link to="/agri-store" className="topbar-dropdown-item"><Store size={16} /><span>{pick('Agri Inputs Store', 'వ్యవసాయ ఇన్‌పుట్ స్టోర్', 'कृषि इनपुट स्टोर')}</span></Link>
          <Link to="/ai-assistant" className="topbar-dropdown-item"><Bot size={16} /><span>{pick('Crop Advisory & Weather', 'AI పంట సలహా & వాతావరణం', 'AI फसल सलाह और मौसम')}</span></Link>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="topbar-dropdown-item"
              style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer', color: 'var(--danger-red)' }}
            >
              <LogOut size={16} color="var(--danger-red)" />
              <span>{t('nav.logout')}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
