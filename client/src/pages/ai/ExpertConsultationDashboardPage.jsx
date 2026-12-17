import React, { useEffect, useState } from 'react';
import { Stethoscope, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../utils/api';

const STATUSES = [
  { value: 'Submitted', en: 'Submitted', te: 'సమర్పించబడింది', hi: 'प्रस्तुत किया गया' },
  { value: 'Under Review', en: 'Under Review', te: 'సమీక్షలో ఉంది', hi: 'समीक्षाधीन' },
  { value: 'Additional Information Required', en: 'Additional Information Required', te: 'అదనపు సమాచారం అవసరం', hi: 'अतिरिक्त जानकारी आवश्यक' },
  { value: 'Expert Responded', en: 'Expert Responded', te: 'నిపుణుల సమాధానం వచ్చింది', hi: 'विशेषज्ञ ने उत्तर दिया' },
  { value: 'Resolved', en: 'Resolved', te: 'పరిష్కరించబడింది', hi: 'समाधान हो गया' },
];

export default function ExpertConsultationDashboardPage() {
  const { pick, pickName } = useLanguage();
  const [consultations, setConsultations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [form, setForm] = useState({
    verifiedDiagnosis: '',
    diagnosisCorrected: false,
    treatmentRecommendation: '',
    preventiveAdvice: '',
    status: 'Expert Responded',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const d = await apiRequest(`/ai-farming/expert-consultation${qs}`);
      setConsultations(d.consultations || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const submitResponse = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await apiRequest('/ai-farming/expert-consultation/respond', {
        method: 'POST',
        body: { consultationId: activeId, ...form },
      });
      setMsg(
        pick(
          `Response saved for consultation #${activeId}`,
          `సంప్రదింపు #${activeId} కోసం సమాధానం సేవ్ చేయబడింది`,
          `परामर्श #${activeId} के लिए उत्तर सहेजा गया`
        )
      );
      setActiveId(null);
      setForm({ verifiedDiagnosis: '', diagnosisCorrected: false, treatmentRecommendation: '', preventiveAdvice: '', status: 'Expert Responded' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Stethoscope size={26} color="#1b7f3b" />
          {pick('Agricultural Expert Consultation Dashboard', 'వ్యవసాయ నిపుణుల సంప్రదింపు డాష్‌బోర్డ్', 'कृषि विशेषज्ञ परामर्श डैशबोर्ड')}
        </h1>
        <select className="input-control" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">{pick('All Statuses', 'అన్ని స్థితులు', 'सभी स्थितियाँ')}</option>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{pick(s.en, s.te, s.hi)}</option>)}
        </select>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {consultations.map((c) => (
          <div key={c.consultation_id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong style={{ fontSize: '1.1rem' }}>#{c.consultation_id} • {c.issue_title}</strong>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {pick('Farmer', 'రైతు', 'किसान')}: <strong>{c.farmer_name}</strong> ({c.farmer_mobile}) • {pickName(c.product_name_en, c.product_name_te) || pick('Crop', 'పంట', 'फसल')} • {pickName(c.village_name_en, c.village_name_te) || ''} {pickName(c.mandal_name_en, c.mandal_name_te) || ''} {pickName(c.district_name_en, c.district_name_te) || ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="badge badge-amber">{c.priority}</span>
                <span className="badge badge-green">{c.status}</span>
                <button type="button" onClick={() => setActiveId(activeId === c.consultation_id ? null : c.consultation_id)} className="btn btn-primary" style={{ minHeight: 40, padding: '6px 12px' }}>
                  <MessageSquarePlus size={16} /> {pick('Respond', 'సమాధానం ఇవ్వండి', 'उत्तर दें')}
                </button>
              </div>
            </div>

            <p style={{ marginTop: 10 }}>{c.issue_description}</p>

            {c.photos?.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                {c.photos.map((url, idx) => (
                  <img key={idx} src={url} alt="Crop issue" style={{ width: 140, height: 110, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-subtle)' }} />
                ))}
              </div>
            )}

            {c.responses?.map((r) => (
              <div key={r.response_id} style={{ padding: 10, background: 'var(--bg-mint)', borderRadius: 8, marginTop: 8 }}>
                <strong><CheckCircle2 size={14} style={{ verticalAlign: 'middle' }} /> {r.responder_name} ({r.status_after_response}):</strong>
                {r.verified_diagnosis && <div>{pick('Verified Diagnosis', 'ధృవీకరించిన నిర్ధారణ', 'सत्यापित निदान')}: {r.verified_diagnosis}</div>}
                <div>{pick('Treatment', 'చికిత్స', 'उपचार')}: {r.treatment_recommendation}</div>
              </div>
            ))}

            {activeId === c.consultation_id && (
              <form onSubmit={submitResponse} style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                <div className="grid-2">
                  <div className="input-group">
                    <label className="input-label">{pick('Verified / Corrected Diagnosis', 'ధృవీకరించిన / సవరించిన నిర్ధారణ', 'सत्यापित / संशोधित निदान')}</label>
                    <input type="text" className="input-control" value={form.verifiedDiagnosis} onChange={(e) => setForm({ ...form, verifiedDiagnosis: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">{pick('Update Status', 'స్థితిని నవీకరించండి', 'स्थिति अपडेट करें')}</label>
                    <select className="input-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      {STATUSES.map((s) => <option key={s.value} value={s.value}>{pick(s.en, s.te, s.hi)}</option>)}
                    </select>
                  </div>
                </div>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, fontWeight: 600 }}>
                  <input type="checkbox" checked={form.diagnosisCorrected} onChange={(e) => setForm({ ...form, diagnosisCorrected: e.target.checked })} />
                  {pick('AI prediction corrected by expert', 'నిపుణుడు AI అంచనాను సవరించారు', 'विशेषज्ञ द्वारा AI अनुमान संशोधित किया गया')}
                </label>
                <div className="input-group">
                  <label className="input-label">{pick('Treatment Recommendation', 'చికిత్స సూచన', 'उपचार सिफारिश')} *</label>
                  <textarea rows={3} required className="input-control" value={form.treatmentRecommendation} onChange={(e) => setForm({ ...form, treatmentRecommendation: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">{pick('Preventive Advice', 'నివారణ సలహా', 'रोकथाम सलाह')}</label>
                  <input type="text" className="input-control" value={form.preventiveAdvice} onChange={(e) => setForm({ ...form, preventiveAdvice: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary">{pick('Submit Expert Response', 'నిపుణుల సమాధానం పంపండి', 'विशेषज्ञ उत्तर सबमिट करें')}</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
