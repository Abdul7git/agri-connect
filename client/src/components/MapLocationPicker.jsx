import React from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Farm / Delivery Location Picker with Browser GPS + Google Maps embed preview
 */
export default function MapLocationPicker({ lat, lng, onChange, readOnly = false }) {
  const { pick, t } = useLanguage();
  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const safeLat = Number(lat || 16.3067).toFixed(5);
  const safeLng = Number(lng || 80.4365).toFixed(5);

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (onChange) {
          onChange({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          });
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const mapEmbedUrl = mapsKey
    ? `https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${safeLat},${safeLng}&zoom=13`
    : `https://maps.google.com/maps?q=${safeLat},${safeLng}&z=13&output=embed`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {!readOnly && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" onClick={handleUseGps} className="btn btn-secondary">
            <Navigation size={18} />
            <span>{t('auth.useGps')}</span>
          </button>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            <MapPin size={15} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            GPS: {safeLat}, {safeLng}
          </span>
        </div>
      )}

      <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border-subtle)', background: '#e8f5e9' }}>
        <iframe
          title="AgriConnect Farm Location Map"
          src={mapEmbedUrl}
          width="100%"
          height="220"
          style={{ border: 0, display: 'block' }}
          loading="lazy"
        />
      </div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`}
          target="_blank"
          rel="noreferrer"
          style={{ color: 'var(--green-primary)', fontWeight: 700 }}
        >
          {pick('Open in Google Maps ↗', 'Google Maps లో చూడండి ↗', 'Google Maps में खोलें ↗')}
        </a>
      </div>
    </div>
  );
}
