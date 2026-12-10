import React, { useEffect, useState } from 'react';
import { BarChart3, Users, ShieldCheck, Package, AlertTriangle, FileDown, Lock, ClipboardList, MapPin } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import AiFarmingAdminSection from './AiFarmingAdminSection';
import SellerAdminSection from './SellerAdminSection';
import EquipmentRentalAdminSection from './EquipmentRentalAdminSection';

const ADMIN_TABS = [
  { id: 'ANALYTICS', label: 'Analytics' },
  { id: 'EQUIPMENT_RENTAL', label: 'Equipment Rental Management' },
  { id: 'AI_FARMING', label: 'AI Farming Admin' },
  { id: 'INPUT_SELLERS', label: 'Agri Input Sellers Admin' },
  { id: 'VERIFICATIONS', label: 'Verifications' },
  { id: 'LISTINGS', label: 'Listings Approval' },
  { id: 'USERS', label: 'Users' },
  { id: 'REQUIREMENTS', label: 'Buyer Requirements' },
  { id: 'ENQUIRIES', label: 'Enquiries' },
  { id: 'COMPLAINTS', label: 'Complaints' },
  { id: 'COORDINATORS', label: 'Field Coordinators' },
  { id: 'MASTERS', label: 'Masters (Crops & Locations)' },
  { id: 'ROLES', label: 'Roles & Permissions' },
  { id: 'AUDIT', label: 'Audit Logs' },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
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
    setMsg(`Verification #${id} updated to ${status}`);
    loadTab('VERIFICATIONS');
  };

  const handleListingApproval = async (id, status) => {
    await apiRequest(`/admin/listings/${id}/approval`, {
      method: 'PATCH',
      body: { listingStatus: status, approvalRemarks: `Admin set ${status}` },
    });
    setMsg(`Listing #${id} set to ${status}`);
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
    setMsg('Product added to master catalog!');
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/masters/locations', {
      method: 'POST',
      body: { ...newLoc, parentId: Number(newLoc.parentId || mandals[0]?.mandal_id) },
    });
    setNewLoc({ type: 'VILLAGE', parentId: '', code: '', nameEn: '', nameTe: '' });
    await reloadMaster();
    setMsg('Location added to master!');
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
            AgriConnect Operations & Admin Dashboard
          </h1>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Signed in as: <strong>{user?.full_name}</strong> ({user?.role})
          </div>
        </div>
        <button type="button" onClick={handleExportReport} className="btn btn-secondary">
          <FileDown size={18} /> Export CSV Report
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
            {tItem.label}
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
              { label: 'Total Farmers', val: analytics.kpis.totalFarmers, color: '#1b7f3b' },
              { label: 'Total Buyers', val: analytics.kpis.totalBuyers, color: '#0284c7' },
              { label: 'Verified Farmers', val: analytics.kpis.verifiedFarmers, color: '#16a34a' },
              { label: 'Active Listings', val: analytics.kpis.activeListings, color: '#1b7f3b' },
              { label: 'Upcoming Harvests', val: analytics.kpis.upcomingHarvestListings, color: '#d97706' },
              { label: 'Ready-for-Sale', val: analytics.kpis.readyForSaleProducts, color: '#0284c7' },
              { label: 'Buyer Requirements', val: analytics.kpis.buyerRequirements, color: '#6b4f2a' },
              { label: 'Total Enquiries', val: analytics.kpis.totalEnquiries, color: '#16a34a' },
            ].map((kpi) => (
              <div key={kpi.label} className="card">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{kpi.label}</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: kpi.color, marginTop: 4 }}>{kpi.val}</div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 style={{ margin: '0 0 12px' }}>District-wise Registrations & Supply</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                    <th style={{ padding: 8 }}>District</th>
                    <th style={{ padding: 8 }}>Farmers</th>
                    <th style={{ padding: 8 }}>Buyers</th>
                    <th style={{ padding: 8 }}>Active Listings</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.districtRegistrations.map((d) => (
                    <tr key={d.district_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 8, fontWeight: 700 }}>{d.district_name_en} ({d.district_name_te})</td>
                      <td style={{ padding: 8 }}>{d.farmersCount}</td>
                      <td style={{ padding: 8 }}>{d.buyersCount}</td>
                      <td style={{ padding: 8 }}>{d.listingsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 12px' }}>User Engagement Summary</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="card" style={{ background: 'var(--bg-mint)', padding: 12 }}>
                  <strong>Listing Views:</strong> {analytics.userEngagement.totalViews}
                </div>
                <div className="card" style={{ background: 'var(--bg-mint)', padding: 12 }}>
                  <strong>Total Buyer Enquiries:</strong> {analytics.userEngagement.totalEnquiries}
                </div>
                <div className="card" style={{ background: 'var(--bg-mint)', padding: 12 }}>
                  <strong>Direct Call / WhatsApp Logs:</strong> {analytics.userEngagement.totalDirectContacts}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 12px' }}>Product-wise Availability & Price Comparison</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                  <th style={{ padding: 8 }}>Product</th>
                  <th style={{ padding: 8 }}>Listings</th>
                  <th style={{ padding: 8 }}>Total Available (KG)</th>
                  <th style={{ padding: 8 }}>Min Price</th>
                  <th style={{ padding: 8 }}>Avg Price</th>
                  <th style={{ padding: 8 }}>Max Price</th>
                </tr>
              </thead>
              <tbody>
                {analytics.productAvailability.map((p) => (
                  <tr key={p.product_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{p.product_name_en}</td>
                    <td style={{ padding: 8 }}>{p.listingsCount}</td>
                    <td style={{ padding: 8 }}>{Number(p.totalAvailableKg).toLocaleString('en-IN')} kg</td>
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
          <h2 style={{ margin: '0 0 14px' }}><ShieldCheck size={20} /> Farmer & Buyer Verifications</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>User</th>
                <th style={{ padding: 8 }}>Type</th>
                <th style={{ padding: 8 }}>District</th>
                <th style={{ padding: 8 }}>Document</th>
                <th style={{ padding: 8 }}>Status</th>
                <th style={{ padding: 8 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {verifications.map((v) => (
                <tr key={v.verification_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8 }}><strong>{v.full_name}</strong><br />{v.mobile_number}</td>
                  <td style={{ padding: 8 }}>{v.verification_type}</td>
                  <td style={{ padding: 8 }}>{v.district_name_en || '-'}</td>
                  <td style={{ padding: 8 }}>{v.document_type || '-'} {v.document_number_masked || ''}</td>
                  <td style={{ padding: 8 }}><span className="badge badge-blue">{v.verification_status}</span></td>
                  <td style={{ padding: 8, display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => handleVerification(v.verification_id, 'VERIFIED')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>Approve</button>
                    <button type="button" onClick={() => handleVerification(v.verification_id, 'REJECTED')} className="btn btn-danger" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>Reject</button>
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
          <h2 style={{ margin: '0 0 14px' }}><Package size={20} /> Product Listing Approval & Moderation</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>Crop</th>
                <th style={{ padding: 8 }}>Farmer</th>
                <th style={{ padding: 8 }}>District</th>
                <th style={{ padding: 8 }}>Qty & Price</th>
                <th style={{ padding: 8 }}>Status</th>
                <th style={{ padding: 8 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.listing_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8 }}><strong>{l.product_name_en}</strong> ({l.variety_name_en || '-'})</td>
                  <td style={{ padding: 8 }}>{l.farmer_name}</td>
                  <td style={{ padding: 8 }}>{l.district_name_en}</td>
                  <td style={{ padding: 8 }}>{l.available_quantity} {l.unit_name_en} • ₹{l.expected_price}</td>
                  <td style={{ padding: 8 }}><span className="badge badge-green">{l.listing_status}</span></td>
                  <td style={{ padding: 8, display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => handleListingApproval(l.listing_id, 'ACTIVE')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>Approve</button>
                    <button type="button" onClick={() => handleListingApproval(l.listing_id, 'INACTIVE')} className="btn btn-danger" style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}>Deactivate</button>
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
          <h2 style={{ margin: '0 0 14px' }}><Users size={20} /> User Management</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>Name</th>
                <th style={{ padding: 8 }}>Mobile</th>
                <th style={{ padding: 8 }}>Role</th>
                <th style={{ padding: 8 }}>District</th>
                <th style={{ padding: 8 }}>Account</th>
                <th style={{ padding: 8 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 8, fontWeight: 700 }}>{u.full_name}</td>
                  <td style={{ padding: 8 }}>{u.mobile_number}</td>
                  <td style={{ padding: 8 }}><span className="badge badge-blue">{u.role}</span></td>
                  <td style={{ padding: 8 }}>{u.district_name_en || '-'}</td>
                  <td style={{ padding: 8 }}>{u.account_status}</td>
                  <td style={{ padding: 8 }}>
                    {u.role !== 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => handleUserStatus(u.user_id, u.account_status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}
                        className="btn btn-outline"
                        style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}
                      >
                        {u.account_status === 'ACTIVE' ? 'Suspend' : 'Activate'}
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
          <h2 style={{ margin: '0 0 14px' }}>Buyer Requirement Management</h2>
          {requirements.map((r) => (
            <div key={r.requirement_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{r.business_name}</strong> needs {r.required_quantity} {r.unit_name_en} of <strong>{r.product_name_en}</strong> in {r.district_name_en} (Max ₹{r.max_price}) — <span className="badge badge-green">{r.requirement_status}</span>
            </div>
          ))}
        </div>
      )}

      {/* ENQUIRIES */}
      {tab === 'ENQUIRIES' && (
        <div className="card">
          <h2 style={{ margin: '0 0 14px' }}>Enquiry Monitoring</h2>
          {enquiries.map((e) => (
            <div key={e.enquiry_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{e.business_name}</strong> → Farmer <strong>{e.farmer_name}</strong> ({e.product_name_en}, {e.requested_quantity} {e.unit_name_en}) — <span className="badge badge-blue">{e.enquiry_status}</span>
            </div>
          ))}
        </div>
      )}

      {/* COMPLAINTS */}
      {tab === 'COMPLAINTS' && (
        <div className="card">
          <h2 style={{ margin: '0 0 14px' }}><AlertTriangle size={20} /> Complaint Management</h2>
          {complaints.length === 0 ? (
            <p>No complaints reported.</p>
          ) : (
            complaints.map((c) => (
              <div key={c.complaint_id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{c.category}</strong> reported by {c.reporter_name}
                  <div style={{ color: 'var(--text-secondary)' }}>{c.description}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="badge badge-amber">{c.complaint_status}</span>
                  <button type="button" onClick={() => handleComplaint(c.complaint_id, 'RESOLVED')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px' }}>Resolve</button>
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
            <h2 style={{ margin: '0 0 12px' }}>Field Coordinators</h2>
            {coordinators.map((c) => (
              <div key={c.user_id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <strong>{c.full_name}</strong> • {c.mobile_number} • {c.district_name_en} ({c.assignedVerifications} assigned)
              </div>
            ))}
          </div>
          <form onSubmit={handleAddCoordinator} className="card">
            <h3 style={{ margin: '0 0 12px' }}>Add Field Coordinator</h3>
            <div className="input-group">
              <label className="input-label">Full Name</label>
              <input type="text" required className="input-control" value={newCoord.fullName} onChange={(e) => setNewCoord({ ...newCoord, fullName: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Mobile Number</label>
              <input type="tel" required className="input-control" value={newCoord.mobileNumber} onChange={(e) => setNewCoord({ ...newCoord, mobileNumber: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Assigned District</label>
              <select className="input-control" value={newCoord.districtId} onChange={(e) => setNewCoord({ ...newCoord, districtId: e.target.value })}>
                {districts.map((d) => <option key={d.district_id} value={d.district_id}>{d.district_name_en}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Add Coordinator</button>
          </form>
        </div>
      )}

      {/* MASTERS */}
      {tab === 'MASTERS' && (
        <div className="grid-2">
          <form onSubmit={handleAddProduct} className="card">
            <h3 style={{ margin: '0 0 12px' }}>Add Crop to Product Master ({products.length} total)</h3>
            <div className="input-group">
              <label className="input-label">Category</label>
              <select className="input-control" value={newProd.categoryId} onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.category_name_en}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Product Code</label>
              <input type="text" required className="input-control" placeholder="CHILLI_NEW" value={newProd.productCode} onChange={(e) => setNewProd({ ...newProd, productCode: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Name (English)</label>
              <input type="text" required className="input-control" value={newProd.nameEn} onChange={(e) => setNewProd({ ...newProd, nameEn: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Name (Telugu)</label>
              <input type="text" required className="input-control" value={newProd.nameTe} onChange={(e) => setNewProd({ ...newProd, nameTe: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Add Product</button>
          </form>

          <form onSubmit={handleAddLocation} className="card">
            <h3 style={{ margin: '0 0 12px' }}><MapPin size={18} /> Add District / Mandal / Village</h3>
            <div className="input-group">
              <label className="input-label">Type</label>
              <select className="input-control" value={newLoc.type} onChange={(e) => setNewLoc({ ...newLoc, type: e.target.value, parentId: '' })}>
                <option value="VILLAGE">Village (under Mandal)</option>
                <option value="MANDAL">Mandal (under District)</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">{newLoc.type === 'VILLAGE' ? 'Parent Mandal' : 'Parent District'}</label>
              <select className="input-control" value={newLoc.parentId} onChange={(e) => setNewLoc({ ...newLoc, parentId: e.target.value })}>
                {(newLoc.type === 'VILLAGE' ? mandals : districts).map((item) => (
                  <option key={item.mandal_id || item.district_id} value={item.mandal_id || item.district_id}>
                    {item.mandal_name_en || item.district_name_en}
                  </option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Code</label>
              <input type="text" required className="input-control" placeholder="V_NEW_VILLAGE" value={newLoc.code} onChange={(e) => setNewLoc({ ...newLoc, code: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Name (English)</label>
              <input type="text" required className="input-control" value={newLoc.nameEn} onChange={(e) => setNewLoc({ ...newLoc, nameEn: e.target.value })} />
            </div>
            <div className="input-group">
              <label className="input-label">Name (Telugu)</label>
              <input type="text" required className="input-control" value={newLoc.nameTe} onChange={(e) => setNewLoc({ ...newLoc, nameTe: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Add Location</button>
          </form>
        </div>
      )}

      {/* ROLES */}
      {tab === 'ROLES' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h2 style={{ margin: '0 0 14px' }}><Lock size={20} /> Roles & Permissions Matrix</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-subtle)' }}>
                <th style={{ padding: 8 }}>Role</th>
                <th style={{ padding: 8 }}>Resource</th>
                <th style={{ padding: 8 }}>View</th>
                <th style={{ padding: 8 }}>Create</th>
                <th style={{ padding: 8 }}>Edit</th>
                <th style={{ padding: 8 }}>Delete</th>
                <th style={{ padding: 8 }}>Approve</th>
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
          <h2 style={{ margin: '0 0 14px' }}><ClipboardList size={20} /> Audit Logs</h2>
          {auditLogs.map((log) => (
            <div key={log.log_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.92rem' }}>
              <strong>{log.action_type}</strong> on <code>{log.target_table}</code> by {log.actor_name} ({log.actor_role}) — {log.created_at}
            </div>
          ))}
        </div>
      )}

      {tab === 'AI_FARMING' && <AiFarmingAdminSection />}
      {tab === 'INPUT_SELLERS' && <SellerAdminSection />}
    </div>
  );
}
