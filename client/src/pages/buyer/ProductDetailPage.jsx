import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PhoneCall, MessageCircle, Heart, Flag, BadgeCheck, MapPin, Calendar, Package, Truck, Send } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';
import MapLocationPicker from '../../components/MapLocationPicker';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang, pick, t } = useLanguage();
  const { user } = useAuth();
  const { units, products } = useMasterData();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [contactInfo, setContactInfo] = useState(null);
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({ requestedQuantity: '', unitId: '', offeredPrice: '', messageText: '' });

  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ category: 'PRICE_MISMATCH', description: '' });

  useEffect(() => {
    setLoading(true);
    apiRequest(`/listings/${id}`)
      .then((d) => {
        setListing(d.listing);
        setIsSaved(Boolean(d.listing?.isSaved));
        setEnquiryForm((prev) => ({
          ...prev,
          unitId: String(d.listing?.unit_id || units[0]?.unit_id || ''),
          offeredPrice: String(d.listing?.expected_price || ''),
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const requireBuyerLogin = () => {
    if (!user) {
      navigate('/login?role=BUYER');
      return false;
    }
    return true;
  };

  const handleContact = async (channel) => {
    if (!requireBuyerLogin()) return;
    try {
      const res = await apiRequest('/buyers/contact-log', {
        method: 'POST',
        body: { farmerId: listing.farmer_id, listingId: listing.listing_id, channel },
      });
      setContactInfo(res);
      if (channel === 'WHATSAPP' && res.whatsappUrl) {
        window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
      } else if (channel === 'CALL' && res.phoneNumber) {
        window.location.href = `tel:${res.phoneNumber}`;
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleSave = async () => {
    if (!requireBuyerLogin()) return;
    if (isSaved) {
      await apiRequest(`/buyers/favourites/${listing.listing_id}`, { method: 'DELETE' });
      setIsSaved(false);
    } else {
      await apiRequest('/buyers/favourites', {
        method: 'POST',
        body: { listingId: listing.listing_id, farmerId: listing.farmer_id },
      });
      setIsSaved(true);
    }
  };

  const handleSendEnquiry = async (e) => {
    e.preventDefault();
    if (!requireBuyerLogin()) return;
    setError('');
    try {
      const res = await apiRequest('/enquiries', {
        method: 'POST',
        body: {
          listingId: listing.listing_id,
          requestedQuantity: enquiryForm.requestedQuantity ? Number(enquiryForm.requestedQuantity) : 0,
          unitId: Number(enquiryForm.unitId),
          offeredPrice: enquiryForm.offeredPrice ? Number(enquiryForm.offeredPrice) : null,
          messageText: enquiryForm.messageText,
          preferredContactMode: 'CALL',
        },
      });
      setEnquiryOpen(false);
      setBanner(lang === 'te' ? res.te : res.en);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!requireBuyerLogin()) return;
    const res = await apiRequest('/buyers/report', {
      method: 'POST',
      body: { listingId: listing.listing_id, category: reportForm.category, description: reportForm.description },
    });
    setReportOpen(false);
    setBanner(lang === 'te' ? res.te : res.en);
  };

  if (loading) return <div className="container" style={{ padding: 32 }}>{t('common.loading')}</div>;
  if (!listing) return <div className="container" style={{ padding: 32 }}>{error || 'Listing not found'}</div>;

  const prodInfo = products.find((p) => Number(p.product_id) === Number(listing.product_id));

  return (
    <div className="container" style={{ maxWidth: 1080, padding: '24px 16px 64px' }}>
      {banner && <div className="alert alert-success">{banner}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: 'start', gap: 24 }}>
        {/* Left: Large Crop Images & Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <img
              src={listing.primary_image_url}
              alt={listing.product_name_en}
              style={{ width: '100%', maxHeight: 380, objectFit: 'cover', display: 'block' }}
            />
            {listing.media && listing.media.length > 1 && (
              <div style={{ display: 'flex', gap: 8, padding: 12, overflowX: 'auto' }}>
                {listing.media.map((m, idx) => (
                  <img key={idx} src={m.file_url} alt="Crop" style={{ width: 80, height: 64, borderRadius: 8, objectFit: 'cover' }} />
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 10px' }}>
              <MapPin size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {lang === 'te' ? 'పొలం లొకేషన్' : 'Farm Location'}
            </h3>
            <div style={{ marginBottom: 10, color: 'var(--text-secondary)', fontWeight: 600 }}>
              {pick(listing.village_name_en, listing.village_name_te)}, {pick(listing.mandal_name_en, listing.mandal_name_te)},{' '}
              {pick(listing.district_name_en, listing.district_name_te)}
            </div>
            <MapLocationPicker lat={listing.latitude} lng={listing.longitude} readOnly />
          </div>
        </div>

        {/* Right: Product Info & Prominent Contact Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="badge badge-blue">{t(`harvestStatus.${listing.harvest_status}`)}</span>
              {listing.farmer_verification_status === 'VERIFIED' ? (
                <span className="badge badge-green"><BadgeCheck size={14} /> {t('common.verified')}</span>
              ) : (
                <span className="badge badge-amber">{t('common.pending')}</span>
              )}
            </div>

            <h1 style={{ margin: '0 0 6px', fontSize: '1.7rem', fontWeight: 800 }}>
              {pick(listing.product_name_en, listing.product_name_te)}
            </h1>
            <div style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 14 }}>
              {(listing.product_code === 'DAIRY_COW' || listing.product_code === 'BUFFALO') && (listing.variety_name_en || listing.custom_variety_text)
                ? `${lang === 'te' ? 'జాతి (Breed): ' : 'Breed: '}`
                : ''}
              {listing.variety_name_en ? pick(listing.variety_name_en, listing.variety_name_te) : listing.custom_variety_text || ''}
            </div>

            {(listing.milk_capacity_liters != null ||
              listing.pregnancy_months != null ||
              listing.calving_number != null ||
              listing.purpose_of_sale ||
              listing.animal_age != null ||
              listing.animal_gender ||
              listing.vaccination_status) && (
              <div className="card" style={{ background: '#fffbeb', borderColor: '#f59e0b', padding: 14, marginBottom: 14 }}>
                <div style={{ fontWeight: 800, color: '#92400e', marginBottom: 8 }}>
                  🐄 {lang === 'te' ? 'పశువు వివరాలు & ఆరోగ్య సమాచారం' : 'Livestock & Dairy Cattle Details'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.94rem', color: '#78350f', fontWeight: 700 }}>
                  {listing.purpose_of_sale && (
                    <span>🎯 {lang === 'te' ? 'ఉద్దేశ్యం:' : 'Purpose:'} {listing.purpose_of_sale.replace('_', ' ')}</span>
                  )}
                  {listing.animal_age != null && (
                    <span>📅 {lang === 'te' ? 'వయస్సు:' : 'Age:'} {listing.animal_age} {listing.animal_age_unit === 'MONTHS' ? (lang === 'te' ? 'నెలలు' : 'Months') : (lang === 'te' ? 'సం॥' : 'Years')}</span>
                  )}
                  {listing.animal_gender && (
                    <span>⚧ {lang === 'te' ? 'లింగం:' : 'Gender:'} {listing.animal_gender}</span>
                  )}
                  {listing.milk_capacity_liters != null && (
                    <span>🥛 {lang === 'te' ? 'పాలు:' : 'Milk Yield:'} {listing.milk_capacity_liters} {lang === 'te' ? 'లీ/రోజు' : 'L/day'}</span>
                  )}
                  {listing.pregnancy_months != null && (
                    <span>🤰 {lang === 'te' ? 'చూడి:' : 'Months Pregnant:'} {listing.pregnancy_months} {lang === 'te' ? 'నెలలు' : 'months'}</span>
                  )}
                  {listing.calving_number != null && (
                    <span>🔢 {lang === 'te' ? 'ఈత సంఖ్య:' : 'Lactation / Calving:'} {listing.calving_number}</span>
                  )}
                  {listing.vaccination_status && (
                    <span>💉 {lang === 'te' ? 'టీకాలు:' : 'Vaccination:'} {listing.vaccination_status}</span>
                  )}
                </div>
                {listing.health_notes && (
                  <div style={{ marginTop: 6, fontSize: '0.88rem', color: '#78350f' }}>
                    {listing.health_notes}
                  </div>
                )}
              </div>
            )}

            <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-mint)', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--green-primary)' }}>
                  ₹{Number(listing.expected_price).toLocaleString('en-IN')}{' '}
                  <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>
                    / {pick(listing.price_unit_name_en, listing.price_unit_name_te)}
                  </span>
                </div>
                {Boolean(listing.price_negotiable) && (
                  <span className="badge badge-green">{lang === 'te' ? 'ధర చర్చించవచ్చు' : 'Price Negotiable'}</span>
                )}
              </div>
              {prodInfo?.market_price_min && (
                <div style={{ marginTop: 6, fontSize: '0.92rem', color: 'var(--earth-amber)', fontWeight: 700 }}>
                  📊 {lang === 'te' ? 'నేటి మార్కెట్ ధర' : "Today's Market Price"} ({pick(prodInfo.mandi_name_en, prodInfo.mandi_name_te)}):{' '}
                  ₹{Number(prodInfo.market_price_min).toLocaleString('en-IN')} – ₹{Number(prodInfo.market_price_max).toLocaleString('en-IN')}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '1rem' }}>
              <div>
                <Package size={18} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--green-primary)' }} />
                <strong>{lang === 'te' ? 'అందుబాటులో ఉన్నది:' : 'Available Quantity:'}</strong>{' '}
                {listing.available_quantity} {pick(listing.unit_name_en, listing.unit_name_te)}
              </div>
              <div>
                <Calendar size={18} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--sky-blue)' }} />
                <strong>{lang === 'te' ? 'కోత తేదీ:' : 'Expected Harvest Date:'}</strong> {listing.expected_harvest_date}
              </div>
              <div>
                <BadgeCheck size={18} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--earth-amber)' }} />
                <strong>{lang === 'te' ? 'నాణ్యత గ్రేడ్:' : 'Quality Grade:'}</strong>{' '}
                {pick(listing.grade_name_en, listing.grade_name_te)}
              </div>
              <div>
                <Truck size={18} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--earth-brown)' }} />
                <strong>{lang === 'te' ? 'డెలివరీ:' : 'Delivery Option:'}</strong> {listing.delivery_option.replace('_', ' ')}
              </div>
            </div>

            {listing.description_text && (
              <p style={{ marginTop: 14, padding: 12, background: 'var(--bg-earth)', borderRadius: 10, color: 'var(--text-secondary)' }}>
                {listing.description_text}
              </p>
            )}
            {listing.video_url && listing.video_url.startsWith('/uploads/') && (
              <video
                src={listing.video_url}
                controls
                style={{ width: '100%', maxHeight: 220, borderRadius: 10, marginTop: 10 }}
              />
            )}
          </div>

          {/* Farmer Info & Prominent Action Buttons */}
          <div className="card">
            <h3 style={{ margin: '0 0 8px' }}>{lang === 'te' ? 'రైతు వివరాలు' : 'Farmer Information'}</h3>
            <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{listing.farmer_name}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 14 }}>
              {listing.farmer_category} {listing.fpo_or_coop_name ? `(${listing.fpo_or_coop_name})` : ''} •{' '}
              {contactInfo?.phoneNumber ? `+91 ${contactInfo.phoneNumber}` : listing.contactVisibility?.phoneMasked}
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <button type="button" onClick={() => handleContact('CALL')} className="btn btn-primary btn-lg">
                <PhoneCall size={20} /> {t('buyer.contactFarmer')}
              </button>
              <button type="button" onClick={() => handleContact('WHATSAPP')} className="btn btn-whatsapp btn-lg">
                <MessageCircle size={20} /> {t('buyer.whatsappFarmer')}
              </button>
              <button type="button" onClick={() => requireBuyerLogin() && setEnquiryOpen(true)} className="btn btn-secondary">
                <Send size={18} /> {t('buyer.sendEnquiry')}
              </button>
              <button type="button" onClick={handleToggleSave} className="btn btn-outline">
                <Heart size={18} fill={isSaved ? '#dc2626' : 'none'} color={isSaved ? '#dc2626' : 'currentColor'} />
                {isSaved ? t('buyer.saved') : t('buyer.saveListing')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => requireBuyerLogin() && setReportOpen(true)}
              className="btn btn-danger"
              style={{ width: '100%', marginTop: 12, minHeight: 42 }}
            >
              <Flag size={16} /> {t('buyer.reportListing')}
            </button>
          </div>
        </div>
      </div>

      {/* Send Enquiry Modal */}
      {enquiryOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <form onSubmit={handleSendEnquiry} className="card" style={{ width: '100%', maxWidth: 460 }}>
            <h2 style={{ margin: '0 0 14px' }}>{t('buyer.sendEnquiry')}</h2>
            <div className="input-group">
              <label className="input-label">
                {lang === 'te' ? 'కావాల్సిన పరిమాణం (ఐచ్ఛికం)' : 'Requested Quantity (Optional)'}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                className="input-control"
                placeholder={lang === 'te' ? 'తెలియకపోతే ఖాళీగా ఉంచండి' : 'Leave blank if you want to discuss directly'}
                value={enquiryForm.requestedQuantity}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, requestedQuantity: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'ఆఫర్ ధర (₹)' : 'Offered Price (₹)'}</label>
              <input type="number" className="input-control" value={enquiryForm.offeredPrice} onChange={(e) => setEnquiryForm({ ...enquiryForm, offeredPrice: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{lang === 'te' ? 'సందేశం' : 'Message to Farmer'}</label>
              <textarea rows={3} className="input-control" value={enquiryForm.messageText} onChange={(e) => setEnquiryForm({ ...enquiryForm, messageText: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setEnquiryOpen(false)} className="btn btn-outline">{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary">{t('common.submit')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <form onSubmit={handleReport} className="card" style={{ width: '100%', maxWidth: 440 }}>
            <h2 style={{ margin: '0 0 14px' }}>{t('buyer.reportListing')}</h2>
            <div className="input-group">
              <label className="input-label">Reason</label>
              <select className="input-control" value={reportForm.category} onChange={(e) => setReportForm({ ...reportForm, category: e.target.value })}>
                <option value="PRICE_MISMATCH">Price Mismatch</option>
                <option value="QUALITY_ISSUE">Quality Issue</option>
                <option value="FAKE_LISTING">Fake Listing</option>
                <option value="SPAM">Spam</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Details</label>
              <textarea required rows={3} className="input-control" value={reportForm.description} onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setReportOpen(false)} className="btn btn-outline">{t('common.cancel')}</button>
              <button type="submit" className="btn btn-danger">{t('common.submit')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
