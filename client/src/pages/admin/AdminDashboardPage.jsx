import React, { useEffect, useState } from 'react';
import { BarChart3, Users, ShieldCheck, Package, AlertTriangle, FileDown, Lock, ClipboardList, MapPin } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useMasterData } from '../../context/MasterDataContext';
import AiFarmingAdminSection from './AiFarmingAdminSection';
import SellerAdminSection from './SellerAdminSection';
import EquipmentRentalAdminSection from './EquipmentRentalAdminSection';

const ADMIN_TABS = [
  { id: 'ANALYTICS', en: 'Analytics', te: 'విశ్లేషణలు', hi: 'विश्लेषण' },
  { id: 'EQUIPMENT_RENTAL', en: 'Equipment Rental Management', te: 'యంత్ర అద్దె నిర్వహణ', hi: 'यंत्र किराया प्रबंधन' },
  { id: 'AI_FARMING', en: 'AI Farming Admin', te: 'AI వ్యవసాయ నిర్వహణ', hi: 'AI कृषि प्रशासन' },
  { id: 'INPUT_SELLERS', en: 'Agri Input Sellers Admin', te: 'వ్యవసాయ ఇన్‌పుట్ విక్రేతలు', hi: 'कृषि इनपुट विक्रेता प्रशासन' },
  { id: 'VERIFICATIONS', en: 'Verifications', te: 'ధృవీకరణలు', hi: 'सत्यापन' },
  { id: 'LISTINGS', en: 'Listings Approval', te: 'లిస్టింగ్ ఆమోదం', hi: 'लिस्टिंग स्वीकृति' },
  { id: 'USERS', en: 'Users', te: 'వినియోగదారులు', hi: 'उपयोगकर्ता' },
  { id: 'REQUIREMENTS', en: 'Buyer Requirements', te: 'కొనుగోలుదారు అవసరాలు', hi: 'खरीदार आवश्यकताएं' },
  { id: 'ENQUIRIES', en: 'Enquiries', te: 'విచారణలు', hi: 'पूछताछ' },
  { id: 'COMPLAINTS', en: 'Complaints', te: 'ఫిర్యాదులు', hi: 'शिकायतें' },
  { id: 'COORDINATORS', en: 'Field Coordinators', te: 'ఫీల్డ్ కోఆర్డినేటర్లు', hi: 'फील्ड समन्वयक' },
  { id: 'MASTERS', en: 'Masters (Crops & Locations)', te: 'మాస్టర్ డేటా (పంటలు & ప్రాంతాలు)', hi: 'मास्टर डेटा (फसलें व स्थान)' },
  { id: 'ROLES', en: 'Roles & Permissions', te: 'పాత్రలు & అనుమతులు', hi: 'भूमिकाएं व अनुमतियाँ' },
  { id: 'AUDIT', en: 'Audit Logs', te: 'ఆడిట్ లాగ్‌లు', hi: 'ऑडिट लॉग' },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { pick, pickName } = useLanguage();
  const { districts, mandals, categories, products, reloadMaster } = useMasterData();
  const [tab, setTab] = useState('ANALYTICS');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [listings, setListings] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [coordinators, setCoordinators] = useState([]);
  const [roles, setRoles] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [msg, setMsg] = useState('');

  const [newCoord, setNewCoord] = useState({ fullName: '', mobileNumber: '', districtId: '' });
  const [newProd, setNewProd] = useState({ categoryId: '', productCode: '', nameEn: '', nameTe: '' });
  const [newLoc, setNewLoc] = useState({ type: 'VILLAGE', parentId: '', code: '', nameEn: '', nameTe: '' });

  const loadTab = async (targetTab) => {
    try {
      if (targetTab === 'ANALYTICS') setAnalytics(await apiRequest('/admin/analytics'));
      if (targetTab === 'VERIFICATIONS') setVerifications((await apiRequest('/admin/verifications')).verifications || []);
      if (targetTab === 'LISTINGS') setListings((await apiRequest('/admin/listings')).listings || []);
      if (targetTab === 'USERS') setUsers((await apiRequest('/admin/users')).users || []);
      if (targetTab === 'REQUIREMENTS') setRequirements((await apiRequest('/admin/requirements')).requirements || []);
      if (targetTab === 'ENQUIRIES') setEnquiries((await apiRequest('/admin/enquiries')).enquiries || []);
      if (targetTab === 'COMPLAINTS') setComplaints((await apiRequest('/admin/complaints')).complaints || []);
      if (targetTab === 'COORDINATORS') setCoordinators((await apiRequest('/admin/coordinators')).coordinators || []);
      if (targetTab === 'ROLES' && user?.role === 'ADMIN') setRoles((await apiRequest('/admin/roles')).permissions || []);
      if (targetTab === 'AUDIT') setAuditLogs((await apiRequest('/admin/audit-logs')).logs || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadTab(tab);
  }, [tab]);

  const handleVerification = async (id, status) => {
    await apiRequest(`/admin/verifications/${id}`, {
      method: 'PATCH',
      body: { verificationStatus: status, reviewerNotes: `Marked ${status} from Admin Dashboard` },
    });
    setMsg(pick(`Verification #${id} updated to ${status}`, `ధృవీకరణ #${id} ${status} గా నవీకరించబడింది`, `सत्यापन #${id} को ${status} पर अपडेट किया गया`));
    loadTab('VERIFICATIONS');
  };

  const handleListingApproval = async (id, status) => {
    await apiRequest(`/admin/listings/${id}/approval`, {
      method: 'PATCH',
      body: { listingStatus: status, approvalRemarks: `Admin set ${status}` },
    });
    setMsg(pick(`Listing #${id} set to ${status}`, `లిస్టింగ్ #${id} ${status} గా సెట్ చేయబడింది`, `लिस्टिंग #${id} को ${status} पर सेट किया गया`));
    loadTab('LISTINGS');
  };

  const handleUserStatus = async (id, accountStatus) => {
    await apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { accountStatus } });
    loadTab('USERS');
  };

  const handleComplaint = async (id, status) => {
    await apiRequest(`/admin/complaints/${id}`, {
      method: 'PATCH',
      body: { complaintStatus: status, resolutionNotes: `Updated to ${status}` },
    });
    loadTab('COMPLAINTS');
  };

  const handleExportReport = async () => {
    const data = await apiRequest('/admin/reports/export');
    const rows = data.rows || [];
    const headers = ['listing_id', 'product_name_en', 'variety_name_en', 'available_quantity', 'unit_name_en', 'expected_price', 'district_name_en', 'farmer_name', 'listing_status'];
    const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agriconnect-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const handleAddCoordinator = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/coordinators', {
      method: 'POST',
      body: { ...newCoord, districtId: Number(newCoord.districtId || districts[0]?.district_id) },
    });
    setNewCoord({ fullName: '', mobileNumber: '', districtId: '' });
    loadTab('COORDINATORS');
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/masters/products', {
      method: 'POST',
      body: { ...newProd, categoryId: Number(newProd.categoryId || categories[0]?.category_id) },
    });
    setNewProd({ categoryId: '', productCode: '', nameEn: '', nameTe: '' });
    await reloadMaster();
    setMsg(pick('Product added to master catalog!', 'మాస్టర్ జాబితాకు పంట జోడించబడింది!', 'उत्पाद मास्टर सूची में जोड़ा गया!'));
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/masters/locations', {
      method: 'POST',
      body: { ...newLoc, parentId: Number(newLoc.parentId || mandals[0]?.mandal_id) },
    });
    setNewLoc({ type: 'VILLAGE', parentId: '', code: '', nameEn: '', nameTe: '' });
    await reloadMaster();
    setMsg(pick('Location added to master!', 'మాస్టర్‌కు ప్రాంతం జోడించబడింది!', 'स्थान मास्टर में जोड़ा गया!'));
  };

  const toggleRolePerm = async (perm, key) => {
    await apiRequest('/admin/roles', {
      method: 'PUT',
      body: {
        permissionId: perm.permission_id,
        canView: key === 'can_view' ? !perm.can_view : Boolean(perm.can_view),
        canCreate: key === 'can_create' ? !perm.can_create : Boolean(perm.can_create),
        canEdit: key === 'can_edit' ? !perm.can_edit : Boolean(perm.can_edit),
        canDelete: key === 'can_delete' ? !perm.can_delete : Boolean(perm.can_delete),
        canApprove: key === 'can_approve' ? !perm.can_approve : Boolean(perm.can_approve),
      },
    });
    loadTab('ROLES');
  };

  return (
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            <BarChart3 size={24} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--green-primary)' }} />
            {pick('AgriConnect Operations & Admin Dashboard', 'AgriConnect కార్యకలాపాలు & అడ్మిన్ డాష్‌బోర్డ్', 'एग्रीकनेक्ट संचालन और एडमिन डैशबोर्ड')}
          </h1>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {pick('Signed in as', 'లాగిన్ అయినవారు', 'लॉगिन उपयोगकर्ता')}: <strong>{user?.full_name}</strong> ({user?.role})
          </div>
        </div>
        <button type="button" onClick={handleExportReport} className="btn btn-secondary">
          <FileDown size={18} /> {pick('Export CSV Report', 'CSV నివేదిక ఎగుమతి చేయండి', 'CSV रिपोर्ट निर्यात करें')}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {/* Admin Module Switcher */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {ADMIN_TABS.map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            onClick={() => setTab(tItem.id)}
            className={`btn ${tab === tItem.id ? 'btn-primary' : 'btn-outline'}`}
            style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.9rem' }}
          >
            {pick(tItem.en, tItem.te, tItem.hi)}
          </button>
        ))}
      </div>

      {/* EQUIPMENT RENTAL MANAGEMENT */}
      {tab === 'EQUIPMENT_RENTAL' && <EquipmentRentalAdminSection />}

      {/* ANALYTICS */}
      {tab === 'ANALYTICS' && analytics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="grid-4">
            {[
              { label: pick('Total Farmers', 'మొత్తం రైతులు', 'कुल किसान'), val: analytics.kpis.totalFarmers, color: '#1b7f3b' },
              { label: pick('Total Buyers', 'మొత్తం కొనుగోలుదారులు', 'कुल खरीदार'), val: analytics.kpis.totalBuyers, color: '#0284c7' },
              { label: pick('Verified Farmers', 'ధృవీకరించిన రైతులు', 'सत्यापित किसान'), val: analytics.kpis.verifiedFarmers, color: '#16a34a' },
              { label: pick('Active Listings', 'క్రియాశీల లిస్టింగ్‌లు', 'सक्रिय लिस्टिंग'), val: analytics.kpis.activeListings, color: '#1b7f3b' },
              { label: pick('Upcoming Harvests', 'రాబోయే పంటలు', 'आगामी कटाई'), val: analytics.kpis.upcomingHarvestListings, color: '#d97706' },
              { label: pick('Ready-for-Sale', 'అమ్మకానికి సిద్ధం', 'बिक्री के लिए तैयार'), val: analytics.kpis.readyForSaleProducts, color: '#0284c7' },
              { label: pick('Buyer Requirements', 'కొనుగోలుదారు అవసరాలు', 'खरीदार आवश्यकताएं'), val: analytics.kpis.buyerRequirements, color: '#6b4f2a' },
              { label: pick('Total Enquiries', 'మొత్తం విచారణలు', 'कुल पूछताछ'), val: analytics.kpis.totalEnquiries, color: '#16a34a' },
            ].map((kpi) => (
              <div key={kpi.label} className="card">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{kpi.label}</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: kpi.color, marginTop: 4 }}>{kpi.val}</div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 style={{ margin: '0 0 12px' }}>{pick('District-wise Registrations & Supply', 'జిల్లాల వారీగా నమోదులు & సరఫరా', 'जिलेवार पंजीकरण और आपूर्ति')}</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                    <th style={{ padding: 8 }}>{pick('District', 'జిల్లా', 'जिला')}</th>
                    <th style={{ padding: 8 }}>{pick('Farmers', 'రైతులు', 'किसान')}</th>
                    <th style={{ padding: 8 }}>{pick('Buyers', 'కొనుగోలుదారులు', 'खरीदार')}</th>
                    <th style={{ padding: 8 }}>{pick('Active Listings', 'క్రియాశీల లిస్టింగ్‌లు', 'सक्रिय लिस्टिंग')}</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.districtRegistrations.map((d) => (
                    <tr key={d.district_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 8, fontWeight: 700 }}>{pickName(d.district_name_en, d.district_name_te)}</td>
                      <td style={{ padding: 8 }}>{d.farmersCount}</td>
                      <td style={{ padding: 8 }}>{d.buyersCount}</td>
                      <td style={{ padding: 8 }}>{d.listingsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 12px' }}>{pick('User Engagement Summary', 'వినియోగదారుల స్పందన సారాంశం', 'उपयोगकर्ता सहभागिता सारांश')}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="card" style={{ background: 'var(--bg-mint)', padding: 12 }}>
                  <strong>{pick('Listing Views', 'లిస్టింగ్ వీక్షణలు', 'लिस्टिंग दृश्य')}:</strong> {analytics.userEngagement.totalViews}
                </div>
                <div className="card" style={{ background: 'var(--bg-mint)', padding: 12 }}>
                  <strong>{pick('Total Buyer Enquiries', 'మొత్తం కొనుగోలుదారు విచారణలు', 'कुल खरीदार पूछताछ')}:</strong> {analytics.userEngagement.totalEnquiries}
                </div>
                <div className="card" style={{ background: 'var(--bg-mint)', padding: 12 }}>
                  <strong>{pick('Direct Call / WhatsApp Logs', 'నేరుగా కాల్ / వాట్సాప్ లాగ్‌లు', 'सीधे कॉल / व्हाट्सएप लॉग')}:</strong> {analytics.userEngagement.totalDirectContacts}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 12px' }}>{pick('Product-wise Availability & Price Comparison', 'పంటల వారీగా లభ్యత & ధరల పోలిక', 'उत्पादवार उपलब्धता और मूल्य तुलना')}</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                  <th style={{ padding: 8 }}>{pick('Product', 'పంట', 'उत्पाद')}</th>
                  <th style={{ padding: 8 }}>{pick('Listings', 'లిస్టింగ్‌లు', 'लिस्टिंग')}</th>
                  <th style={{ padding: 8 }}>{pick('Total Available (KG)', 'మొత్తం లభ్యత (కిలోలు)', 'कुल उपलब्ध (किग्रा)')}</th>
                  <th style={{ padding: 8 }}>{pick('Min Price', 'కనీస ధర', 'न्यूनतम कीमत')}</th>
                  <th style={{ padding: 8 }}>{pick('Avg Price', 'సగటు ధర', 'औसत कीमत')}</th>
                  <th style={{ padding: 8 }}>{pick('Max Price', 'గరిష్ట ధర', 'अधिकतम कीमत')}</th>
                </tr>
              </thead>
              <tbody>
                {analytics.productAvailability.map((p) => (
                  <tr key={p.product_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{pickName(p.product_name_en, p.product_name_te)}</td>
                    <td style={{ padding: 8 }}>{p.listingsCount}</td>
                    <td style={{ padding: 8 }}>{Number(p.totalAvailableKg).toLocaleString('en-IN')} {pick('kg', 'కిలోలు', 'किग्रा')}</td>
                    <td style={{ padding: 8 }}>₹{p.minPrice}</td>
                    <td style={{ padding: 8, fontWeight: 700, color: 'var(--green-primary)' }}>₹{p.avgPrice}</td>
                    <td style={{ padding: 8 }}>₹{p.maxPrice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VERIFICATIONS */}
      {tab === 'VERIFICATIONS' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h2 style={{ margin: '0 0 14px' }}><ShieldCheck size={20} /> {pick('Farmer & Buyer Verifications', 'రైతు & కొనుగోలుదారు ధృవీకరణలు', 'किसान और खरीदार सत्यापन')}</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>{pick('User', 'వినియోగదారు', 'उपयोगकर्ता')}</th>
                <th style={{ padding: 8 }}>{pick('Type', 'రకం', 'प्रकार')}</th>
                <th style={{ padding: 8 }}>{pick('District', 'జిల్లా', 'जिला')}</th>
                <th style={{ padding: 8 }}>{pick('Document', 'పత్రం', 'दस्तावेज़')}</th>
                <th style={{ padding: 8 }}>{pick('Status', 'స్థితి', 'स्थिति')}</th>
                <th style={{ padding: 8 }}>{pick('Actions', 'చర్యలు', 'कार्रवाई')}</th>
              </tr>
            </thead>
            <tbody>
              {verifications.map((v) => (
                <tr key={v.verification_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8 }}><strong>{v.full_name}</strong><br />{v.mobile_number}</td>
                  <td style={{ padding: 8 }}>{v.verification_type}</td>
                  <td style={{ padding: 8 }}>{pickName(v.district_name_en, v.district_name_te) || '-'}</td>
                  <td style={{ padding: 8 }}>{v.document_type || '-'} {v.document_number_masked || ''}</td>
                  <td style={{ padding: 8 }}><span className="badge badge-blue">{v.verification_status}</span></td>
                  <td style={{ padding: 8, display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => handleVerification(v.verification_id, 'VERIFIED')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>{pick('Approve', 'ఆమోదించు', 'स्वीकृत करें')}</button>
                    <button type="button" onClick={() => handleVerification(v.verification_id, 'REJECTED')} className="btn btn-danger" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>{pick('Reject', 'తిరస్కరించు', 'अस्वीकार करें')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* LISTINGS APPROVAL */}
      {tab === 'LISTINGS' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h2 style={{ margin: '0 0 14px' }}><Package size={20} /> {pick('Product Listing Approval & Moderation', 'పంట లిస్టింగ్ ఆమోదం & నియంత్రణ', 'उत्पाद लिस्टिंग स्वीकृति और समीक्षा')}</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>{pick('Crop', 'పంట', 'फसल')}</th>
                <th style={{ padding: 8 }}>{pick('Farmer', 'రైతు', 'किसान')}</th>
                <th style={{ padding: 8 }}>{pick('District', 'జిల్లా', 'जिला')}</th>
                <th style={{ padding: 8 }}>{pick('Qty & Price', 'పరిమాణం & ధర', 'मात्रा और कीमत')}</th>
                <th style={{ padding: 8 }}>{pick('Status', 'స్థితి', 'स्थिति')}</th>
                <th style={{ padding: 8 }}>{pick('Actions', 'చర్యలు', 'कार्रवाई')}</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.listing_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8 }}><strong>{pickName(l.product_name_en, l.product_name_te)}</strong> ({pickName(l.variety_name_en, l.variety_name_te) || '-'})</td>
                  <td style={{ padding: 8 }}>{l.farmer_name}</td>
                  <td style={{ padding: 8 }}>{pickName(l.district_name_en, l.district_name_te)}</td>
                  <td style={{ padding: 8 }}>{l.available_quantity} {pickName(l.unit_name_en, l.unit_name_te)} • ₹{l.expected_price}</td>
                  <td style={{ padding: 8 }}><span className="badge badge-green">{l.listing_status}</span></td>
                  <td style={{ padding: 8, display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => handleListingApproval(l.listing_id, 'ACTIVE')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>{pick('Approve', 'ఆమోదించు', 'स्वीकृत करें')}</button>
                    <button type="button" onClick={() => handleListingApproval(l.listing_id, 'INACTIVE')} className="btn btn-danger" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>{pick('Deactivate', 'నిష్క్రియం చేయి', 'निष्क्रिय करें')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* USERS */}
      {tab === 'USERS' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h2 style={{ margin: '0 0 14px' }}><Users size={20} /> {pick('User Management', 'వినియోగదారుల నిర్వహణ', 'उपयोगकर्ता प्रबंधन')}</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>{pick('Name', 'పేరు', 'नाम')}</th>
                <th style={{ padding: 8 }}>{pick('Mobile', 'మొబైల్', 'मोबाइल')}</th>
                <th style={{ padding: 8 }}>{pick('Role', 'పాత్ర', 'भूमिका')}</th>
                <th style={{ padding: 8 }}>{pick('District', 'జిల్లా', 'जिला')}</th>
                <th style={{ padding: 8 }}>{pick('Account', 'ఖాతా', 'खाता')}</th>
                <th style={{ padding: 8 }}>{pick('Action', 'చర్య', 'कार्रवाई')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8, fontWeight: 700 }}>{u.full_name}</td>
                  <td style={{ padding: 8 }}>{u.mobile_number}</td>
                  <td style={{ padding: 8 }}><span className="badge badge-blue">{u.role}</span></td>
                  <td style={{ padding: 8 }}>{pickName(u.district_name_en, u.district_name_te) || '-'}</td>
                  <td style={{ padding: 8 }}>{u.account_status}</td>
                  <td style={{ padding: 8 }}>
                    {u.role !== 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => handleUserStatus(u.user_id, u.account_status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}
                        className="btn btn-outline"
                        style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}
                      >
                        {u.account_status === 'ACTIVE' ? pick('Suspend', 'సస్పెండ్ చేయి', 'निलंबित करें') : pick('Activate', 'సక్రియం చేయి', 'सक्रिय करें')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* REQUIREMENTS */}
      {tab === 'REQUIREMENTS' && (
        <div className="card">
          <h2 style={{ margin: '0 0 14px' }}>{pick('Buyer Requirement Management', 'కొనుగోలుదారు అవసరాల నిర్వహణ', 'खरीदार आवश्यकता प्रबंधन')}</h2>
          {requirements.map((r) => (
            <div key={r.requirement_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{r.business_name}</strong> {pick('needs', 'అవసరం', 'को चाहिए')} {r.required_quantity} {pickName(r.unit_name_en, r.unit_name_te)} {pick('of', 'యొక్క', '')} <strong>{pickName(r.product_name_en, r.product_name_te)}</strong> {pick('in', 'లో', 'जिला')} {pickName(r.district_name_en, r.district_name_te)} ({pick('Max', 'గరిష్టం', 'अधिकतम')} ₹{r.max_price}) — <span className="badge badge-green">{r.requirement_status}</span>
            </div>
          ))}
        </div>
      )}

      {/* ENQUIRIES */}
      {tab === 'ENQUIRIES' && (
        <div className="card">
          <h2 style={{ margin: '0 0 14px' }}>{pick('Enquiry Monitoring', 'విచారణల పర్యవేక్షణ', 'पूछताछ निगरानी')}</h2>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{e.business_name}</strong> → {pick('Farmer', 'రైతు', 'किसान')} <strong>{e.farmer_name}</strong> ({pickName(e.product_name_en, e.product_name_te)}, {e.requested_quantity} {pickName(e.unit_name_en, e.unit_name_te)}) — <span className="badge badge-blue">{e.enquiry_status}</span>
            </div>
          ))}
        </div>
      )}

      {/* COMPLAINTS */}
      {tab === 'COMPLAINTS' && (
        <div className="card">
          <h2 style={{ margin: '0 0 14px' }}><AlertTriangle size={20} /> {pick('Complaint Management', 'ఫిర్యాదుల నిర్వహణ', 'शिकायत प्रबंधन')}</h2>
          {complaints.length === 0 ? (
            <p>{pick('No complaints reported.', 'ఎలాంటి ఫిర్యాదులు నమోదు కాలేదు.', 'कोई शिकायत दर्ज नहीं की गई है।')}</p>
          ) : (
            complaints.map((c) => (
              <div key={c.complaint_id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{c.category}</strong> {pick('reported by', 'నివేదించినవారు', 'द्वारा दर्ज')} {c.reporter_name}
                  <div style={{ color: 'var(--text-secondary)' }}>{c.description}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="badge badge-amber">{c.complaint_status}</span>
                  <button type="button" onClick={() => handleComplaint(c.complaint_id, 'RESOLVED')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px' }}>{pick('Resolve', 'పరిష్కరించు', 'समाधान करें')}</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* COORDINATORS */}
      {tab === 'COORDINATORS' && (
        <div className="grid-2">
          <div className="card">
            <h2 style={{ margin: '0 0 12px' }}>{pick('Field Coordinators', 'ఫీల్డ్ కోఆర్డినేటర్లు', 'फील्ड समन्वयक')}</h2>
            {coordinators.map((c) => (
              <div key={c.user_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <strong>{c.full_name}</strong> • {c.mobile_number} • {pickName(c.district_name_en, c.district_name_te)} ({c.assignedVerifications} {pick('assigned', 'కేటాయించబడింది', 'सौंपे गए')})
              </div>
            ))}
          </div>
          <form onSubmit={handleAddCoordinator} className="card">
            <h3 style={{ margin: '0 0 12px' }}>{pick('Add Field Coordinator', 'ఫీల్డ్ కోఆర్డినేటర్‌ను జోడించండి', 'फील्ड समन्वयक जोड़ें')}</h3>
            <div className="input-group">
              <label className="input-label">{pick('Full Name', 'పూర్తి పేరు', 'पूरा नाम')}</label>
              <input type="text" required className="input-control" value={newCoord.fullName} onChange={(e) => setNewCoord({ ...newCoord, fullName: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Mobile Number', 'మొబైల్ నంబర్', 'मोबाइल नंबर')}</label>
              <input type="tel" required className="input-control" value={newCoord.mobileNumber} onChange={(e) => setNewCoord({ ...newCoord, mobileNumber: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Assigned District', 'కేటాయించిన జిల్లా', 'आवंटित जिला')}</label>
              <select className="input-control" value={newCoord.districtId} onChange={(e) => setNewCoord({ ...newCoord, districtId: e.target.value })}>
                {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">{pick('Add Coordinator', 'కోఆర్డినేటర్‌ను జోడించండి', 'समन्वयक जोड़ें')}</button>
          </form>
        </div>
      )}

      {/* MASTERS */}
      {tab === 'MASTERS' && (
        <div className="grid-2">
          <form onSubmit={handleAddProduct} className="card">
            <h3 style={{ margin: '0 0 12px' }}>{pick('Add Crop to Product Master', 'ఉత్పత్తి మాస్టర్‌కు పంట జోడించండి', 'उत्पाद मास्टर में फसल जोड़ें')} ({products.length} {pick('total', 'మొత్తం', 'कुल')})</h3>
            <div className="input-group">
              <label className="input-label">{pick('Category', 'వర్గం', 'श्रेणी')}</label>
              <select className="input-control" value={newProd.categoryId} onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.category_id} value={c.category_id}>{pickName(c.category_name_en, c.category_name_te)}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Product Code', 'ఉత్పత్తి కోడ్', 'उत्पाद कोड')}</label>
              <input type="text" required className="input-control" placeholder="CHILLI_NEW" value={newProd.productCode} onChange={(e) => setNewProd({ ...newProd, productCode: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Name (English)', 'పేరు (ఆంగ్లం)', 'नाम (अंग्रेजी)')}</label>
              <input type="text" required className="input-control" value={newProd.nameEn} onChange={(e) => setNewProd({ ...newProd, nameEn: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Name (Telugu)', 'పేరు (తెలుగు)', 'नाम (तेलुगु)')}</label>
              <input type="text" required className="input-control" value={newProd.nameTe} onChange={(e) => setNewProd({ ...newProd, nameTe: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">{pick('Add Product', 'పంట జోడించండి', 'उत्पाद जोड़ें')}</button>
          </form>

          <form onSubmit={handleAddLocation} className="card">
            <h3 style={{ margin: '0 0 12px' }}><MapPin size={18} /> {pick('Add District / Mandal / Village', 'జిల్లా / మండలం / గ్రామం జోడించండి', 'जिला / मंडल / गाँव जोड़ें')}</h3>
            <div className="input-group">
              <label className="input-label">{pick('Type', 'రకం', 'प्रकार')}</label>
              <select className="input-control" value={newLoc.type} onChange={(e) => setNewLoc({ ...newLoc, type: e.target.value, parentId: '' })}>
                <option value="VILLAGE">{pick('Village (under Mandal)', 'గ్రామం (మండలం క్రింద)', 'गाँव (मंडल के अंतर्गत)')}</option>
                <option value="MANDAL">{pick('Mandal (under District)', 'మండలం (జిల్లా క్రింద)', 'मंडल (जिले के अंतर्गत)')}</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">{newLoc.type === 'VILLAGE' ? pick('Parent Mandal', 'మాతృ మండలం', 'मुख्य मंडल') : pick('Parent District', 'మాతృ జిల్లా', 'मुख्य जिला')}</label>
              <select className="input-control" value={newLoc.parentId} onChange={(e) => setNewLoc({ ...newLoc, parentId: e.target.value })}>
                {(newLoc.type === 'VILLAGE' ? mandals : districts).map((item) => (
                  <option key={item.mandal_id || item.district_id} value={item.mandal_id || item.district_id}>
                    {item.mandal_name_en ? pickName(item.mandal_name_en, item.mandal_name_te) : pickName(item.district_name_en, item.district_name_te)}
                  </option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Code', 'కోడ్', 'कोड')}</label>
              <input type="text" required className="input-control" placeholder="V_NEW_VILLAGE" value={newLoc.code} onChange={(e) => setNewLoc({ ...newLoc, code: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Name (English)', 'పేరు (ఆంగ్లం)', 'नाम (अंग्रेजी)')}</label>
              <input type="text" required className="input-control" value={newLoc.nameEn} onChange={(e) => setNewLoc({ ...newLoc, nameEn: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">{pick('Name (Telugu)', 'పేరు (తెలుగు)', 'नाम (तेलुगु)')}</label>
              <input type="text" required className="input-control" value={newLoc.nameTe} onChange={(e) => setNewLoc({ ...newLoc, nameTe: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">{pick('Add Location', 'ప్రాంతం జోడించండి', 'स्थान जोड़ें')}</button>
          </form>
        </div>
      )}

      {/* ROLES */}
      {tab === 'ROLES' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h2 style={{ margin: '0 0 14px' }}><Lock size={20} /> {pick('Roles & Permissions Matrix', 'పాత్రలు & అనుమతుల పట్టిక', 'भूमिकाएं और अनुमतियाँ तालिका')}</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>{pick('Role', 'పాత్ర', 'भूमिका')}</th>
                <th style={{ padding: 8 }}>{pick('Resource', 'వనరు', 'संसाधन')}</th>
                <th style={{ padding: 8 }}>{pick('View', 'చూడండి', 'देखें')}</th>
                <th style={{ padding: 8 }}>{pick('Create', 'సృష్టించు', 'बनाएं')}</th>
                <th style={{ padding: 8 }}>{pick('Edit', 'సవరించు', 'संपादित करें')}</th>
                <th style={{ padding: 8 }}>{pick('Delete', 'తొలగించు', 'हटाएं')}</th>
                <th style={{ padding: 8 }}>{pick('Approve', 'ఆమోదించు', 'स्वीकृत करें')}</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.permission_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8, fontWeight: 700 }}>{r.role}</td>
                  <td style={{ padding: 8 }}>{r.resource_key}</td>
                  {['can_view', 'can_create', 'can_edit', 'can_delete', 'can_approve'].map((col) => (
                    <td key={col} style={{ padding: 8 }}>
                      <input type="checkbox" checked={Boolean(r[col])} onChange={() => toggleRolePerm(r, col)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AUDIT LOGS */}
      {tab === 'AUDIT' && (
        <div className="card">
          <h2 style={{ margin: '0 0 14px' }}><ClipboardList size={20} /> {pick('Audit Logs', 'ఆడిట్ లాగ్‌లు', 'ऑडिट लॉग')}</h2>
          {auditLogs.map((log) => (
            <div key={log.log_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.92rem' }}>
              <strong>{log.action_type}</strong> {pick('on', 'పై', 'पर')} <code>{log.target_table}</code> {pick('by', 'ద్వారా', 'द्वारा')} {log.actor_name} ({log.actor_role}) — {log.created_at}
            </div>
          ))}
        </div>
      )}

      {tab === 'AI_FARMING' && <AiFarmingAdminSection />}
      {tab === 'INPUT_SELLERS' && <SellerAdminSection />}
    </div>
  );
}
