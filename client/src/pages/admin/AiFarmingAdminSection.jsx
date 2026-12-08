import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../utils/api';
import { useMasterData } from '../../context/MasterDataContext';

export default function AiFarmingAdminSection() {
  const { districts, products } = useMasterData();
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [kbForm, setKbForm] = useState({ topicType: 'CROP_ADVISORY', productId: '', referenceCode: '', titleEn: '', titleTe: '', titleHi: '', guidanceEn: '', sourceAuthority: 'ANGRAU' });
  const [expertForm, setExpertForm] = useState({ fullName: '', qualification: '', specializationEn: '', districtId: '', mobileNumber: '' });
  const [diseaseForm, setDiseaseForm] = useState({ diseaseCode: '', productId: '', nameEn: '', nameTe: '', nameHi: '', symptomsEn: '', preventiveMeasuresEn: '' });

  const load = () => {
    apiRequest('/ai-farming/admin/analytics')
      .then(setData)
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const addKb = async (e) => {
    e.preventDefault();
    await apiRequest('/ai-farming/admin/knowledge-base', { method: 'POST', body: kbForm });
    setKbForm({ topicType: 'CROP_ADVISORY', productId: '', referenceCode: '', titleEn: '', titleTe: '', titleHi: '', guidanceEn: '', sourceAuthority: 'ANGRAU' });
    setMsg('Knowledge base article added');
    load();
  };

  const addExpert = async (e) => {
    e.preventDefault();
    await apiRequest('/ai-farming/admin/experts', { method: 'POST', body: expertForm });
    setExpertForm({ fullName: '', qualification: '', specializationEn: '', districtId: '', mobileNumber: '' });
    setMsg('Agricultural expert added');
    load();
  };

  const addDisease = async (e) => {
    e.preventDefault();
    await apiRequest('/ai-farming/admin/diseases', { method: 'POST', body: diseaseForm });
    setDiseaseForm({ diseaseCode: '', productId: '', nameEn: '', nameTe: '', nameHi: '', symptomsEn: '', preventiveMeasuresEn: '' });
    setMsg('Crop disease master added');
    load();
  };

  const reviewPrediction = async (id, reviewStatus) => {
    await apiRequest(`/ai-farming/admin/predictions/${id}/review`, {
      method: 'PATCH',
      body: { reviewStatus, reviewNotes: `Reviewed as ${reviewStatus}` },
    });
    setMsg(`Prediction #${id} marked ${reviewStatus}`);
    load();
  };

  if (err) return <div className="alert alert-error">{err}</div>;
  if (!data) return <div className="card">Loading AI Farming Admin analytics...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {msg && <div className="alert alert-success">{msg}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h2 style={{ margin: 0 }}>AI Farming Assistant Operations & Analytics</h2>
        <Link to="/expert-consultations" className="btn btn-primary">
          Open Expert Consultation Queue →
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid-4">
        {[
          { label: 'Disease Reports', val: data.kpis.totalDiseaseReports },
          { label: 'Pest Reports', val: data.kpis.totalPestReports },
          { label: 'Nutrient Reports', val: data.kpis.totalNutrientReports },
          { label: 'Fertilizer Advisories', val: data.kpis.totalFertilizerAdvisories },
          { label: 'Total Consultations', val: data.kpis.totalConsultations },
          { label: 'Pending Consultations', val: data.kpis.pendingConsultations },
          { label: 'Resolved Consultations', val: data.kpis.resolvedConsultations },
        ].map((k) => (
          <div key={k.label} className="card">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{k.label}</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--green-primary)' }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Distributions */}
      <div className="grid-3">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Crop-wise Disease Distribution</h3>
          {data.cropDiseaseDistribution?.map((r, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span>{r.cropName}</span><strong>{r.reportCount}</strong>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>District-wise Disease Distribution</h3>
          {data.districtDiseaseDistribution?.map((r, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span>{r.districtName}</span><strong>{r.reportCount}</strong>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Village-wise Disease Distribution</h3>
          {data.villageDiseaseDistribution?.map((r, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span>{r.villageName}</span><strong>{r.reportCount}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* Common Problems & AI Predictions Review */}
      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Commonly Reported Crop Problems</h3>
          {data.commonProblems?.map((p, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span>{p.problemName}</span><strong>{p.occurrences}</strong>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Recent AI Predictions ({data.predictions?.length || 0})</h3>
          {data.predictions?.length === 0 ? (
            <div style={{ color: 'var(--text-muted)' }}>No ML predictions logged yet.</div>
          ) : (
            data.predictions?.slice(0, 6).map((pr) => (
              <div key={pr.prediction_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div><strong>{pr.predicted_label}</strong> ({Math.round(pr.confidence_score * 100)}%) — {pr.farmer_name}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <span className="badge badge-amber">{pr.review_status}</span>
                  <button type="button" onClick={() => reviewPrediction(pr.prediction_id, 'VERIFIED')} className="btn btn-secondary" style={{ minHeight: 30, padding: '2px 8px', fontSize: '0.8rem' }}>Verify</button>
                  <button type="button" onClick={() => reviewPrediction(pr.prediction_id, 'CORRECTED')} className="btn btn-outline" style={{ minHeight: 30, padding: '2px 8px', fontSize: '0.8rem' }}>Flag</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Manage Knowledge Base, Diseases & Experts */}
      <div className="grid-3">
        <form onSubmit={addDisease} className="card">
          <h3 style={{ marginTop: 0 }}>Add Crop Disease Master ({data.masters.diseases.length})</h3>
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Code e.g. CHILLI_WILT" value={diseaseForm.diseaseCode} onChange={(e) => setDiseaseForm({ ...diseaseForm, diseaseCode: e.target.value })} required />
          <select className="input-control" style={{ marginBottom: 8 }} value={diseaseForm.productId} onChange={(e) => setDiseaseForm({ ...diseaseForm, productId: e.target.value })}>
            <option value="">General Crop</option>
            {products.map((p) => <option key={p.product_id} value={p.product_id}>{p.product_name_en}</option>)}
          </select>
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Disease Name (EN)" value={diseaseForm.nameEn} onChange={(e) => setDiseaseForm({ ...diseaseForm, nameEn: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Disease Name (TE)" value={diseaseForm.nameTe} onChange={(e) => setDiseaseForm({ ...diseaseForm, nameTe: e.target.value })} />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Disease Name (HI)" value={diseaseForm.nameHi} onChange={(e) => setDiseaseForm({ ...diseaseForm, nameHi: e.target.value })} />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Symptoms (EN)" value={diseaseForm.symptomsEn} onChange={(e) => setDiseaseForm({ ...diseaseForm, symptomsEn: e.target.value })} />
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Disease</button>
        </form>

        <form onSubmit={addKb} className="card">
          <h3 style={{ marginTop: 0 }}>Add Knowledge Base ({data.masters.kbItems.length})</h3>
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Ref Code e.g. ANGRAU_TOMATO_01" value={kbForm.referenceCode} onChange={(e) => setKbForm({ ...kbForm, referenceCode: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Title (EN)" value={kbForm.titleEn} onChange={(e) => setKbForm({ ...kbForm, titleEn: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Title (TE)" value={kbForm.titleTe} onChange={(e) => setKbForm({ ...kbForm, titleTe: e.target.value })} />
          <textarea className="input-control" rows={2} style={{ marginBottom: 8 }} placeholder="Verified Guidance (EN)" value={kbForm.guidanceEn} onChange={(e) => setKbForm({ ...kbForm, guidanceEn: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Source Authority" value={kbForm.sourceAuthority} onChange={(e) => setKbForm({ ...kbForm, sourceAuthority: e.target.value })} required />
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save KB Article</button>
        </form>

        <form onSubmit={addExpert} className="card">
          <h3 style={{ marginTop: 0 }}>Add Agri Expert ({data.masters.experts.length})</h3>
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Full Name" value={expertForm.fullName} onChange={(e) => setExpertForm({ ...expertForm, fullName: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Qualification (e.g. PhD Agronomy)" value={expertForm.qualification} onChange={(e) => setExpertForm({ ...expertForm, qualification: e.target.value })} required />
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Specialization" value={expertForm.specializationEn} onChange={(e) => setExpertForm({ ...expertForm, specializationEn: e.target.value })} required />
          <select className="input-control" style={{ marginBottom: 8 }} value={expertForm.districtId} onChange={(e) => setExpertForm({ ...expertForm, districtId: e.target.value })}>
            <option value="">All Districts</option>
            {districts.map((d) => <option key={d.district_id} value={d.district_id}>{d.district_name_en}</option>)}
          </select>
          <input className="input-control" style={{ marginBottom: 8 }} placeholder="Mobile (10-digit)" value={expertForm.mobileNumber} onChange={(e) => setExpertForm({ ...expertForm, mobileNumber: e.target.value })} required />
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Expert</button>
        </form>
      </div>
    </div>
  );
}
