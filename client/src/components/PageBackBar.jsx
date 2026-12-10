import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function PageBackBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  if (location.pathname === '/' || location.pathname === '/login') {
    return null;
  }

  const getFallbackPath = () => {
    if (location.pathname.startsWith('/farmer/')) return '/farmer';
    if (location.pathname.startsWith('/listings/')) return '/marketplace';
    return '/';
  };

  const handleBack = () => {
    if (location.key !== 'default' && window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(getFallbackPath());
    }
  };

  return (
    <div style={{ background: 'var(--bg-page)', paddingTop: 14 }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <button
          type="button"
          onClick={handleBack}
          className="btn btn-outline"
          style={{ minHeight: 44, padding: '8px 16px', background: '#ffffff' }}
          aria-label={t('common.back')}
        >
          <ArrowLeft size={18} />
          <span>{t('common.back')}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="btn btn-secondary"
          style={{ minHeight: 44, padding: '8px 14px' }}
          aria-label={t('nav.home')}
        >
          <Home size={17} />
          <span>{lang === 'te' ? 'హోమ్' : 'Home'}</span>
        </button>
      </div>
    </div>
  );
}
