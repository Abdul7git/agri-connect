import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../utils/api';

export default function EquipmentRentalAdminSection() {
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
      setMsg('Equipment category created!');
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
      setMsg('Category updated!');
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
    setMsg(`Equipment #${eqId} updated`);
    load();
  };

  const moderateBooking = async (bookingId, body) => {
    await apiRequest(`/equipment-rental/admin/bookings/${bookingId}/moderate`, {
      method: 'PATCH',
      body,
    });
    setMsg(`Booking #${bookingId} moderated`);
    load();
  };

  if (err && !data) return <div className="alert alert-error">{err}</div>;
  if (!data) return <div className="card">Loading Equipment Rental Management...</div>;

  const { kpis, categories, equipment, bookings, reports } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      {/* Top KPI Summary */}
      <div className="grid-4" style={{ gap: 12 }}>
        {[
          { label: 'Equipment Categories', val: kpis.totalCategories },
          { label: 'Total Machinery Listings', val: kpis.totalEquipment },
          { label: 'Total Rental Bookings', val: kpis.totalBookings },
          { label: 'Disputed Bookings', val: kpis.disputedBookings },
          { label: 'Rental Volume (GMV)', val: `₹${Number(kpis.totalRentalGmv || 0).toLocaleString()}` },
          { label: 'Conversion Rate', val: `${reports.bookingConversion.conversionRatePct}%` },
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
          { id: 'CATEGORIES', label: `Category Management (${categories.length})` },
          { id: 'EQUIPMENT', label: `Equipment Management (${equipment.length})` },
          { id: 'BOOKINGS', label: `Booking Management (${bookings.length})` },
          { id: 'REPORTS', label: 'Rental Reports & Analytics' },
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
          <h2 style={{ marginTop: 0 }}>Equipment Category Management</h2>
          <form onSubmit={handleCreateCategory} className="grid-4" style={{ gap: 10, marginBottom: 18, alignItems: 'end' }}>
            <div>
              <label className="input-label">Code *</label>
              <input required className="input-control" value={catForm.categoryCode} onChange={(e) => setCatForm((p) => ({ ...p, categoryCode: e.target.value }))} placeholder="LASER_LEVELLER" />
            </div>
            <div>
              <label className="input-label">Name (English) *</label>
              <input required className="input-control" value={catForm.nameEn} onChange={(e) => setCatForm((p) => ({ ...p, nameEn: e.target.value }))} placeholder="Laser Land Leveller" />
            </div>
            <div>
              <label className="input-label">Name (Telugu)</label>
              <input className="input-control" value={catForm.nameTe} onChange={(e) => setCatForm((p) => ({ ...p, nameTe: e.target.value }))} placeholder="లేజర్ ల్యాండ్ లెవెలర్" />
            </div>
            <button type="submit" className="btn btn-primary">+ Create Category</button>
          </form>

          {editingCat && (
            <form onSubmit={handleSaveCategoryEdit} className="card" style={{ background: '#f0fdf4', marginBottom: 16 }}>
              <h4 style={{ marginTop: 0 }}>Edit Category: {editingCat.category_code}</h4>
              <div className="grid-3" style={{ gap: 10 }}>
                <input className="input-control" value={editingCat.name_en} onChange={(e) => setEditingCat((p) => ({ ...p, name_en: e.target.value }))} placeholder="English Name" />
                <input className="input-control" value={editingCat.name_te} onChange={(e) => setEditingCat((p) => ({ ...p, name_te: e.target.value }))} placeholder="Telugu Name" />
                <input className="input-control" value={editingCat.description_en || ''} onChange={(e) => setEditingCat((p) => ({ ...p, description_en: e.target.value }))} placeholder="Description" />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button type="submit" className="btn btn-primary">Save Changes</button>
                <button type="button" onClick={() => setEditingCat(null)} className="btn btn-outline">Cancel</button>
              </div>
            </form>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th>Code</th><th>English</th><th>Telugu</th><th>Listings</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.category_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px 6px' }}><strong>{c.category_code}</strong></td>
                    <td>{c.name_en}</td>
                    <td>{c.name_te}</td>
                    <td>{c.total_listings}</td>
                    <td><span className={`badge ${Number(c.is_active) === 1 ? 'badge-green' : 'badge-amber'}`}>{Number(c.is_active) === 1 ? 'ACTIVE' : 'INACTIVE'}</span></td>
                    <td style={{ display: 'flex', gap: 6, padding: '6px 0' }}>
                      <button type="button" onClick={() => setEditingCat({ ...c })} className="btn btn-outline" style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.8rem' }}>Edit</button>
                      <button type="button" onClick={() => toggleCategoryActive(c)} className="btn btn-outline" style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.8rem' }}>
                        {Number(c.is_active) === 1 ? 'Deactivate' : 'Activate'}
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
                      <span className="badge badge-blue">{eq.category_name_en}</span>
                      <span className={`badge ${eq.listing_status === 'ACTIVE' ? 'badge-green' : 'badge-amber'}`}>{eq.listing_status}</span>
                      <span className="badge badge-blue">Approval: {eq.admin_approval_status}</span>
                      <span className={`badge ${eq.owner_verified ? 'badge-green' : 'badge-amber'}`}>
                        {eq.owner_verified ? 'Owner Verified' : 'Owner Unverified'}
                      </span>
                    </div>
                    <h3 style={{ margin: '6px 0 4px' }}>
                      <Link to={`/equipment-rental/${eq.equipment_id}`}>{eq.equipment_name}</Link> ({eq.brand} {eq.model})
                    </h3>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      Owner: <strong>{eq.owner_name}</strong> ({eq.owner_mobile}) • {eq.mandal_name_en}, {eq.district_name_en} • Reg: {eq.registration_number || 'N/A'}
                    </div>
                    {docs.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        {docs.map((d) => (
                          <a key={d.media_id} href={d.file_url} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ minHeight: 30, padding: '2px 10px', fontSize: '0.78rem' }}>
                            View {d.media_type}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>No ownership/RC/insurance docs uploaded.</div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button type="button" onClick={() => moderateEquipment(eq.equipment_id, { adminApprovalStatus: 'APPROVED', ownerVerified: true })} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.82rem' }}>
                      Approve & Verify Owner
                    </button>
                    <button type="button" onClick={() => moderateEquipment(eq.equipment_id, { adminApprovalStatus: 'REJECTED' })} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.82rem', color: '#dc2626' }}>
                      Reject
                    </button>
                    <button type="button" onClick={() => moderateEquipment(eq.equipment_id, { adminApprovalStatus: 'SUSPENDED', approvalRemarks: 'Suspended by Admin review' })} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.82rem', color: '#b45309' }}>
                      Suspend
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
                  <strong>{b.booking_code}</strong> • <span className="badge badge-blue">{b.booking_status}</span> • <span className="badge badge-amber">Pay: {b.payment_status}</span>
                  <div style={{ fontWeight: 800, marginTop: 4 }}>{b.equipment_name} ({b.category_name_en})</div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Farmer: {b.renter_name} ({b.renter_mobile}) → Owner: {b.owner_name} ({b.owner_mobile})
                  </div>
                  <div style={{ fontSize: '0.86rem', marginTop: 4 }}>
                    Date: {b.rental_date} ({b.start_time}–{b.end_time}) • Rent: ₹{Number(b.total_rental_charges).toLocaleString()} + Deposit: ₹{Number(b.security_deposit_amount).toLocaleString()}
                  </div>
                  {b.dispute_reason && <div style={{ color: '#b91c1c', fontWeight: 700, fontSize: '0.84rem', marginTop: 4 }}>Dispute: {b.dispute_reason}</div>}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {['REQUESTED', 'ACCEPTED', 'CONFIRMED', 'DISPUTED'].includes(b.booking_status) && (
                    <button type="button" onClick={() => moderateBooking(b.booking_id, { bookingStatus: 'CANCELLED', adminNotes: 'Cancelled by Admin' })} className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.82rem', color: '#dc2626' }}>
                      Admin Cancel
                    </button>
                  )}
                  {b.booking_status === 'DISPUTED' && (
                    <>
                      <button type="button" onClick={() => moderateBooking(b.booking_id, { bookingStatus: 'COMPLETED', paymentStatus: 'REFUNDED', disputeResolutionNotes: 'Dispute resolved & deposit refunded by Admin' })} className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.82rem' }}>
                        Resolve Dispute (Complete + Refund Deposit)
                      </button>
                      <button type="button" onClick={() => moderateBooking(b.booking_id, { bookingStatus: 'CANCELLED', paymentStatus: 'REFUNDED', disputeResolutionNotes: 'Cancelled & refunded after dispute' })} className="btn btn-secondary" style={{ minHeight: 36, fontSize: '0.82rem' }}>
                        Cancel & Refund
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
              <h3 style={{ marginTop: 0 }}>Booking Conversion Report</h3>
              <div style={{ display: 'grid', gap: 8, fontSize: '0.94rem' }}>
                <div>Total Requests: <strong>{reports.bookingConversion.totalRequests}</strong></div>
                <div>Accepted: <strong>{reports.bookingConversion.acceptedCount}</strong></div>
                <div>Confirmed: <strong>{reports.bookingConversion.confirmedCount}</strong> ({reports.bookingConversion.conversionRatePct}%)</div>
                <div>Completed: <strong>{reports.bookingConversion.completedCount}</strong> ({reports.bookingConversion.completionRatePct}%)</div>
                <div>Cancelled / Rejected / Expired: <strong>{reports.bookingConversion.cancelledOrRejected}</strong></div>
                <div>Disputed: <strong>{reports.bookingConversion.disputedCount}</strong></div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Equipment Availability Report</h3>
              <div style={{ display: 'grid', gap: 8, fontSize: '0.94rem' }}>
                <div>Total Listed: <strong>{reports.availabilityReport.total}</strong></div>
                <div>Active & Available: <strong>{reports.availabilityReport.active}</strong></div>
                <div>Drafts: <strong>{reports.availabilityReport.draft}</strong> | Inactive: <strong>{reports.availabilityReport.inactive}</strong></div>
                <div>Suspended / Rejected: <strong>{reports.availabilityReport.suspendedOrRejected}</strong></div>
                <div>With Operator: <strong>{reports.availabilityReport.operatorProvided}</strong></div>
                <div>With Delivery: <strong>{reports.availabilityReport.deliveryProvided}</strong></div>
              </div>
            </div>
          </div>

          {/* District-wise & Category-wise */}
          <div className="grid-2" style={{ gap: 16 }}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>District-wise Equipment Listings</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>District</th><th>Total</th><th>Active</th><th>Bookings</th></tr></thead>
                <tbody>
                  {reports.districtReport.map((d) => (
                    <tr key={d.district_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 0' }}>{d.district_name_en}</td>
                      <td><strong>{d.totalListings}</strong></td>
                      <td>{d.activeListings}</td>
                      <td>{d.totalBookings}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Category-wise Rentals</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>Category</th><th>Machines</th><th>Bookings</th><th>Volume</th></tr></thead>
                <tbody>
                  {reports.categoryReport.filter((c) => Number(c.equipmentCount) > 0 || Number(c.bookingsCount) > 0).map((c) => (
                    <tr key={c.category_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 0' }}>{c.name_en}</td>
                      <td>{c.equipmentCount}</td>
                      <td><strong>{c.bookingsCount}</strong> ({c.completedCount} done)</td>
                      <td>₹{Number(c.rentalVolume || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Owner-wise Activity & Transactions */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Owner-wise Rental Activity</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>Owner</th><th>Mobile</th><th>Machines</th><th>Total Bookings</th><th>Earnings</th></tr></thead>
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
            <h3 style={{ marginTop: 0 }}>Rental Transaction Report</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}><th>Code</th><th>Date</th><th>Equipment</th><th>Farmer</th><th>Owner</th><th>Rent</th><th>Deposit</th><th>Status</th><th>Payment</th></tr></thead>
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
