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
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [openMenu, setOpenMenu] = useState(null); // 'services' | 'info' | null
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
      <div className="container topbar-inner">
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
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {lang === 'te' ? 'రైతులు • కొనుగోలుదారులు • విక్రేతలు' : 'Farmers • Buyers • Suppliers'}
            </div>
          </div>
        </Link>

        {/* Center Navigation Links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }} className="hide-mobile">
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
              <span>{lang === 'te' ? 'యంత్రాల అద్దె' : 'Rent Farm Equipment'}</span>
              <ChevronDown size={14} />
            </button>
            {openMenu === 'equipment' && (
              <div className="topbar-dropdown-menu" style={{ minWidth: 265 }}>
                <Link to="/equipment-rental" className="topbar-dropdown-item">
                  <Tractor size={16} color="var(--green-primary)" />
                  <div>
                    <div style={{ fontWeight: 700 }}>{lang === 'te' ? 'యంత్రం అద్దెకు తీసుకోండి' : 'Rent Equipment'}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {lang === 'te' ? 'రైతుల కోసం ట్రాక్టర్లు, డ్రోన్లు & యంత్రాలు' : 'Browse & book nearby farm machinery'}
                    </div>
                  </div>
                </Link>
                <Link to={user ? '/equipment-rental/list' : '/login'} className="topbar-dropdown-item">
                  <Wrench size={16} color="#d97706" />
                  <div>
                    <div style={{ fontWeight: 700 }}>{lang === 'te' ? 'యంత్రాన్ని అద్దెకు పెట్టండి' : 'List Equipment for Rent'}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {lang === 'te' ? 'యంత్ర యజమానులకు అద్దె ఆదాయం' : 'Register machinery & earn rental income'}
                    </div>
                  </div>
                </Link>
                {user && (
                  <>
                    <Link to="/equipment-rental/my-bookings" className="topbar-dropdown-item">
                      <Calendar size={16} color="#0284c7" />
                      <span>{lang === 'te' ? 'నా యంత్ర బుకింగ్‌లు' : 'My Equipment Bookings'}</span>
                    </Link>
                    <Link to="/equipment-rental/owner" className="topbar-dropdown-item">
                      <LayoutGrid size={16} color="#7c3aed" />
                      <span>{lang === 'te' ? 'యజమాని అద్దె డాష్‌బోర్డ్' : 'Equipment Owner Dashboard'}</span>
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
              <span>{lang === 'te' ? 'సేవలు' : 'Services'}</span>
              <ChevronDown size={14} />
            </button>
            {openMenu === 'services' && (
              <div className="topbar-dropdown-menu">
                <Link to="/agri-store" className="topbar-dropdown-item">
                  <Store size={16} color="var(--green-primary)" />
                  <span>{lang === 'te' ? 'వ్యవసాయ ఇన్‌పుట్ స్టోర్' : 'Agri Inputs Store'}</span>
                </Link>
                <Link to={user?.role === 'FARMER' ? '/farmer/add-product' : '/login?role=FARMER'} className="topbar-dropdown-item">
                  <Sprout size={16} color="#d97706" />
                  <span>{lang === 'te' ? 'పంట అమ్మండి (Farmer)' : 'Sell Produce (Farmer)'}</span>
                </Link>
                <Link to={user?.role === 'FARMER' ? '/farmer/livestock-multi' : '/marketplace'} className="topbar-dropdown-item">
                  <LayoutGrid size={16} color="#db2777" />
                  <span>{lang === 'te' ? 'పశుసంపద (Livestock)' : 'Livestock & Dairy'}</span>
                </Link>
                <Link to={user ? dashboardPath : '/login?role=BUYER'} className="topbar-dropdown-item">
                  <User size={16} color="#0284c7" />
                  <span>{user ? (lang === 'te' ? 'నా డాష్‌బోర్డ్' : 'My Dashboard') : lang === 'te' ? 'కొనుగోలుదారు లాగిన్' : 'Buyer / Seller Portal'}</span>
                </Link>
                {user && ['ADMIN', 'FIELD_COORDINATOR'].includes(user.role) && (
                  <Link to="/admin" className="topbar-dropdown-item">
                    <ShieldCheck size={16} color="var(--green-primary)" />
                    <span>{t('nav.adminDashboard')}</span>
                  </Link>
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
              <span>{lang === 'te' ? 'సమాచారం' : 'Information'}</span>
              <ChevronDown size={14} />
            </button>
            {openMenu === 'info' && (
              <div className="topbar-dropdown-menu">
                <Link to="/ai-assistant" className="topbar-dropdown-item">
                  <Bot size={16} color="var(--green-primary)" />
                  <span>{lang === 'te' ? 'AI పంట సలహా & వాతావరణం' : 'Crop Advisory & Weather'}</span>
                </Link>
                <Link to="/#schemes" onClick={() => setOpenMenu(null)} className="topbar-dropdown-item">
                  <Landmark size={16} color="#0284c7" />
                  <span>{lang === 'te' ? 'ప్రభుత్వ రైతు పథకాలు' : 'Govt Schemes & Subsidies'}</span>
                </Link>
                <Link to="/marketplace" className="topbar-dropdown-item">
                  <ShoppingBag size={16} color="#16a34a" />
                  <span>{lang === 'te' ? 'తాజా మార్కెట్ ధరలు' : 'Latest Crop Listings'}</span>
                </Link>
              </div>
            )}
          </div>

          <Link to="/#support" className="topbar-nav-link">
            <Headphones size={16} />
            <span>{lang === 'te' ? 'సహాయం' : 'Support'}</span>
          </Link>
        </nav>

        {/* Right Controls: Search + Lang + Alerts + Auth */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <form onSubmit={handleSearchSubmit} className="topbar-search">
            <Search size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'te' ? 'విత్తనాలు, పంటలు వెతకండి...' : 'Search seeds, products, services...'}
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
                style={{ minHeight: 38, padding: '6px 14px', borderRadius: 999, fontSize: '0.86rem' }}
                title={lang === 'te' ? 'నా డాష్‌బోర్డ్' : 'Open Dashboard'}
              >
                <User size={15} />
                <span>{user.full_name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="btn btn-outline"
                style={{ minHeight: 38, padding: '6px 10px', borderRadius: 999 }}
                title={t('nav.logout')}
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="btn btn-primary"
              style={{ minHeight: 38, padding: '6px 16px', borderRadius: 999, fontSize: '0.86rem' }}
            >
              <User size={15} />
              <span>{lang === 'te' ? 'లాగిన్ / నమోదు' : 'Login / Register'}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
