import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

const EQ_CAT_HI = {
  Tractors: 'ट्रैक्टर',
  Rotavators: 'रोटावेटर',
  Cultivators: 'कल्टीवेटर',
  Ploughs: 'हल (प्लाउ)',
  'Combine Harvesters': 'कंबाइन हार्वेस्टर',
  Reapers: 'रीपर',
  Threshers: 'थ्रेशर',
  'Seed Drills': 'सीड ड्रिल',
  Transplanters: 'ट्रांसप्लांटर',
  'Power Sprayers': 'पावर स्प्रेयर',
  'Drone Sprayers': 'ड्रोन स्प्रेयर',
  'Water Pumps': 'वॉटर पंप',
  'Tractor Trailers': 'ट्रैक्टर ट्रॉली',
  'Brush Cutters': 'ब्रश कटर',
  'Power Weeders': 'पावर वीडर',
  'Other Equipment': 'अन्य उपकरण',
};

export default function EquipmentRentalAdminSection() {
  const { pick, pickName } = useLanguage();
  const [data, setData] = useState(null);
  const [subTab, setSubTab] = useState('CATEGORIES'); // CATEGORIES | EQUIPMENT | BOOKINGS | REPORTS
  const [catForm, setCatForm] = useState({ categoryCode: '', nameEn: '', nameTe: '', descriptionEn: '' });
  const [editingCat, setEditingCat] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    apiRequest('/equipment-rental/admin/overview')
      .then(setData)
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await apiRequest('/equipment-rental/admin/categories', { method: 'POST', body: catForm });
      setCatForm({ categoryCode: '', nameEn: '', nameTe: '', descriptionEn: '' });
      setMsg(pick('Equipment category created!', 'యంత్ర వర్గం సృష్టించబడింది!', 'यंत्र श्रेणी बनाई गई!'));
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleSaveCategoryEdit = async (e) => {
    e.preventDefault();
    if (!editingCat) return;
    try {
      await apiRequest(`/equipment-rental/admin/categories/${editingCat.category_id}`, {
        method: 'PUT',
        body: {
          nameEn: editingCat.name_en,
          nameTe: editingCat.name_te,
          descriptionEn: editingCat.description_en,
          isActive: Boolean(editingCat.is_active),
        },
      });
      setEditingCat(null);
      setMsg(pick('Category updated!', 'వర్గం నవీకరించబడింది!', 'श्रेणी अपडेट की गई!'));
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const toggleCategoryActive = async (c) => {
    await apiRequest(`/equipment-rental/admin/categories/${c.category_id}`, {
      method: 'PUT',
      body: { isActive: !Number(c.is_active) },
    });
    load();
  };

  const moderateEquipment = async (eqId, body) => {
    await apiRequest(`/equipment-rental/admin/equipment/${eqId}/moderation`, {
      method: 'PATCH',
      body,
    });
    setMsg(pick(`Equipment #${eqId} updated`, `యంత్రం #${eqId} నవీకరించబడింది`, `यंत्र #${eqId} अपडेट किया गया`));
    load();
  };

  const moderateBooking = async (bookingId, body) => {
    await apiRequest(`/equipment-rental/admin/bookings/${bookingId}/moderate`, {
      method: 'PATCH',
      body,
    });
    setMsg(pick(`Booking #${bookingId} moderated`, `బుకింగ్ #${bookingId} సమీక్షించబడింది`, `बुकिंग #${bookingId} की समीक्षा की गई`));
    load();
  };

  if (err && !data) return <div className="alert alert-error">{err}</div>;
  if (!data) return <div className="card">{pick('Loading Equipment Rental Management...', 'యంత్ర అద్దె నిర్వహణ లోడ్ అవుతోంది...', 'यंत्र किराया प्रबंधन लोड हो रहा है...')}</div>;

  const { kpis, categories, equipment, bookings, reports } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {/* Top KPI Summary */}
      <div className="grid-4" style={{ gap: 12 }}>
        {[
          { label: pick('Equipment Categories', 'యంత్ర వర్గాలు', 'यंत्र श्रेणियाँ'), val: kpis.totalCategories },
          { label: pick('Total Machinery Listings', 'మొత్తం యంత్ర లిస్టింగ్‌లు', 'कुल यंत्र लिस्टिंग'), val: kpis.totalEquipment },
          { label: pick('Total Rental Bookings', 'మొత్తం అద్దె బుకింగ్‌లు', 'कुल किराया बुकिंग'), val: kpis.totalBookings },
          { label: pick('Disputed Bookings', 'వివాదాస్పద బుకింగ్‌లు', 'विवादित बुकिंग'), val: kpis.disputedBookings },
          { label: pick('Rental Volume (GMV)', 'అద్దె పరిమాణం (GMV)', 'कुल किराया कारोबार (GMV)'), val: `₹${Number(kpis.totalRentalGmv || 0).toLocaleString()}` },
          { label: pick('Conversion Rate', 'మార్పిడి రేటు', 'रूपांतरण दर'), val: `${reports.bookingConversion.conversionRatePct}%` },
        ].map((k) => (
          <div key={k.label} className="card">
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{k.label}</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 900, color: 'var(--green-primary)' }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Sub-Navigation */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          { id: 'CATEGORIES', label: `${pick('Category Management', 'వర్గ నిర్వహణ', 'श्रेणी प्रबंधन')} (${categories.length})` },
          { id: 'EQUIPMENT', label: `${pick('Equipment Management', 'యంత్రాల నిర్వహణ', 'यंत्र प्रबंधन')} (${equipment.length})` },
          { id: 'BOOKINGS', label: `${pick('Booking Management', 'బుకింగ్ నిర్వహణ', 'बुकिंग प्रबंधन')} (${bookings.length})` },
          { id: 'REPORTS', label: pick('Rental Reports & Analytics', 'అద్దె నివేదికలు & విశ్లేషణ', 'किराया रिपोर्ट और विश्लेषण') },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`btn ${subTab === t.id ? 'btn-primary' : 'btn-outline'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. CATEGORY MANAGEMENT */}
      {subTab === 'CATEGORIES' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{pick('Equipment Category Management', 'యంత్ర వర్గ నిర్వహణ', 'यंत्र श्रेणी प्रबंधन')}</h2>
          <form onSubmit={handleCreateCategory} className="grid-4" style={{ gap: 10, marginBottom: 18, alignItems: 'end' }}>
            <div>
              <label className="input-label">{pick('Code', 'కోడ్', 'कोड')} *</label>
              <input required className="input-control" value={catForm.categoryCode} onChange={(e) => setCatForm((p) => ({ ...p, categoryCode: e.target.value }))} placeholder="LASER_LEVELLER" />
            </div>
            <div>
              <label className="input-label">{pick('Name (English)', 'పేరు (ఆంగ్లం)', 'नाम (अंग्रेजी)')} *</label>
              <input required className="input-control" value={catForm.nameEn} onChange={(e) => setCatForm((p) => ({ ...p, nameEn: e.target.value }))} placeholder="Laser Land Leveller" />
            </div>
            <div>
              <label className="input-label">{pick('Name (Telugu)', 'పేరు (తెలుగు)', 'नाम (तेलुगु)')}</label>
              <input className="input-control" value={catForm.nameTe} onChange={(e) => setCatForm((p) => ({ ...p, nameTe: e.target.value }))} placeholder="లేజర్ ల్యాండ్ లెవెలర్" />
            </div>
            <button type="submit" className="btn btn-primary">+ {pick('Create Category', 'వర్గం సృష్టించండి', 'श्रेणी बनाएं')}</button>
          </form>

          {editingCat && (
            <form onSubmit={handleSaveCategoryEdit} className="card" style={{ background: '#f0fdf4', marginBottom: 16 }}>
              <h4 style={{ marginTop: 0 }}>{pick('Edit Category', 'వర్గాన్ని సవరించండి', 'श्रेणी संपादित करें')}: {editingCat.category_code}</h4>
              <div className="grid-3" style={{ gap: 10 }}>
                <input className="input-control" value={editingCat.name_en} onChange={(e) => setEditingCat((p) => ({ ...p, name_en: e.target.value }))} placeholder={pick('English Name', 'ఆంగ్ల పేరు', 'अंग्रेजी नाम')} />
                <input className="input-control" value={editingCat.name_te} onChange={(e) => setEditingCat((p) => ({ ...p, name_te: e.target.value }))} placeholder={pick('Telugu Name', 'తెలుగు పేరు', 'तेलुगु नाम')} />
                <input className="input-control" value={editingCat.description_en || ''} onChange={(e) => setEditingCat((p) => ({ ...p, description_en: e.target.value }))} placeholder={pick('Description', 'వివరణ', 'विवरण')} />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button type="submit" className="btn btn-primary">{pick('Save Changes', 'మార్పులను సేవ్ చేయండి', 'परिवर्तन सहेजें')}</button>
                <button type="button" onClick={() => setEditingCat(null)} className="btn btn-outline">{pick('Cancel', 'రద్దు చేయి', 'रद्द करें')}</button>
              </div>
            </form>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th>{pick('Code', 'కోడ్', 'कोड')}</th>
                  <th>{pick('English', 'ఆంగ్లం', 'अंग्रेजी')}</th>
                  <th>{pick('Telugu', 'తెలుగు', 'तेलुगु')}</th>
                  <th>{pick('Listings', 'లిస్టింగ్‌లు', 'लिस्टिंग')}</th>
                  <th>{pick('Status', 'స్థితి', 'स्थिति')}</th>
                  <th>{pick('Actions', 'చర్యలు', 'कार्रवाई')}</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.category_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px 6px' }}><strong>{c.category_code}</strong></td>
                    <td>{c.name_en}</td>
                    <td>{c.name_te}</td>
                    <td>{c.total_listings}</td>
                    <td><span className={`badge ${Number(c.is_active) === 1 ? 'badge-green' : 'badge-amber'}`}>{Number(c.is_active) === 1 ? pick('ACTIVE', 'సక్రియం', 'सक्रिय') : pick('INACTIVE', 'నిష్క్రియం', 'निष्क्रिय')}</span></td>
                    <td style={{ display: 'flex', gap: 6, padding: '6px 0' }}>
                      <button type="button" onClick={() => setEditingCat({ ...c })} className="btn btn-outline" style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.8rem' }}>{pick('Edit', 'సవరించు', 'संपादित करें')}</button>
                      <button type="button" onClick={() => toggleCategoryActive(c)} className="btn btn-outline" style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.8rem' }}>
                        {Number(c.is_active) === 1 ? pick('Deactivate', 'నిష్క్రియం చేయి', 'निष्क्रिय करें') : pick('Activate', 'సక్రియం చేయి', 'सक्रिय करें')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. EQUIPMENT MANAGEMENT */}
      {subTab === 'EQUIPMENT' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {equipment.map((eq) => {
            const docs = (eq.media || []).filter((m) => ['OWNERSHIP_PROOF', 'REGISTRATION_DOC', 'INSURANCE_DOC'].includes(m.media_type));
            return (
              <div key={eq.equipment_id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-blue">{pickName(eq.category_name_en, eq.category_name_te, EQ_CAT_HI[eq.category_name_en])}</span>
                      <span className={`badge ${eq.listing_status === 'ACTIVE' ? 'badge-green' : 'badge-amber'}`}>{eq.listing_status}</span>
                      <span className="badge badge-blue">{pick('Approval', 'ఆమోదం', 'स्वीकृति')}: {eq.admin_approval_status}</span>
                      <span className={`badge ${eq.owner_verified ? 'badge-green' : 'badge-amber'}`}>
                        {eq.owner_verified ? pick('Owner Verified', 'యజమాని ధృవీకరించబడింది', 'मालिक सत्यापित') : pick('Owner Unverified', 'యజమాని ధృవీకరించబడలేదు', 'मालिक असत्यापित')}
                      </span>
                    </div>
                    <h3 style={{ margin: '6px 0 4px' }}>
                      <Link to={`/equipment-rental/${eq.equipment_id}`}>{eq.equipment_name}</Link> ({eq.brand} {eq.model})
                    </h3>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      {pick('Owner', 'యజమాని', 'मालिक')}: <strong>{eq.owner_name}</strong> ({eq.owner_mobile}) • {pickName(eq.mandal_name_en, eq.mandal_name_te)}, {pickName(eq.district_name_en, eq.district_name_te)} • {pick('Reg', 'రిజిస్ట్రేషన్', 'पंजीकरण')}: {eq.registration_number || pick('N/A', 'లేదు', 'उपलब्ध नहीं')}
                    </div>
                    {docs.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        {docs.map((d) => (
                          <a key={d.media_id} href={d.file_url} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ minHeight: 30, padding: '2px 10px', fontSize: '0.78rem' }}>
                            {pick('View', 'చూడండి', 'देखें')} {d.media_type}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>{pick('No ownership/RC/insurance docs uploaded.', 'యాజమాన్య/RC/బీమా పత్రాలు అప్‌లోడ్ చేయబడలేదు.', 'मालिकाना/आरसी/बीमा दस्तावेज़ अपलोड नहीं किए गए हैं।')}</div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button type="button" onClick={() => moderateEquipment(eq.equipment_id, { adminApprovalStatus: 'APPROVED', ownerVerified: true })} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.82rem' }}>
                      {pick('Approve & Verify Owner', 'ఆమోదించు & యజమానిని ధృవీకరించు', 'स्वीकृत करें व मालिक सत्यापित करें')}
                    </button>
                    <button type="button" onClick={() => moderateEquipment(eq.equipment_id, { adminApprovalStatus: 'REJECTED' })} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.82rem', color: '#dc2626' }}>
                      {pick('Reject', 'తిరస్కరించు', 'अस्वीकार करें')}
                    </button>
                    <button type="button" onClick={() => moderateEquipment(eq.equipment_id, { adminApprovalStatus: 'SUSPENDED', approvalRemarks: 'Suspended by Admin review' })} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.82rem', color: '#b45309' }}>
                      {pick('Suspend', 'సస్పెండ్ చేయి', 'निलंबित करें')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. BOOKING MANAGEMENT */}
      {subTab === 'BOOKINGS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bookings.map((b) => (
            <div key={b.booking_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <strong>{b.booking_code}</strong> • <span className="badge badge-blue">{b.booking_status}</span> • <span className="badge badge-amber">{pick('Pay', 'చెల్లింపు', 'भुगतान')}: {b.payment_status}</span>
                  <div style={{ fontWeight: 800, marginTop: 4 }}>{b.equipment_name} ({pickName(b.category_name_en, b.category_name_te, EQ_CAT_HI[b.category_name_en])})</div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {pick('Farmer', 'రైతు', 'किसान')}: {b.renter_name} ({b.renter_mobile}) → {pick('Owner', 'యజమాని', 'मालिक')}: {b.owner_name} ({b.owner_mobile})
                  </div>
                  <div style={{ fontSize: '0.86rem', marginTop: 4 }}>
                    {pick('Date', 'తేదీ', 'तारीख')}: {b.rental_date} ({b.start_time}–{b.end_time}) • {pick('Rent', 'అద్దె', 'किराया')}: ₹{Number(b.total_rental_charges).toLocaleString()} + {pick('Deposit', 'డిపాజిట్', 'जमा')}: ₹{Number(b.security_deposit_amount).toLocaleString()}
                  </div>
                  {b.dispute_reason && <div style={{ color: '#b91c1c', fontWeight: 700, fontSize: '0.84rem', marginTop: 4 }}>{pick('Dispute', 'వివాదం', 'विवाद')}: {b.dispute_reason}</div>}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {['REQUESTED', 'ACCEPTED', 'CONFIRMED', 'DISPUTED'].includes(b.booking_status) && (
                    <button type="button" onClick={() => moderateBooking(b.booking_id, { bookingStatus: 'CANCELLED', adminNotes: 'Cancelled by Admin' })} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.82rem', color: '#dc2626' }}>
                      {pick('Admin Cancel', 'అడ్మిన్ రద్దు', 'एडमिन द्वारा रद्द')}
                    </button>
                  )}
                  {b.booking_status === 'DISPUTED' && (
                    <>
                      <button type="button" onClick={() => moderateBooking(b.booking_id, { bookingStatus: 'COMPLETED', paymentStatus: 'REFUNDED', disputeResolutionNotes: 'Dispute resolved & deposit refunded by Admin' })} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.82rem' }}>
                        {pick('Resolve Dispute (Complete + Refund Deposit)', 'వివాదం పరిష్కరించు (పూర్తి + డిపాజిట్ వాపసు)', 'विवाद सुलझाएं (पूर्ण + जमा वापसी)')}
                      </button>
                      <button type="button" onClick={() => moderateBooking(b.booking_id, { bookingStatus: 'CANCELLED', paymentStatus: 'REFUNDED', disputeResolutionNotes: 'Cancelled & refunded after dispute' })} className="btn btn-secondary" style={{ minHeight: 36, fontSize: '0.82rem' }}>
                        {pick('Cancel & Refund', 'రద్దు & వాపసు', 'रद्द व धनवापसी')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. ALL 6 REPORTS */}
      {subTab === 'REPORTS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Booking Conversion + Equipment Availability */}
          <div className="grid-2" style={{ gap: 16 }}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>{pick('Booking Conversion Report', 'బుకింగ్ మార్పిడి నివేదిక', 'बुकिंग रूपांतरण रिपोर्ट')}</h3>
              <div style={{ display: 'grid', gap: 8, fontSize: '0.94rem' }}>
                <div>{pick('Total Requests', 'మొత్తం అభ్యర్థనలు', 'कुल अनुरोध')}: <strong>{reports.bookingConversion.totalRequests}</strong></div>
                <div>{pick('Accepted', 'ఆమోదించబడినవి', 'स्वीकृत')}: <strong>{reports.bookingConversion.acceptedCount}</strong></div>
                <div>{pick('Confirmed', 'నిర్ధారించబడినవి', 'पुष्ट')}: <strong>{reports.bookingConversion.confirmedCount}</strong> ({reports.bookingConversion.conversionRatePct}%)</div>
                <div>{pick('Completed', 'పూర్తయినవి', 'पूर्ण')}: <strong>{reports.bookingConversion.completedCount}</strong> ({reports.bookingConversion.completionRatePct}%)</div>
                <div>{pick('Cancelled / Rejected / Expired', 'రద్దు / తిరస్కరించబడినవి / గడువు ముగిసినవి', 'रद्द / अस्वीकृत / समाप्त')}: <strong>{reports.bookingConversion.cancelledOrRejected}</strong></div>
                <div>{pick('Disputed', 'వివాదాస్పదమైనవి', 'विवादित')}: <strong>{reports.bookingConversion.disputedCount}</strong></div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>{pick('Equipment Availability Report', 'యంత్ర లభ్యత నివేదిక', 'यंत्र उपलब्धता रिपोर्ट')}</h3>
              <div style={{ display: 'grid', gap: 8, fontSize: '0.94rem' }}>
                <div>{pick('Total Listed', 'మొత్తం నమోదు చేసినవి', 'कुल सूचीबद्ध')}: <strong>{reports.availabilityReport.total}</strong></div>
                <div>{pick('Active & Available', 'క్రియాశీల & అందుబాటులో', 'सक्रिय और उपलब्ध')}: <strong>{reports.availabilityReport.active}</strong></div>
                <div>{pick('Drafts', 'డ్రాఫ్ట్‌లు', 'ड्राफ्ट')}: <strong>{reports.availabilityReport.draft}</strong> | {pick('Inactive', 'నిష్క్రియం', 'निष्क्रिय')}: <strong>{reports.availabilityReport.inactive}</strong></div>
                <div>{pick('Suspended / Rejected', 'సస్పెండ్ / తిరస్కరించబడినవి', 'निलंबित / अस्वीकृत')}: <strong>{reports.availabilityReport.suspendedOrRejected}</strong></div>
                <div>{pick('With Operator', 'ఆపరేటర్‌తో', 'ऑपरेटर सहित')}: <strong>{reports.availabilityReport.operatorProvided}</strong></div>
                <div>{pick('With Delivery', 'డెలివరీతో', 'डिलीवरी सहित')}: <strong>{reports.availabilityReport.deliveryProvided}</strong></div>
              </div>
            </div>
          </div>

          {/* District-wise & Category-wise */}
          <div className="grid-2" style={{ gap: 16 }}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>{pick('District-wise Equipment Listings', 'జిల్లాల వారీగా యంత్ర లిస్టింగ్‌లు', 'जिलेवार यंत्र लिस्टिंग')}</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>{pick('District', 'జిల్లా', 'जिला')}</th><th>{pick('Total', 'మొత్తం', 'कुल')}</th><th>{pick('Active', 'క్రియాశీలం', 'सक्रिय')}</th><th>{pick('Bookings', 'బుకింగ్‌లు', 'बुकिंग')}</th></tr></thead>
                <tbody>
                  {reports.districtReport.map((d) => (
                    <tr key={d.district_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 0' }}>{pickName(d.district_name_en, d.district_name_te)}</td>
                      <td><strong>{d.totalListings}</strong></td>
                      <td>{d.activeListings}</td>
                      <td>{d.totalBookings}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>{pick('Category-wise Rentals', 'వర్గాల వారీగా అద్దెలు', 'श्रेणीवार किराया')}</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>{pick('Category', 'వర్గం', 'श्रेणी')}</th><th>{pick('Machines', 'యంత్రాలు', 'यंत्र')}</th><th>{pick('Bookings', 'బుకింగ్‌లు', 'बुकिंग')}</th><th>{pick('Volume', 'పరిమాణం', 'कारोबार')}</th></tr></thead>
                <tbody>
                  {reports.categoryReport.filter((c) => Number(c.equipmentCount) > 0 || Number(c.bookingsCount) > 0).map((c) => (
                    <tr key={c.category_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 0' }}>{pickName(c.name_en, c.name_te, EQ_CAT_HI[c.name_en])}</td>
                      <td>{c.equipmentCount}</td>
                      <td><strong>{c.bookingsCount}</strong> ({c.completedCount} {pick('done', 'పూర్తి', 'पूर्ण')})</td>
                      <td>₹{Number(c.rentalVolume || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Owner-wise Activity & Transactions */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>{pick('Owner-wise Rental Activity', 'యజమానుల వారీగా అద్దె కార్యకలాపాలు', 'मालिकवार किराया गतिविधि')}</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>{pick('Owner', 'యజమాని', 'मालिक')}</th><th>{pick('Mobile', 'మొబైల్', 'मोबाइल')}</th><th>{pick('Machines', 'యంత్రాలు', 'यंत्र')}</th><th>{pick('Total Bookings', 'మొత్తం బుకింగ్‌లు', 'कुल बुकिंग')}</th><th>{pick('Earnings', 'ఆదాయం', 'कमाई')}</th></tr></thead>
              <tbody>
                {reports.ownerReport.map((o) => (
                  <tr key={o.user_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 0' }}><strong>{o.ownerName}</strong></td>
                    <td>{o.ownerMobile}</td>
                    <td>{o.equipmentCount}</td>
                    <td>{o.totalBookings}</td>
                    <td><strong>₹{Number(o.earnings || 0).toLocaleString()}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>{pick('Rental Transaction Report', 'అద్దె లావాదేవీల నివేదిక', 'किराया लेनदेन रिपोर्ट')}</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>{pick('Code', 'కోడ్', 'कोड')}</th><th>{pick('Date', 'తేదీ', 'तारीख')}</th><th>{pick('Equipment', 'యంత్రం', 'यंत्र')}</th><th>{pick('Farmer', 'రైతు', 'किसान')}</th><th>{pick('Owner', 'యజమాని', 'मालिक')}</th><th>{pick('Rent', 'అద్దె', 'किराया')}</th><th>{pick('Deposit', 'డిపాజిట్', 'जमा')}</th><th>{pick('Status', 'స్థితి', 'स्थिति')}</th><th>{pick('Payment', 'చెల్లింపు', 'भुगतान')}</th></tr></thead>
                <tbody>
                  {reports.transactionReport.map((t) => (
                    <tr key={t.booking_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 4px' }}><strong>{t.booking_code}</strong></td>
                      <td>{t.rental_date}</td>
                      <td>{t.equipment_name}</td>
                      <td>{t.renter_name}</td>
                      <td>{t.owner_name}</td>
                      <td>₹{Number(t.total_rental_charges).toLocaleString()}</td>
                      <td>₹{Number(t.security_deposit_amount).toLocaleString()}</td>
                      <td>{t.booking_status}</td>
                      <td>{t.payment_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
