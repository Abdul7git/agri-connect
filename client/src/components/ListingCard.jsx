import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, BadgeCheck, Package } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMasterData } from '../context/MasterDataContext';

export default function ListingCard({ listing }) {
  const { pick, pickName, t } = useLanguage();
  const { products } = useMasterData();
  const prodInfo = products.find((p) => Number(p.product_id) === Number(listing.product_id));

  const statusBadge = () => {
    if (listing.harvest_status === 'UPCOMING') {
      return <span className="badge badge-amber">{t('harvestStatus.UPCOMING')}</span>;
    }
    if (listing.harvest_status === 'READY_FOR_HARVEST') {
      return <span className="badge badge-blue">{t('harvestStatus.READY_FOR_HARVEST')}</span>;
    }
    return <span className="badge badge-green">{t('harvestStatus.ALREADY_HARVESTED')}</span>;
  };

  return (
    <Link to={`/listings/${listing.listing_id}`} className="card card-interactive" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', height: 175, background: '#f0f9f1' }}>
        <img
          src={listing.primary_image_url || listing.default_product_image || '/crops/prod-paddy.svg'}
          alt={pickName(listing.product_name_en, listing.product_name_te)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div style={{ position: 'absolute', top: 10, left: 10 }}>{statusBadge()}</div>
        {listing.farmer_verification_status === 'VERIFIED' && (
          <div style={{ position: 'absolute', top: 10, right: 10 }}>
            <span className="badge badge-green" style={{ background: '#ffffff', border: '1px solid #86efac' }}>
              <BadgeCheck size={14} />
              {t('common.verified')}
            </span>
          </div>
        )}
      </div>

      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
            {pickName(listing.product_name_en, listing.product_name_te)}
          </h3>
          {(listing.variety_name_en || listing.custom_variety_text) && (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {listing.variety_name_en
                ? pickName(listing.variety_name_en, listing.variety_name_te)
                : listing.custom_variety_text}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-primary)' }}>
            ₹{Number(listing.expected_price).toLocaleString('en-IN')}
          </span>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            / {pickName(listing.price_unit_name_en, listing.price_unit_name_te)}
          </span>
          {Boolean(listing.price_negotiable) && (
            <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
              {pick('Negotiable', 'చర్చించవచ్చు', 'भाव तय करने योग्य')}
            </span>
          )}
        </div>
        {prodInfo?.market_price_min && (
          <div style={{ fontSize: '0.8rem', color: 'var(--earth-amber)', fontWeight: 700 }}>
            📊 {pick('Market Price:', 'మార్కెట్ ధర:', 'बाज़ार भाव:')} ₹{Number(prodInfo.market_price_min).toLocaleString('en-IN')}–₹{Number(prodInfo.market_price_max).toLocaleString('en-IN')}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
          {(listing.milk_capacity_liters != null || listing.pregnancy_months != null || listing.calving_number != null || listing.animal_age != null || listing.animal_gender || listing.purpose_of_sale) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 2 }}>
              {listing.purpose_of_sale && (
                <span className="badge badge-gray" style={{ fontSize: '0.74rem' }}>
                  🎯 {listing.purpose_of_sale.replace('_', ' ')}
                </span>
              )}
              {listing.animal_age != null && (
                <span className="badge badge-gray" style={{ fontSize: '0.74rem' }}>
                  {listing.animal_age} {listing.animal_age_unit === 'MONTHS' ? pick('mo', 'నెలలు', 'माह') : pick('yrs', 'సం॥', 'वर्ष')}
                </span>
              )}
              {listing.animal_gender && (
                <span className="badge badge-gray" style={{ fontSize: '0.74rem' }}>
                  {listing.animal_gender === 'MALE' ? pick('Male', 'మగ', 'नर') : pick('Female', 'ఆడ', 'मादा')}
                </span>
              )}
              {listing.milk_capacity_liters != null && (
                <span className="badge badge-blue" style={{ fontSize: '0.75rem' }}>
                  🥛 {listing.milk_capacity_liters} {pick('L/day', 'లీ/రోజు', 'ली/दिन')}
                </span>
              )}
              {listing.pregnancy_months != null && (
                <span className="badge badge-amber" style={{ fontSize: '0.75rem' }}>
                  🤰 {listing.pregnancy_months} {pick('mo pregnant', 'నెలల చూడి', 'माह गाभिन')}
                </span>
              )}
              {listing.calving_number != null && (
                <span className="badge badge-green" style={{ fontSize: '0.75rem' }}>
                  🐄 {pick(`Calving #${listing.calving_number}`, `${listing.calving_number}వ ఈత`, `${listing.calving_number}वाँ ब्यात`)}
                </span>
              )}
            </div>
          )}
          <div>
            <Package size={15} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--green-primary)' }} />
            <strong>{listing.available_quantity}</strong> {pickName(listing.unit_name_en, listing.unit_name_te)} •{' '}
            {pickName(listing.grade_name_en, listing.grade_name_te)}
          </div>
          <div>
            <MapPin size={15} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--earth-amber)' }} />
            {pickName(listing.village_name_en, listing.village_name_te)}, {pickName(listing.mandal_name_en, listing.mandal_name_te)},{' '}
            {pickName(listing.district_name_en, listing.district_name_te)}
            {listing.distance_km !== null && listing.distance_km !== undefined && (
              <span style={{ color: 'var(--green-primary)', fontWeight: 700 }}>
                {' '}({listing.distance_km} {pick('km', 'కి.మీ', 'किमी')})
              </span>
            )}
          </div>
          <div>
            <Calendar size={15} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--sky-blue)' }} />
            {pick('Harvest:', 'కోత తేదీ:', 'कटाई तिथि:')} {listing.expected_harvest_date}
          </div>
        </div>
      </div>
    </Link>
  );
}
