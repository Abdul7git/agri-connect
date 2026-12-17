import React, { useEffect, useState } from 'react';
import { ShieldCheck, MapPin, Upload, Plus } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';

const HI_IRRIGATION = {
  CANAL: 'नहर',
  BOREWELL: 'बोरवेल',
  RAINFED: 'वर्षा आधारित',
  DRIP: 'ड्रिप सिंचाई',
  SPRINKLER: 'स्प्रिंकलर',
  TANK: 'तालाब',
};

export default function FarmerProfilePage() {
  const { pick, pickName, t } = useLanguage();
  const { user, farmerProfile, consent, refreshMe } = useAuth();
  const { districts, mandals, villages } = useMasterData();
  const [farms, setFarms] = useState([]);
  const [msg, setMsg] = useState('');
  const [docType, setDocType] = useState('Pattadar Passbook');
  const [docFile, setDocFile] = useState(null);
  const [newFarm, setNewFarm] = useState({
    farmName: '',
    districtId: '',
    mandalId: '',
    villageId: '',
    areaAcres: '',
    irrigationType: 'CANAL',
  });

  useEffect(() => {
    apiRequest('/farmers/farms')
      .then((d) => setFarms(d.farms || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (farmerProfile) {
      setNewFarm((prev) => ({
        ...prev,
        districtId: String(farmerProfile.district_id),
        mandalId: String(farmerProfile.mandal_id),
        villageId: String(farmerProfile.village_id),
      }));
    }
  }, [farmerProfile]);

  const toggleConsent = async (field, val) => {
    const payload = {
      sharePhoneWithBuyers: Boolean(consent?.share_phone_with_buyers),
      shareWhatsappWithBuyers: Boolean(consent?.share_whatsapp_with_buyers),
      shareExactFarmGps: Boolean(consent?.share_exact_farm_gps),
      [field]: val,
    };
    await apiRequest('/auth/consent', { method: 'PATCH', body: payload });
    await refreshMe();
    setMsg(pick('Privacy preference saved.', 'గోప్యతా సెట్టింగ్ సేవ్ అయింది.', 'गोपनीयता सेटिंग सहेजी गई।'));
  };

  const handleUploadKyc = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('documentType', docType);
    if (docFile) fd.append('document', docFile);
    await apiRequest('/farmers/verification', { method: 'POST', body: fd, isFormData: true });
    await refreshMe();
    setMsg(pick('Verification document submitted!', 'ధృవీకరణ పత్రం సమర్పించబడింది!', 'सत्यापन दस्तावेज़ जमा किया गया!'));
  };

  const handleAddFarm = async (e) => {
    e.preventDefault();
    const v = villages.find((item) => String(item.village_id) === String(newFarm.villageId));
    await apiRequest('/farmers/farms', {
      method: 'POST',
      body: {
        farmName: newFarm.farmName,
        districtId: Number(newFarm.districtId),
        mandalId: Number(newFarm.mandalId),
        villageId: Number(newFarm.villageId),
        areaAcres: Number(newFarm.areaAcres || 1),
        irrigationType: newFarm.irrigationType,
        latitude: v?.latitude || 16.3067,
        longitude: v?.longitude || 80.4365,
      },
    });
    const d = await apiRequest('/farmers/farms');
    setFarms(d.farms || []);
    setNewFarm((prev) => ({ ...prev, farmName: '', areaAcres: '' }));
  };

  const fMandals = mandals.filter((m) => String(m.district_id) === String(newFarm.districtId));
  const fVillages = villages.filter((v) => String(v.mandal_id) === String(newFarm.mandalId));

  return (
    <div className="container" style={{ padding: '24px 16px 64px' }}>
      <h1 style={{ margin: '0 0 18px', fontSize: '1.5rem', fontWeight: 800 }}>{t('farmer.myProfile')}</h1>
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h2 style={{ margin: '0 0 10px', fontSize: '1.15rem' }}>{user?.full_name}</h2>
          <div style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>+91 {user?.mobile_number}</div>
          <span className={`badge ${user?.verification_status === 'VERIFIED' ? 'badge-green' : 'badge-amber'}`}>
            <ShieldCheck size={15} /> {pick(user?.verification_status, user?.verification_status, user?.verification_status === 'VERIFIED' ? t('common.verified') : user?.verification_status === 'PENDING' ? t('common.pending') : 'अस्वीकृत')}
          </span>

          <form onSubmit={handleUploadKyc} style={{ marginTop: 18 }}>
            <div className="input-label" style={{ marginBottom: 6 }}>
              {pick('Submit Verification Document', 'రైతు గుర్తింపు ధృవీకరణ (KYC)', 'सत्यापन दस्तावेज़ जमा करें (KYC)')}
            </div>
            <select className="input-control" value={docType} onChange={(e) => setDocType(e.target.value)} style={{ marginBottom: 8 }}>
              <option value="Pattadar Passbook">{pick('Pattadar Passbook / పట్టాదార్ పాస్‌బుక్', 'Pattadar Passbook / పట్టాదార్ పాస్‌బుక్', 'पट्टादार पासबुक (Pattadar Passbook)')}</option>
              <option value="Aadhaar Masked">{pick('Aadhaar (Masked)', 'Aadhaar (Masked)', 'आधार (मास्क किया हुआ)')}</option>
              <option value="FPO Certificate">{pick('FPO / Cooperative Registration', 'FPO / Cooperative Registration', 'FPO / सहकारी पंजीकरण')}</option>
            </select>
            <input type="file" accept="image/*,application/pdf" onChange={(e) => setDocFile(e.target.files?.[0] || null)} style={{ marginBottom: 10 }} />
            <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>
              <Upload size={18} /> {pick('Submit for Verification', 'ధృవీకరణకు పంపండి', 'सत्यापन के लिए भेजें')}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>
            {pick('Contact Privacy Controls', 'సంప్రదింపు గోప్యత (Consent)', 'संपर्क गोपनीयता नियंत्रण')}
          </h2>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(consent?.share_phone_with_buyers)}
              onChange={(e) => toggleConsent('sharePhoneWithBuyers', e.target.checked)}
              style={{ width: 20, height: 20 }}
            />
            {pick('Allow verified buyers to view my phone number', 'కొనుగోలుదారులకు నా ఫోన్ నంబర్ చూపించు', 'सत्यापित खरीदारों को मेरा फ़ोन नंबर देखने दें')}
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(consent?.share_whatsapp_with_buyers)}
              onChange={(e) => toggleConsent('shareWhatsappWithBuyers', e.target.checked)}
              style={{ width: 20, height: 20 }}
            />
            {pick('Allow WhatsApp contact from buyers', 'వాట్సాప్ ద్వారా సంప్రదించడానికి అనుమతి', 'खरीदारों को व्हाट्सएप से संपर्क करने की अनुमति दें')}
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(consent?.share_exact_farm_gps)}
              onChange={(e) => toggleConsent('shareExactFarmGps', e.target.checked)}
              style={{ width: 20, height: 20 }}
            />
            {pick('Show farm GPS distance to buyers', 'పొలం GPS లొకేషన్ చూపించు', 'खरीदारों को खेत की GPS दूरी दिखाएं')}
          </label>
        </div>
      </div>

      {/* Farms List & Add Farm */}
      <div className="card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem' }}>{pick('My Farms', 'నా పొలాల వివరాలు', 'मेरे खेत')}</h2>
        <div className="grid-2" style={{ marginBottom: 18 }}>
          {farms.map((f) => (
            <div key={f.farm_id} className="card" style={{ background: 'var(--bg-mint)' }}>
              <div style={{ fontWeight: 800 }}><MapPin size={16} style={{ verticalAlign: 'middle' }} /> {f.farm_name}</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {pickName(f.village_name_en, f.village_name_te)}, {pickName(f.mandal_name_en, f.mandal_name_te)}, {pickName(f.district_name_en, f.district_name_te)}
              </div>
              <div style={{ fontSize: '0.88rem', marginTop: 4 }}>{f.area_acres || '-'} {pick('Acres', 'Acres', 'एकड़')} • {pick(f.irrigation_type, f.irrigation_type, HI_IRRIGATION[f.irrigation_type] || f.irrigation_type)}</div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddFarm} className="grid-3">
          <input type="text" required className="input-control" placeholder={pick('Farm Name', 'పొలం పేరు', 'खेत का नाम')} value={newFarm.farmName} onChange={(e) => setNewFarm({ ...newFarm, farmName: e.target.value })} />
          <input type="number" step="0.5" className="input-control" placeholder={pick('Acres', 'ఎకరాలు', 'एकड़')} value={newFarm.areaAcres} onChange={(e) => setNewFarm({ ...newFarm, areaAcres: e.target.value })} />
          <select className="input-control" value={newFarm.districtId} onChange={(e) => setNewFarm({ ...newFarm, districtId: e.target.value, mandalId: '', villageId: '' })}>
            {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
          </select>
          <select className="input-control" required value={newFarm.mandalId} onChange={(e) => setNewFarm({ ...newFarm, mandalId: e.target.value, villageId: '' })}>
            <option value="">{t('auth.mandal')}</option>
            {fMandals.map((m) => <option key={m.mandal_id} value={m.mandal_id}>{pickName(m.mandal_name_en, m.mandal_name_te)}</option>)}
          </select>
          <select className="input-control" required value={newFarm.villageId} onChange={(e) => setNewFarm({ ...newFarm, villageId: e.target.value })}>
            <option value="">{t('auth.village')}</option>
            {fVillages.map((v) => <option key={v.village_id} value={v.village_id}>{pickName(v.village_name_en, v.village_name_te)}</option>)}
          </select>
          <button type="submit" className="btn btn-primary"><Plus size={18} /> {pick('Add Farm', 'పొలం జతచేయండి', 'खेत जोड़ें')}</button>
        </form>
      </div>
    </div>
  );
}
