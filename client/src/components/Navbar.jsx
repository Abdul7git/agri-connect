import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sprout, Bell, LogOut, User, ShoppingBag, ShieldCheck, LayoutDashboard, Bot, Store } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => (location.pathname === path ? { color: 'var(--green-primary)', fontWeight: 800 } : {});

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link to="/" className="brand">
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'var(--green-primary)',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sprout size={22} />
          </span>
          <div>
            <div style={{ lineHeight: 1.1 }}>AgriConnect</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Guntur • Krishna • Bapatla
            </div>
          </div>
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }} className="hide-mobile">
          <Link
            to={user ? (user.role === 'FARMER' ? '/farmer' : user.role === 'BUYER' ? '/buyer' : user.role === 'AGRI_SELLER' ? '/seller' : '/admin') : '/login'}
            style={{ fontWeight: 600, ...isActive('/farmer'), ...isActive('/buyer'), ...isActive('/seller'), ...isActive('/admin') }}
          >
            <LayoutDashboard size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {lang === 'te' ? 'డాష్‌బోర్డ్' : 'Dashboard'}
          </Link>
          <Link to="/marketplace" style={{ fontWeight: 600, ...isActive('/marketplace') }}>
            <ShoppingBag size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {t('nav.marketplace')}
          </Link>
          {(!user || user.role === 'FARMER') && (
            <Link to="/farmer" style={{ fontWeight: 600, ...isActive('/farmer') }}>
              {t('nav.farmerPortal')}
            </Link>
          )}
          {(!user || user.role === 'FARMER' || user.role === 'ADMIN' || user.role === 'FIELD_COORDINATOR') && (
            <Link to="/agri-store" style={{ fontWeight: 600, ...isActive('/agri-store') }}>
              <Store size={16} style={{ verticalAlign: 'middle', marginRight: 5, color: 'var(--green-primary)' }} />
              {lang === 'te' ? 'వ్యవసాయ దుకాణం' : lang === 'hi' ? 'कृषि स्टोर' : 'Agricultural Store'}
            </Link>
          )}
          {user && user.role === 'AGRI_SELLER' && (
            <Link to="/seller" style={{ fontWeight: 600, ...isActive('/seller') }}>
              <Store size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              {lang === 'te' ? 'విక్రేత పోర్టల్' : 'Seller Portal'}
            </Link>
          )}
          {(!user || user.role === 'FARMER' || user.role === 'ADMIN' || user.role === 'FIELD_COORDINATOR') && (
            <Link to="/ai-assistant" style={{ fontWeight: 600, ...isActive('/ai-assistant') }}>
              <Bot size={16} style={{ verticalAlign: 'middle', marginRight: 5, color: 'var(--green-primary)' }} />
              {lang === 'te' ? 'AI వ్యవసాయ సహాయకుడు' : lang === 'hi' ? 'AI कृषि सहायक' : 'AI Farming Assistant'}
            </Link>
          )}
          {(!user || user.role === 'BUYER') && (
            <Link to="/buyer" style={{ fontWeight: 600, ...isActive('/buyer') }}>
              {t('nav.buyerPortal')}
            </Link>
          )}
          {user && ['ADMIN', 'FIELD_COORDINATOR'].includes(user.role) && (
            <Link to="/admin" style={{ fontWeight: 600, ...isActive('/admin') }}>
              <ShieldCheck size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              {t('nav.adminDashboard')}
            </Link>
          )}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="lang-pill" role="group" aria-label="Language switch">
            <button type="button" className={lang === 'te' ? 'active' : ''} onClick={() => setLang('te')}>
              తెలుగు
            </button>
            <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>
              EN
            </button>
            <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => setLang('hi')}>
              हिन्दी
            </button>
          </div>

          {user ? (
            <>
              <Link to="/notifications" className="btn btn-outline" style={{ minHeight: 42, padding: '6px 12px' }} title={t('nav.notifications')}>
                <Bell size={18} />
              </Link>
              <Link
                to={user.role === 'FARMER' ? '/farmer/profile' : user.role === 'BUYER' ? '/buyer' : user.role === 'AGRI_SELLER' ? '/seller?section=PROFILE' : '/admin'}
                className="btn btn-secondary"
                style={{ minHeight: 42, padding: '6px 12px' }}
                title={lang === 'te' ? 'నా ప్రొఫైల్' : 'My Profile'}
              >
                <User size={16} />
                <span>{user.full_name.split(' ')[0]}</span>
              </Link>
              <button type="button" onClick={logout} className="btn btn-outline" style={{ minHeight: 42, padding: '6px 12px' }} title={t('nav.logout')}>
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary" style={{ minHeight: 42, padding: '8px 16px' }}>
              {t('nav.login')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
