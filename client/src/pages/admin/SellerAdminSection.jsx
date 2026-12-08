import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

export default function SellerAdminSection() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [catForm, setCatForm] = useState({ categoryCode: '', nameEn: '', nameTe: '', descriptionEn: '' });

  const load = () => {
    apiRequest('/agri-seller/admin/overview').then(setData).catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const updateSeller = async (id, approvalStatus) => {
    await apiRequest(`/agri-seller/admin/sellers/${id}/approval`, {
      method: 'PATCH',
      body: { approvalStatus, approvalRemarks: `Admin set seller status to ${approvalStatus}` },
    });
    setMsg(`Seller #${id} marked ${approvalStatus}`);
    load();
  };

  const verifyLicence = async (id, verificationStatus) => {
    await apiRequest(`/agri-seller/admin/licences/${id}/verify`, {
      method: 'PATCH',
      body: { verificationStatus, reviewerNotes: `Admin marked licence ${verificationStatus}` },
    });
    setMsg(`Licence #${id} marked ${verificationStatus}`);
    load();
  };

  const updateProduct = async (id, approvalStatus) => {
    await apiRequest(`/agri-seller/admin/products/${id}/approval`, {
      method: 'PATCH',
      body: { approvalStatus, approvalRemarks: `Admin marked product ${approvalStatus}` },
    });
    setMsg(`Store Product #${id} marked ${approvalStatus}`);
    load();
  };

  const createCategory = async (e) => {
    e.preventDefault();
    await apiRequest('/agri-seller/admin/categories', { method: 'POST', body: catForm });
    setCatForm({ categoryCode: '', nameEn: '', nameTe: '', descriptionEn: '' });
    setMsg('Store category created!');
    load();
  };

  if (err) return <div className="alert alert-error">{err}</div>;
  if (!data) return <div className="card">Loading Agricultural Input Seller management...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="grid-4">
        {[
          { label: 'Total Sellers', val: data.kpis.totalSellers },
          { label: 'Pending Seller Verifications', val: data.kpis.pendingSellers },
          { label: 'Approved Shops', val: data.kpis.approvedSellers },
          { label: 'Store Products', val: data.kpis.totalProducts },
          { label: 'Pending Products', val: data.kpis.pendingProducts },
          { label: 'Store Enquiries', val: data.kpis.totalEnquiries },
          { label: 'Store Orders', val: data.kpis.totalOrders },
        ].map((k) => (
          <div key={k.label} className="card">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{k.label}</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--green-primary)' }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Seller Registrations & Licence Review */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Agricultural Input Seller Registrations & Licences ({data.sellers.length})</h2>
        {data.sellers.map((s) => (
          <div key={s.seller_id} className="card" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <strong>#{s.seller_id} • {s.business_name}</strong> ({s.owner_name} • {s.mobile_number})
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {s.shop_address}, {s.village_name_en}, {s.mandal_name_en}, {s.district_name_en} • GST: {s.gst_number || 'N/A'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className={`badge ${s.approval_status === 'APPROVED' ? 'badge-green' : 'badge-amber'}`}>{s.approval_status}</span>
                <button type="button" onClick={() => updateSeller(s.seller_id, 'APPROVED')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px' }}>Approve</button>
                <button type="button" onClick={() => updateSeller(s.seller_id, 'REJECTED')} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px' }}>Reject</button>
                <button type="button" onClick={() => updateSeller(s.seller_id, 'SUSPENDED')} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px', color: 'var(--danger-red)' }}>Suspend</button>
              </div>
            </div>
            {s.licences?.map((l) => (
              <div key={l.licence_id} style={{ marginTop: 8, padding: 8, background: 'var(--bg-mint)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span><strong>{l.licence_type}</strong>: {l.licence_number} (Valid until {l.valid_until}) — <em>{l.verification_status}</em></span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {l.document_url && <a href={l.document_url} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ minHeight: 30, padding: '2px 8px', fontSize: '0.8rem' }}>Doc</a>}
                  <button type="button" onClick={() => verifyLicence(l.licence_id, 'VERIFIED')} className="btn btn-secondary" style={{ minHeight: 30, padding: '2px 8px', fontSize: '0.8rem' }}>Verify Licence</button>
                  <button type="button" onClick={() => verifyLicence(l.licence_id, 'REJECTED')} className="btn btn-outline" style={{ minHeight: 30, padding: '2px 8px', fontSize: '0.8rem' }}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Store Product Moderation */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Store Product Approvals ({data.products.length})</h2>
        {data.products.map((p) => (
          <div key={p.listing_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong>{p.product_name_en}</strong> ({p.brand}) — {p.category_code} • Seller: {p.business_name} • ₹{p.selling_price} • Stock: {p.available_stock}
                {p.active_ingredient && <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>AI: {p.active_ingredient} | Target: {p.target_crop}</div>}
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span className={`badge ${p.approval_status === 'APPROVED' ? 'badge-green' : 'badge-amber'}`}>{p.approval_status}</span>
                <button type="button" onClick={() => updateProduct(p.listing_id, 'APPROVED')} className="btn btn-primary" style={{ minHeight: 34, padding: '4px 10px' }}>Approve</button>
                <button type="button" onClick={() => updateProduct(p.listing_id, 'REJECTED')} className="btn btn-outline" style={{ minHeight: 34, padding: '4px 10px' }}>Reject</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Category & Enquiry Monitor */}
      <div className="grid-2">
        <form onSubmit={createCategory} className="card">
          <h3 style={{ marginTop: 0 }}>Manage Product Categories ({data.categories.length})</h3>
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Code e.g. BIO_INPUTS" value={catForm.categoryCode} onChange={(e) => setCatForm({ ...catForm, categoryCode: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Category Name (EN)" value={catForm.nameEn} onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Category Name (TE)" value={catForm.nameTe} onChange={(e) => setCatForm({ ...catForm, nameTe: e.target.value })} />
          <button type="submit" className="btn btn-primary">Add Store Category</button>
        </form>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Recent Store Enquiries ({data.enquiries.length})</h3>
          {data.enquiries.slice(0, 6).map((e) => (
            <div key={e.enquiry_id} style={{ padding: '6px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.9rem' }}>
              <strong>{e.farmer_name}</strong> → {e.product_name_en} ({e.business_name}) • Qty {e.required_quantity} • <em>{e.status}</em>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
