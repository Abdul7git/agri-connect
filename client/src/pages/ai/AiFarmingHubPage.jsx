import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bot, Bug, Camera, CloudRain, Droplets, FileText, FlaskConical, Leaf, Mic, MicOff,
  Send, ShieldAlert, Sparkles, Stethoscope, Upload, Volume2, RotateCcw, ArrowLeft, MapPin, CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useMasterData } from '../../context/MasterDataContext';
import { apiRequest } from '../../utils/api';

const MODULES = [
  { id: 'DISEASE', icon: Leaf, color: '#15803d', bg: '#f0fdf4', en: 'Crop Disease Detection', te: 'పంట తెగుళ్ల గుర్తింపు', hi: 'फसल रोग पहचान', subEn: 'Photo scan & diagnosis report', subTe: 'ఫోటో తీసి తెగులును గుర్తించండి', subHi: 'फोटो से रोग की जांच करें' },
  { id: 'PEST', icon: Bug, color: '#b45309', bg: '#fffbeb', en: 'Pest Identification', te: 'పురుగుల గుర్తింపు', hi: 'कीट पहचान (IPM)', subEn: 'Insects & sustainable IPM care', subTe: 'కీటకాల గుర్తింపు & సమగ్ర నియంత్రణ', subHi: 'कीट पहचान और सुरक्षित आईपीएम' },
  { id: 'NUTRIENT', icon: FlaskConical, color: '#0369a1', bg: '#f0f9ff', en: 'Nutrient Deficiency', te: 'పోషక లోపాల పరిశీలన', hi: 'पोषक तत्व कमी जांच', subEn: 'N, P, K, Zn, Fe leaf check', subTe: 'ఆకులలో పోషక లోపాలను చూడండి', subHi: 'पत्तियों से पोषक तत्व कमी देखें' },
  { id: 'FERTILIZER', icon: Droplets, color: '#1b7f3b', bg: '#ecfdf5', en: 'Fertilizer Advisory', te: 'ఎరువుల సలహా', hi: 'उर्वरक सलाह', subEn: 'Verified ANGRAU/ICAR nutrition', subTe: 'పంట దశ ప్రకారం ఎరువుల సూచనలు', subHi: 'प्रमाणित उर्वरक मार्गदर्शन' },
  { id: 'WEATHER', icon: CloudRain, color: '#0284c7', bg: '#eff6ff', en: 'Weather & Crop Alerts', te: 'వాతావరణ & పంట హెచ్చరికలు', hi: 'मौसम एवं फसल चेतावनी', subEn: 'Live weather + risk predictions', subTe: 'ప్రత్యక్ష వాతావరణం & ముందస్తు హెచ్చరికలు', subHi: 'लाइव मौसम और रोग चेतावनी' },
  { id: 'CHAT', icon: Mic, color: '#7c3aed', bg: '#f5f3ff', en: 'Ask AI Assistant (Voice)', te: 'తెలుగు వాయిస్ AI సహాయకుడు', hi: 'बोलकर AI से पूछें', subEn: 'Speak or type in Telugu / Hindi / EN', subTe: 'తెలుగులో అడగండి & వినండి', subHi: 'बोलें या लिखें और सुनें' },
  { id: 'EXPERT', icon: Stethoscope, color: '#dc2626', bg: '#fef2f2', en: 'Consult Agriculture Expert', te: 'వ్యవసాయ నిపుణుడిని సంప్రదించండి', hi: 'कृषि विशेषज्ञ से परामर्श', subEn: 'Send photos to scientist/officer', subTe: 'నిపుణుల నిర్ధారణ & చికిత్స పొందండి', subHi: 'विशेषज्ञ से सटीक उपचार पाएं' },
  { id: 'REPORTS', icon: FileText, color: '#435c47', bg: '#f8fafc', en: 'My Previous Reports', te: 'నా పాత నివేదికలు', hi: 'मेरी पिछली रिपोर्ट्स', subEn: 'Saved scans & advisories history', subTe: 'గత పరీక్షలు మరియు సలహాల చరిత్ర', subHi: 'पिछली जांच व सलाह का इतिहास' },
];

const STAGES = [
  { value: 'NURSERY', en: 'Nursery / Seedling', te: 'నారుమడి దశ', hi: 'नर्सरी अवस्था' },
  { value: 'VEGETATIVE', en: 'Vegetative Growth', te: 'మొక్క పెరుగుదల దశ', hi: 'वानस्पतिक वृद्धि' },
  { value: 'FLOWERING', en: 'Flowering / Panicle', te: 'పూత / అంకురం దశ', hi: 'फूल आने की अवस्था' },
  { value: 'FRUITING', en: 'Fruiting / Boll / Grain Fill', te: 'కాయ / గింజ దశ', hi: 'फल / दाना भरने की अवस्था' },
  { value: 'HARVEST_NEAR', en: 'Near Harvest', te: 'కోతకు దగ్గర', hi: 'कटाई के करीब' },
];

const SOILS = [
  { value: 'BLACK_COTTON', en: 'Black Cotton Soil', te: 'నల్లరేగడి నేల', hi: 'काली मिट्टी' },
  { value: 'RED_LOAM', en: 'Red Loam', te: 'ఎర్ర చల్కా / గరప నేల', hi: 'लाल दोमट मिट्टी' },
  { value: 'CLAY_LOAM', en: 'Clay / Delta Alluvial', te: 'బంకమట్టి / డెల్టా నేల', hi: 'चिकनी / जलोढ़ मिट्टी' },
  { value: 'SANDY_LOAM', en: 'Sandy Loam', te: 'ఇసుక నేల', hi: 'बलुई दोमट मिट्टी' },
];

export default function AiFarmingHubPage() {
  const { lang, pick, pickName } = useLanguage();
  const { user } = useAuth();
  const { products, varieties, districts } = useMasterData();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') || 'HOME';
  const setTab = (id) => {
    setError('');
    setSearchParams(id === 'HOME' ? {} : { tab: id });
  };

  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Vision form state (shared by DISEASE / PEST / NUTRIENT)
  const [visionProductId, setVisionProductId] = useState('');
  const [visionStage, setVisionStage] = useState('VEGETATIVE');
  const [visionSoilType, setVisionSoilType] = useState('BLACK_COTTON');
  const [visionSymptoms, setVisionSymptoms] = useState('');
  const [visionFile, setVisionFile] = useState(null);
  const [visionPreview, setVisionPreview] = useState('');
  const [visionResult, setVisionResult] = useState(null);

  // Fertilizer form state
  const [fertForm, setFertForm] = useState({
    productId: '',
    varietyId: '',
    cropStage: 'VEGETATIVE',
    soilType: 'BLACK_COTTON',
    soilTestN: '',
    soilTestP: '',
    soilTestK: '',
    soilPh: '',
    cultivationAreaAcres: '2',
    irrigationMethod: 'CANAL',
    districtId: '',
  });
  const [fertResult, setFertResult] = useState(null);

  // Weather state
  const [weatherDistrictId, setWeatherDistrictId] = useState('');
  const [weatherData, setWeatherData] = useState(null);

  // Voice Chat state
  const [chatHistory, setChatHistory] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatProductId, setChatProductId] = useState('');
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);

  // Expert Consultation state
  const [consultForm, setConsultForm] = useState({
    productId: '',
    issueTitle: '',
    issueDescription: '',
    priority: 'NORMAL',
    relatedReportType: '',
    relatedReportId: '',
  });
  const [consultPhotos, setConsultPhotos] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [consultSuccess, setConsultSuccess] = useState('');

  // Reports history state
  const [reports, setReports] = useState(null);

  useEffect(() => {
    apiRequest('/ai-farming/meta').then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    if (products.length > 0) {
      setVisionProductId((prev) => prev || String(products[0].product_id));
      setFertForm((prev) => ({ ...prev, productId: prev.productId || String(products[0].product_id) }));
      setConsultForm((prev) => ({ ...prev, productId: prev.productId || String(products[0].product_id) }));
    }
    if (districts.length > 0) {
      setWeatherDistrictId((prev) => prev || String(districts[0].district_id));
      setFertForm((prev) => ({ ...prev, districtId: prev.districtId || String(districts[0].district_id) }));
    }
  }, [products, districts]);

  useEffect(() => {
    setVisionResult(null);
    setError('');
    if (activeTab === 'WEATHER') loadWeather();
    if (activeTab === 'CHAT' && user) apiRequest('/ai-farming/assistant/chat').then((d) => setChatHistory(d.messages || [])).catch(() => {});
    if (activeTab === 'EXPERT' && user) loadConsultations();
    if (activeTab === 'REPORTS' && user) loadReports();
  }, [activeTab]);

  const loadWeather = async (overrideLat, overrideLng, overrideDist) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ language: lang });
      if (overrideLat && overrideLng) {
        qs.set('lat', String(overrideLat));
        qs.set('lng', String(overrideLng));
      } else if (overrideDist || weatherDistrictId) {
        qs.set('districtId', String(overrideDist || weatherDistrictId));
      }
      const d = await apiRequest(`/ai-farming/weather?${qs.toString()}`);
      setWeatherData(d);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadConsultations = async () => {
    try {
      const d = await apiRequest('/ai-farming/expert-consultation');
      setConsultations(d.consultations || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadReports = async () => {
    setLoading(true);
    try {
      const d = await apiRequest('/ai-farming/reports');
      setReports(d);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVisionFile(file);
    setVisionPreview(URL.createObjectURL(file));
    setVisionResult(null);
  };

  const submitVisionAnalysis = async (e) => {
    e.preventDefault();
    if (!visionFile) {
      setError(pick('Please capture or select a crop photo first.', 'దయచేసి పంట ఫోటోను ఎంచుకోండి.', 'कृपया फसल की फोटो चुनें।'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', visionFile);
      if (visionProductId) fd.append('productId', visionProductId);
      fd.append('cropStage', visionStage);
      if (activeTab === 'NUTRIENT') fd.append('soilType', visionSoilType);
      fd.append('symptoms', visionSymptoms);
      fd.append('language', lang);

      const endpoint =
        activeTab === 'DISEASE'
          ? '/ai-farming/disease-detection'
          : activeTab === 'PEST'
          ? '/ai-farming/pest-identification'
          : '/ai-farming/nutrient-analysis';

      const res = await apiRequest(endpoint, { method: 'POST', body: fd, isFormData: true });
      setVisionResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const referToExpertFromReport = (report) => {
    setConsultForm({
      productId: visionProductId || '',
      issueTitle: pick(
        `Expert Review: ${report.cropName || 'Crop'} (${report.reportType})`,
        `నిపుణుల సమీక్ష: ${report.cropName || 'పంట'} (${report.reportType})`,
        `विशेषज्ञ समीक्षा: ${report.cropName || 'फसल'} (${report.reportType})`
      ),
      issueDescription: `${visionSymptoms || pick('Photo submitted for crop verification.', 'పంట పరిశీలన కోసం ఫోటో పంపబడింది.', 'फसल जांच के लिए फोटो भेजी गई है।')}\n\n[AI Status: ${report.analysisStatus}]`,
      priority: 'HIGH',
      relatedReportType: report.reportType,
      relatedReportId: String(report.reportId || ''),
    });
    setTab('EXPERT');
  };

  const submitFertilizer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/ai-farming/fertilizer-advisory', {
        method: 'POST',
        body: {
          ...fertForm,
          soilTestN: fertForm.soilTestN || null,
          soilTestP: fertForm.soilTestP || null,
          soilTestK: fertForm.soilTestK || null,
          soilPh: fertForm.soilPh || null,
          varietyId: fertForm.varietyId || null,
          language: lang,
        },
      });
      setFertResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const speakText = (text, id = 'last') => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.95;
    utter.onstart = () => setSpeakingId(id);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utter);
  };

  const startVoiceQuery = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError(
        pick(
          'Browser speech recognition unavailable here — please type your question below.',
          'ఈ బ్రౌజర్‌లో వాయిస్ రికార్డింగ్ అందుబాటులో లేదు — దయచేసి క్రింద టైప్ చేయండి.',
          'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है — कृपया नीचे लिखें।'
        )
      );
      return;
    }
    const rec = new SR();
    rec.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = async (evt) => {
      const transcript = evt.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setChatInput(transcript);
        await sendChatMessage(transcript, 'VOICE');
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const sendChatMessage = async (overrideMsg = null, inputMode = 'TEXT') => {
    const text = (overrideMsg ?? chatInput).trim();
    if (!text) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/ai-farming/assistant/chat', {
        method: 'POST',
        body: {
          query: text,
          language: lang,
          inputMode,
          productId: chatProductId ? Number(chatProductId) : null,
        },
      });
      setChatInput('');
      setChatHistory((prev) => [
        ...prev,
        {
          chat_id: res.chatId,
          user_message: text,
          assistant_response: res.reply,
          tts_text: res.ttsText,
          safety_disclaimer: res.disclaimer,
        },
      ]);
      if (inputMode === 'VOICE' && res.ttsText) {
        speakText(res.ttsText, res.chatId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submitConsultation = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setConsultSuccess('');
    try {
      const fd = new FormData();
      if (consultForm.productId) fd.append('productId', consultForm.productId);
      fd.append('issueTitle', consultForm.issueTitle);
      fd.append('issueDescription', consultForm.issueDescription);
      fd.append('priority', consultForm.priority);
      if (consultForm.relatedReportType) fd.append('relatedReportType', consultForm.relatedReportType);
      if (consultForm.relatedReportId) fd.append('relatedReportId', consultForm.relatedReportId);
      for (const file of consultPhotos) fd.append('photos', file);

      const res = await apiRequest('/ai-farming/expert-consultation', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setConsultSuccess(
        pick(
          `Request #${res.consultationId} submitted to Agricultural Expert!`,
          `మీ అభ్యర్థన #${res.consultationId} వ్యవసాయ నిపుణులకు పంపబడింది!`,
          `आपका अनुरोध #${res.consultationId} कृषि विशेषज्ञ को भेज दिया गया है!`
        )
      );
      setConsultForm((p) => ({ ...p, issueTitle: '', issueDescription: '', relatedReportType: '', relatedReportId: '' }));
      setConsultPhotos([]);
      loadConsultations();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredVarieties = varieties.filter((v) => String(v.product_id) === String(fertForm.productId));

  return (
    <div className="container" style={{ padding: '20px 16px 64px' }}>
      {/* Top Module Banner */}
      <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, #e8f5e9 0%, #ffffff 100%)', borderColor: 'var(--green-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {activeTab !== 'HOME' && (
              <button type="button" onClick={() => setTab('HOME')} className="btn btn-outline" style={{ minHeight: 44, padding: '6px 12px' }}>
                <ArrowLeft size={18} />
              </button>
            )}
            <div>
              <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bot size={26} color="#1b7f3b" />
                {pick('AI Digital Farming Assistant', 'AI డిజిటల్ వ్యవసాయ సహాయకుడు', 'AI डिजिटल कृषि सहायक')}
              </h1>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                {pick(
                  'Simple crop health, fertilizer, weather alerts & expert advice',
                  'సులభమైన పంట ఆరోగ్యం, ఎరువులు, వాతావరణం & నిపుణుల సలహాలు',
                  'सरल फसल स्वास्थ्य, उर्वरक, मौसम चेतावनी और विशेषज्ञ सलाह'
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {meta?.aiService && (
              <span className={`badge ${meta.aiService.modelLoaded ? 'badge-green' : 'badge-amber'}`}>
                {meta.aiService.modelLoaded
                  ? pick('Vision Model Ready', 'AI మోడల్ సిద్ధం', 'विज़न मॉडल तैयार')
                  : pick('Expert-Verified Advisory Mode', 'నిపుణుల సలహా మోడ్', 'विशेषज्ञ सलाह मोड')}
              </span>
            )}
            {user && ['ADMIN', 'FIELD_COORDINATOR'].includes(user.role) && (
              <Link to="/expert-consultations" className="btn btn-secondary" style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.88rem' }}>
                <Stethoscope size={16} />
                {pick('Expert Dashboard', 'నిపుణుల డాష్‌బోర్డ్', 'विशेषज्ञ डैशबोर्ड')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* HOME: 8 Touch-Friendly Cards */}
      {activeTab === 'HOME' && (
        <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTab(m.id)}
                className="farmer-big-card"
                style={{ background: m.bg, textAlign: 'center', borderColor: 'var(--border-subtle)' }}
              >
                <Icon size={32} color={m.color} />
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {pick(m.en, m.te, m.hi)}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {pick(m.subEn, m.subTe, m.subHi)}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* A / B / C: DISEASE, PEST & NUTRIENT PHOTO WORKFLOW */}
      {['DISEASE', 'PEST', 'NUTRIENT'].includes(activeTab) && (
        <div className="card">
          <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800 }}>
            {activeTab === 'DISEASE' && pick('Crop Disease Detection', 'పంట తెగుళ్ల గుర్తింపు', 'फसल रोग पहचान')}
            {activeTab === 'PEST' && pick('Pest Identification (IPM)', 'పురుగుల గుర్తింపు (సమగ్ర సస్యరక్షణ)', 'कीट पहचान (आईपीएम)')}
            {activeTab === 'NUTRIENT' && pick('Plant Nutrient Deficiency Check', 'మొక్కల పోషక లోపాల పరిశీలన', 'पोषक तत्व कमी जांच')}
          </h2>
          <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {pick(
              'Take a clear photo in daylight focusing on the affected leaf, fruit, or insect.',
              'పగటి వెలుతురులో దెబ్బతిన్న ఆకు, కాయ లేదా పురుగు స్పష్టంగా కనిపించేలా ఫోటో తీయండి.',
              'दिन के उजाले में प्रभावित पत्ती, फल या कीट की स्पष्ट फोटो लें।'
            )}
          </p>

          <form onSubmit={submitVisionAnalysis}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                <Camera size={20} />
                <span>{pick('Capture Camera Photo', 'కెమెరాతో ఫోటో తీయండి', 'कैमरे से फोटो लें')}</span>
                <input type="file" accept="image/*" capture="environment" onChange={handleImagePick} style={{ display: 'none' }} />
              </label>
              <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                <Upload size={20} />
                <span>{pick('Upload from Gallery', 'గ్యాలరీ నుండి ఎంచుకోండి', 'गैलरी से चुनें')}</span>
                <input type="file" accept="image/*" onChange={handleImagePick} style={{ display: 'none' }} />
              </label>
            </div>

            {visionPreview && (
              <div style={{ marginBottom: 16 }}>
                <img src={visionPreview} alt="Crop preview" style={{ maxWidth: 260, maxHeight: 220, borderRadius: 12, border: '2px solid var(--green-border)' }} />
              </div>
            )}

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">{pick('Select Crop', 'పంట ఎంచుకోండి', 'फसल चुनें')}</label>
                <select className="input-control" value={visionProductId} onChange={(e) => setVisionProductId(e.target.value)}>
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {pickName(p.product_name_en, p.product_name_te)}
                    </option>
                  ))}
                </select>
              </div>

              {activeTab !== 'PEST' && (
                <div className="input-group">
                  <label className="input-label">{pick('Crop Growth Stage', 'పంట దశ', 'फसल की अवस्था')}</label>
                  <select className="input-control" value={visionStage} onChange={(e) => setVisionStage(e.target.value)}>
                    {STAGES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {pick(s.en, s.te, s.hi)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeTab === 'NUTRIENT' && (
                <div className="input-group">
                  <label className="input-label">{pick('Soil Type', 'నేల రకం', 'मिट्टी का प्रकार')}</label>
                  <select className="input-control" value={visionSoilType} onChange={(e) => setVisionSoilType(e.target.value)}>
                    {SOILS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {pick(s.en, s.te, s.hi)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="input-group">
              <label className="input-label">{pick('Visible Symptoms / Notes', 'మీరు గమనించిన లక్షణాలు', 'दिखने वाले लक्षण लिखें')}</label>
              <textarea
                rows={3}
                className="input-control"
                value={visionSymptoms}
                onChange={(e) => setVisionSymptoms(e.target.value)}
                placeholder={pick('e.g., yellow margins, spots on fruit, curling leaves', 'ఉదా: ఆకులపై మచ్చలు, ఆకులు ముడతలు', 'उदा. पत्तियों पर धब्बे, पत्ती मुड़ना')}
              />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
              <Sparkles size={20} />
              <span>{loading ? pick('Analyzing Image...', 'పరిశీలిస్తోంది...', 'जांच हो रही है...') : pick('Analyze Crop Photo', 'ఫోటో పరిశీలించండి', 'फोटो की जांच करें')}</span>
            </button>
          </form>

          {/* Visual Analysis Result Report */}
          {visionResult && (
            <div style={{ marginTop: 24, borderTop: '2px solid var(--border-subtle)', paddingTop: 20 }}>
              <div className="alert alert-info">{visionResult.disclaimer}</div>

              {visionResult.configurationNotice && (
                <div className="card" style={{ background: '#fffbeb', borderColor: '#fcd34d', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <ShieldAlert size={24} color="#b45309" style={{ flexShrink: 0 }} />
                    <div>
                      <strong style={{ color: '#92400e', display: 'block', marginBottom: 6 }}>
                        {visionResult.modelConfigured
                          ? pick('Low Confidence Safety Check', 'తక్కువ విశ్వాస స్థాయి హెచ్చరిక', 'कम विश्वास चेतावनी')
                          : pick('AI Vision Model Configuration Needed', 'AI చిత్ర నమూనా కాన్ఫిగర్ చేయబడలేదు', 'AI विज़न मॉडल कॉन्फ़िगर नहीं है')}
                      </strong>
                      <div style={{ fontSize: '0.95rem', marginBottom: 12 }}>{visionResult.configurationNotice}</div>
                      <button type="button" onClick={() => referToExpertFromReport(visionResult)} className="btn btn-primary">
                        <Stethoscope size={18} />
                        <span>{pick('Send Case to Agricultural Expert →', 'వ్యవసాయ నిపుణుడికి పంపండి →', 'कृषि विशेषज्ञ को भेजें →')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {visionResult.diagnosis && (
                <div className="card" style={{ background: 'var(--bg-mint)', borderColor: 'var(--green-border)', marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--green-primary)' }}>{visionResult.diagnosis.name}</h3>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {visionResult.confidenceScore !== null && (
                        <span className="badge badge-green">{pick('Confidence', 'విశ్వాసం', 'विश्वास स्तर')}: {Math.round(visionResult.confidenceScore * 100)}%</span>
                      )}
                      {visionResult.diagnosis.severity && <span className="badge badge-amber">{visionResult.diagnosis.severity}</span>}
                    </div>
                  </div>
                  {visionResult.diagnosis.description && <p>{visionResult.diagnosis.description}</p>}
                  {visionResult.diagnosis.symptoms && <p><strong>{pick('Symptoms', 'లక్షణాలు', 'लक्षण')}:</strong> {visionResult.diagnosis.symptoms}</p>}
                  {visionResult.diagnosis.causes && <p><strong>{pick('Possible Causes', 'కారణాలు', 'कारण')}:</strong> {visionResult.diagnosis.causes}</p>}
                  {visionResult.diagnosis.ipmRecommendations && (
                    <p><strong>{pick('Sustainable IPM Recommendations', 'సమగ్ర సస్యరక్షణ సూచనలు', 'आईपीएम सुझाव')}:</strong> {visionResult.diagnosis.ipmRecommendations}</p>
                  )}
                  {visionResult.diagnosis.preventiveMeasures && (
                    <p><strong>{pick('Preventive Measures', 'నివారణ చర్యలు', 'रोकथाम')}:</strong> {visionResult.diagnosis.preventiveMeasures}</p>
                  )}
                  {visionResult.diagnosis.testingAdvice && (
                    <p><strong>{pick('Testing Advice', 'పరీక్ష సలహా', 'परीक्षण सलाह')}:</strong> {visionResult.diagnosis.testingAdvice}</p>
                  )}
                  {visionResult.diagnosis.correctiveMeasures && (
                    <p><strong>{pick('Corrective Measures', 'సవరణ చర్యలు', 'सुधार उपाय')}:</strong> {visionResult.diagnosis.correctiveMeasures}</p>
                  )}
                  {visionResult.diagnosis.nextSteps && (
                    <p><strong>{pick('Next Steps', 'తదుపరి చర్యలు', 'अगले कदम')}:</strong> {visionResult.diagnosis.nextSteps}</p>
                  )}
                  <button type="button" onClick={() => referToExpertFromReport(visionResult)} className="btn btn-secondary" style={{ marginTop: 8 }}>
                    <Stethoscope size={18} />
                    <span>{pick('Verify with Agricultural Expert', 'నిపుణుడితో నిర్ధారించుకోండి', 'कृषि विशेषज्ञ से पुष्टि करें')}</span>
                  </button>
                </div>
              )}

              {visionResult.referenceTopics?.length > 0 && (
                <div>
                  <h4 style={{ margin: '12px 0 8px' }}>
                    {pick(
                      'Reference Conditions for Selected Crop (Verify with Expert Before Treatment)',
                      'ఎంచుకున్న పంటకు సంబంధించిన సాధారణ సమాచారం (నిపుణుల నిర్ధారణ తర్వాతే చర్య తీసుకోండి)',
                      'चयनित फसल से संबंधित संदर्भ जानकारी (उपचार से पहले विशेषज्ञ से पुष्टि करें)'
                    )}
                  </h4>
                  <div className="grid-3">
                    {visionResult.referenceTopics.map((item) => (
                      <div key={item.code} className="card" style={{ padding: 14 }}>
                        <strong style={{ color: 'var(--green-primary)' }}>{item.name}</strong>
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{item.symptoms}</p>
                        <p style={{ fontSize: '0.84rem', margin: 0 }}>{item.preventiveMeasures || item.testingAdvice}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* D: VERIFIED FERTILIZER ADVISORY */}
      {activeTab === 'FERTILIZER' && (
        <div className="card">
          <h2 style={{ margin: '0 0 8px', fontWeight: 800 }}>
            {pick('Crop-Specific Fertilizer Advisory', 'పంట వారీగా ఎరువుల సలహా', 'फसल-विशिष्ट उर्वरक सलाह')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {pick(
              'Uses verified ANGRAU / ICAR institutional guidance. Never invents arbitrary dosages.',
              'ANGRAU / ICAR ధృవీకరించిన సిఫార్సుల ఆధారంగా మాత్రమే సలహాలు అందిస్తుంది.',
              'केवल प्रमाणित ANGRAU / ICAR कृषि दिशानिर्देशों पर आधारित सलाह।'
            )}
          </p>

          <form onSubmit={submitFertilizer}>
            <div className="grid-3">
              <div className="input-group">
                <label className="input-label">{pick('Crop Name', 'పంట పేరు', 'फसल का नाम')} *</label>
                <select className="input-control" value={fertForm.productId} onChange={(e) => setFertForm({ ...fertForm, productId: e.target.value, varietyId: '' })}>
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>{pickName(p.product_name_en, p.product_name_te)}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Variety (Optional)', 'రకం (ఐచ్ఛికం)', 'किस्म (वैकल्पिक)')}</label>
                <select className="input-control" value={fertForm.varietyId} onChange={(e) => setFertForm({ ...fertForm, varietyId: e.target.value })}>
                  <option value="">{pick('-- General / Not Known --', '-- సాధారణ --', '-- सामान्य --')}</option>
                  {filteredVarieties.map((v) => (
                    <option key={v.variety_id} value={v.variety_id}>{pickName(v.variety_name_en, v.variety_name_te)}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Growth Stage', 'పంట దశ', 'फसल की अवस्था')}</label>
                <select className="input-control" value={fertForm.cropStage} onChange={(e) => setFertForm({ ...fertForm, cropStage: e.target.value })}>
                  {STAGES.map((s) => <option key={s.value} value={s.value}>{pick(s.en, s.te, s.hi)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Soil Type', 'నేల రకం', 'मिट्टी')}</label>
                <select className="input-control" value={fertForm.soilType} onChange={(e) => setFertForm({ ...fertForm, soilType: e.target.value })}>
                  {SOILS.map((s) => <option key={s.value} value={s.value}>{pick(s.en, s.te, s.hi)}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Cultivation Area (Acres)', 'విస్తీర్ణం (ఎకరాలు)', 'क्षेत्रफल (एकड़)')}</label>
                <input type="number" step="0.1" min="0.1" className="input-control" value={fertForm.cultivationAreaAcres} onChange={(e) => setFertForm({ ...fertForm, cultivationAreaAcres: e.target.value })} required />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Irrigation Method', 'నీటిపారుదల పద్ధతి', 'सिंचाई विधि')}</label>
                <select className="input-control" value={fertForm.irrigationMethod} onChange={(e) => setFertForm({ ...fertForm, irrigationMethod: e.target.value })}>
                  <option value="CANAL">{pick('Canal', 'కాలువ', 'नहर')}</option>
                  <option value="DRIP">{pick('Drip Irrigation', 'డ్రిప్ నీటిపారుదల', 'ड्रिप सिंचाई')}</option>
                  <option value="BOREWELL">{pick('Borewell', 'బోరుబావి', 'बोरवेल')}</option>
                  <option value="RAINFED">{pick('Rainfed', 'వర్షాధారం', 'वर्षा आधारित')}</option>
                </select>
              </div>
            </div>

            <div className="grid-4" style={{ marginBottom: 12 }}>
              <div className="input-group">
                <label className="input-label">{pick('Soil Test N (Optional)', 'మట్టి పరీక్ష N', 'मृदा N स्तर')}</label>
                <select className="input-control" value={fertForm.soilTestN} onChange={(e) => setFertForm({ ...fertForm, soilTestN: e.target.value })}>
                  <option value="">{pick('Not Tested', 'పరీక్షించలేదు', 'परीक्षण नहीं हुआ')}</option>
                  <option value="LOW">{pick('Low', 'తక్కువ', 'कम')}</option>
                  <option value="MEDIUM">{pick('Medium', 'మధ్యస్థం', 'मध्यम')}</option>
                  <option value="HIGH">{pick('High', 'ఎక్కువ', 'अधिक')}</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Soil Test P (Optional)', 'మట్టి పరీక్ష P', 'मृदा P स्तर')}</label>
                <select className="input-control" value={fertForm.soilTestP} onChange={(e) => setFertForm({ ...fertForm, soilTestP: e.target.value })}>
                  <option value="">{pick('Not Tested', 'పరీక్షించలేదు', 'परीक्षण नहीं हुआ')}</option>
                  <option value="LOW">{pick('Low', 'తక్కువ', 'कम')}</option>
                  <option value="MEDIUM">{pick('Medium', 'మధ్యస్థం', 'मध्यम')}</option>
                  <option value="HIGH">{pick('High', 'ఎక్కువ', 'अधिक')}</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Soil Test K (Optional)', 'మట్టి పరీక్ష K', 'मृदा K स्तर')}</label>
                <select className="input-control" value={fertForm.soilTestK} onChange={(e) => setFertForm({ ...fertForm, soilTestK: e.target.value })}>
                  <option value="">{pick('Not Tested', 'పరీక్షించలేదు', 'परीक्षण नहीं हुआ')}</option>
                  <option value="LOW">{pick('Low', 'తక్కువ', 'कम')}</option>
                  <option value="MEDIUM">{pick('Medium', 'మధ్యస్థం', 'मध्यम')}</option>
                  <option value="HIGH">{pick('High', 'ఎక్కువ', 'अधिक')}</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('District', 'జిల్లా', 'जिला')}</label>
                <select className="input-control" value={fertForm.districtId} onChange={(e) => setFertForm({ ...fertForm, districtId: e.target.value })}>
                  {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
                </select>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
              {loading ? pick('Generating...', 'తయారవుతోంది...', 'तैयार हो रहा है...') : pick('Get Verified Fertilizer Plan', 'ధృవీకరించిన ఎరువుల సలహా పొందండి', 'प्रमाणित उर्वरक सलाह प्राप्त करें')}
            </button>
          </form>

          {fertResult && (
            <div style={{ marginTop: 20, borderTop: '2px solid var(--border-subtle)', paddingTop: 18 }}>
              <div className="card" style={{ background: 'var(--bg-mint)', borderColor: 'var(--green-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <h3 style={{ margin: 0 }}>{pickName(fertResult.cropName, fertResult.cropName)} — {fertResult.cultivationAreaAcres} {pick('Acres', 'ఎకరాలు', 'एकड़')}</h3>
                  <span className="badge badge-green">{fertResult.sourceInstitution}</span>
                </div>
                <p style={{ marginTop: 10 }}>{fertResult.nutrientGuidance}</p>

                {fertResult.dosageSchedule ? (
                  <div className="card" style={{ background: '#fff', marginBottom: 12 }}>
                    <strong>{pick('Verified Nutrient Schedule (Active Nutrients)', 'సిఫార్సు చేసిన పోషకాల మొత్తం', 'प्रमाणित पोषक तत्व मात्रा')}</strong>
                    <div className="grid-3" style={{ marginTop: 10 }}>
                      <div>{pick('Nitrogen (N)', 'నత్రజని (N)', 'नाइट्रोजन (N)')}: <strong>{fertResult.dosageSchedule.totalActiveKg.N} {pick('kg', 'కిలోలు', 'किग्रा')}</strong> ({fertResult.dosageSchedule.perAcreActiveKg.N} {pick('kg/acre', 'కిలోలు/ఎకరం', 'किग्रा/एकड़')})</div>
                      <div>{pick('Phosphorus (P₂O₅)', 'భాస్వరం (P₂O₅)', 'फॉस्फोरस (P₂O₅)')}: <strong>{fertResult.dosageSchedule.totalActiveKg.P2O5} {pick('kg', 'కిలోలు', 'किग्रा')}</strong> ({fertResult.dosageSchedule.perAcreActiveKg.P2O5} {pick('kg/acre', 'కిలోలు/ఎకరం', 'किग्रा/एकड़')})</div>
                      <div>{pick('Potash (K₂O)', 'పొటాష్ (K₂O)', 'पोटाश (K₂O)')}: <strong>{fertResult.dosageSchedule.totalActiveKg.K2O} {pick('kg', 'కిలోలు', 'किग्रा')}</strong> ({fertResult.dosageSchedule.perAcreActiveKg.K2O} {pick('kg/acre', 'కిలోలు/ఎకరం', 'किग्रा/एकड़')})</div>
                    </div>
                    {fertResult.dosageSchedule.splits?.length > 0 && (
                      <div style={{ marginTop: 8, fontSize: '0.9rem' }}>
                        <strong>{pick('Application Timing', 'వేసే సమయాలు', 'उर्वरक देने का समय')}:</strong> {fertResult.dosageSchedule.splits.join(' → ')}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="alert alert-info">{fertResult.dosageWithheldNotice}</div>
                )}

                <p><strong>{pick('Application Method', 'వేసే విధానం', 'प्रयोग विधि')}:</strong> {fertResult.applicationMethod}</p>
                <div className="alert alert-error" style={{ marginBottom: 0 }}>
                  <strong>{pick('Safety Precautions', 'భద్రతా సూచనలు', 'सुरक्षा सावधानियां')}:</strong> {fertResult.safetyPrecautions}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* E: WEATHER & CROP ALERTS */}
      {activeTab === 'WEATHER' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontWeight: 800 }}>
              {pick('Live Weather & Crop Alerts', 'ప్రత్యక్ష వాతావరణం & పంట హెచ్చరికలు', 'लाइव मौसम एवं फसल चेतावनी')}
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select className="input-control" style={{ width: 'auto' }} value={weatherDistrictId} onChange={(e) => { setWeatherDistrictId(e.target.value); loadWeather(null, null, e.target.value); }}>
                {districts.map((d) => <option key={d.district_id} value={d.district_id}>{pickName(d.district_name_en, d.district_name_te)}</option>)}
              </select>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigator.geolocation?.getCurrentPosition((pos) => loadWeather(pos.coords.latitude, pos.coords.longitude))}
              >
                <MapPin size={18} />
                <span>{pick('Use My GPS', 'నా GPS వాడండి', 'मेरा GPS उपयोग करें')}</span>
              </button>
            </div>
          </div>

          {weatherData && (
            <>
              <div className="alert alert-info">{weatherData.separationNotice}</div>

              {weatherData.weatherAvailable && weatherData.observedWeather ? (
                <>
                  <h3 style={{ margin: '12px 0 8px' }}>
                    {pick('Meteorological Observations', 'ప్రత్యక్ష వాతావరణ సమాచారం', 'मौसम अवलोकन')} ({weatherData.location?.label || 'GPS'} • {weatherData.observedWeather.source})
                  </h3>
                  <div className="grid-4" style={{ marginBottom: 18 }}>
                    <div className="card" style={{ background: '#f0f9ff' }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{pick('Temperature', 'ఉష్ణోగ్రత', 'तापमान')}</div>
                      <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{weatherData.observedWeather.temperatureC}°C</div>
                    </div>
                    <div className="card" style={{ background: '#f0fdf4' }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{pick('Humidity', 'గాలిలో తేమ', 'आर्द्रता')}</div>
                      <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{weatherData.observedWeather.humidityPct}%</div>
                    </div>
                    <div className="card" style={{ background: '#eff6ff' }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{pick('24h Rain Forecast', '24గం వర్షపాతం', '24 घंटे वर्षा')}</div>
                      <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{weatherData.observedWeather.rainfallMm24h} mm</div>
                    </div>
                    <div className="card" style={{ background: '#fafaf9' }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{pick('Wind Speed', 'గాలి వేగం', 'हवा की गति')}</div>
                      <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{weatherData.observedWeather.windSpeedKmh} km/h</div>
                    </div>
                  </div>

                  <div className="grid-2" style={{ marginBottom: 18 }}>
                    <div className="card" style={{ background: 'var(--bg-mint)' }}>
                      <strong>{pick('Irrigation Advisory', 'నీటిపారుదల సలహా', 'सिंचाई सलाह')}</strong>
                      <p style={{ marginBottom: 0 }}>{weatherData.advisories?.irrigationAdvisory}</p>
                    </div>
                    <div className="card" style={{ background: 'var(--bg-earth)' }}>
                      <strong>{pick('Harvest Weather Advisory', 'కోత వాతావరణ సూచన', 'कटाई मौसम सलाह')}</strong>
                      <p style={{ marginBottom: 0 }}>{weatherData.advisories?.harvestAdvisory}</p>
                    </div>
                  </div>

                  {weatherData.aiRiskPredictions?.length > 0 && (
                    <div style={{ marginBottom: 18 }}>
                      <h3 style={{ margin: '0 0 10px' }}>{pick('AI Crop Risk Warnings', 'పంట ప్రమాద ముందస్తు హెచ్చరికలు', 'AI फसल जोखिम चेतावनियाँ')}</h3>
                      {weatherData.aiRiskPredictions.map((a, idx) => (
                        <div key={idx} className="card" style={{ background: '#fef2f2', borderColor: '#fecaca', marginBottom: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <strong style={{ color: '#991b1b' }}>{a.title}</strong>
                            <span className="badge badge-amber">{a.severity}</span>
                          </div>
                          <p style={{ margin: '4px 0' }}>{a.message}</p>
                          <div style={{ fontSize: '0.85rem', color: '#7f1d1d' }}>{a.cropRiskNote}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {weatherData.weeklyForecast?.length > 0 && (
                    <div style={{ overflowX: 'auto' }}>
                      <h3>{pick('7-Day Weather Forecast', '7 రోజుల వాతావరణ అంచనా', '7-दिन का मौसम पूर्वानुमान')}</h3>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid var(--border-subtle)', textAlign: 'left' }}>
                            <th style={{ padding: 8 }}>{pick('Date', 'తేదీ', 'तारीख')}</th>
                            <th style={{ padding: 8 }}>{pick('Max / Min °C', 'గరిష్ట / కనిష్ట °C', 'अधिकतम / न्यूनतम °C')}</th>
                            <th style={{ padding: 8 }}>{pick('Rain (mm)', 'వర్షం (మి.మీ)', 'वर्षा (मिमी)')}</th>
                            <th style={{ padding: 8 }}>{pick('Wind (km/h)', 'గాలి (కి.మీ/గం)', 'हवा (किमी/घं)')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {weatherData.weeklyForecast.map((w) => (
                            <tr key={w.date} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                              <td style={{ padding: 8 }}>{w.date}</td>
                              <td style={{ padding: 8 }}>{w.tempMaxC}° / {w.tempMinC}°</td>
                              <td style={{ padding: 8 }}>{w.rainMm} mm</td>
                              <td style={{ padding: 8 }}>{w.windMaxKmh} km/h</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : (
                <div className="alert alert-error">{weatherData.message}</div>
              )}
            </>
          )}
        </div>
      )}

      {/* F: TELUGU / HINDI / ENGLISH VOICE & TEXT AI ASSISTANT */}
      {activeTab === 'CHAT' && (
        <div className="card">
          <h2 style={{ margin: '0 0 8px', fontWeight: 800 }}>
            {pick('Voice & Text Farming Assistant', 'తెలుగు వాయిస్ & చాట్ AI సహాయకుడు', 'आवाज़ और चैट कृषि सहायक')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {pick(
              'Speak or type questions on crop diseases, pests, fertilizers, weather or cultivation.',
              'తెగుళ్లు, పురుగులు, ఎరువులు, వాతావరణం లేదా సాగు గురించి మాట్లాడి లేదా టైప్ చేసి అడగండి.',
              'फसल रोग, कीट, खाद, मौसम या खेती से जुड़े सवाल बोलकर या लिखकर पूछें।'
            )}
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            <button type="button" onClick={startVoiceQuery} className={`btn ${listening ? 'btn-danger' : 'btn-primary'}`} style={{ minHeight: 54 }}>
              {listening ? <MicOff size={22} /> : <Mic size={22} />}
              <span>
                {listening
                  ? pick('Listening... Speak now', 'వింటున్నాను... మాట్లాడండి', 'सुन रहा हूँ... बोलें')
                  : pick('Tap & Speak', 'మాట్లాడి అడగండి', 'बोलकर पूछें')}
              </span>
            </button>
            <select className="input-control" style={{ width: 'auto' }} value={chatProductId} onChange={(e) => setChatProductId(e.target.value)}>
              <option value="">{pick('All Crops', 'అన్ని పంటలు', 'सभी फसलें')}</option>
              {products.map((p) => <option key={p.product_id} value={p.product_id}>{pickName(p.product_name_en, p.product_name_te)}</option>)}
            </select>
          </div>

          <div style={{ maxHeight: 380, overflowY: 'auto', background: '#f8fafc', borderRadius: 12, padding: 14, marginBottom: 14, border: '1px solid var(--border-subtle)' }}>
            {chatHistory.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
                {pick(
                  'Ask a question in Telugu, Hindi, or English — e.g. "How to prevent chilli leaf curl?" or "Today weather irrigation advice"',
                  'తెలుగులో ప్రశ్న అడగండి — ఉదా: "మిర్చి ముడత తెగులు నివారణ ఎలా?" లేదా "ఈ రోజు వాతావరణం"',
                  'अपना सवाल पूछें — उदा: "मिर्च में थ्रिप्स की रोकथाम कैसे करें?"'
                )}
              </div>
            ) : (
              chatHistory.map((m, i) => (
                <div key={m.chat_id || i} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
                    <div style={{ background: 'var(--green-primary)', color: '#fff', padding: '10px 14px', borderRadius: 12, maxWidth: '82%' }}>
                      {m.user_message}
                    </div>
                  </div>
                  <div style={{ background: '#fff', border: '1px solid var(--green-border)', padding: '12px 14px', borderRadius: 12, maxWidth: '90%' }}>
                    <div style={{ whiteSpace: 'pre-line', marginBottom: 8 }}>{m.assistant_response}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => speakText(m.tts_text || m.assistant_response, m.chat_id || i)}
                        className="btn btn-secondary"
                        style={{ minHeight: 36, padding: '4px 10px', fontSize: '0.84rem' }}
                      >
                        <Volume2 size={16} />
                        <span>{speakingId === (m.chat_id || i) ? pick('Speaking...', 'వినిపిస్తోంది...', 'बोल रहा है...') : pick('Play Audio', 'వినండి', 'ऑडियो सुनें')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(m.tts_text || m.assistant_response, m.chat_id || i)}
                        className="btn btn-outline"
                        style={{ minHeight: 36, padding: '4px 10px', fontSize: '0.84rem' }}
                      >
                        <RotateCcw size={15} />
                        <span>{pick('Repeat', 'మళ్ళీ వినండి', 'दोबारा सुनें')}</span>
                      </button>
                    </div>
                    {m.safety_disclaimer && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>{m.safety_disclaimer}</div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              className="input-control"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
              placeholder={pick('Type your farming question here...', 'మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి...', 'यहाँ अपना खेती से जुड़ा सवाल लिखें...')}
            />
            <button type="button" onClick={() => sendChatMessage()} disabled={loading} className="btn btn-primary">
              <Send size={18} />
              <span>{pick('Ask', 'అడగండి', 'पूछें')}</span>
            </button>
          </div>
        </div>
      )}

      {/* G: CONSULT AGRICULTURE EXPERT */}
      {activeTab === 'EXPERT' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <h2 style={{ margin: '0 0 8px', fontWeight: 800 }}>
              {pick('Consult Agricultural Expert', 'వ్యవసాయ నిపుణుడిని సంప్రదించండి', 'कृषि विशेषज्ञ से परामर्श')}
            </h2>
            {consultSuccess && <div className="alert alert-success">{consultSuccess}</div>}

            <form onSubmit={submitConsultation}>
              <div className="grid-2">
                <div className="input-group">
                  <label className="input-label">{pick('Crop', 'పంట', 'फसल')}</label>
                  <select className="input-control" value={consultForm.productId} onChange={(e) => setConsultForm({ ...consultForm, productId: e.target.value })}>
                    {products.map((p) => <option key={p.product_id} value={p.product_id}>{pickName(p.product_name_en, p.product_name_te)}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">{pick('Issue Title', 'సమస్య శీర్షిక', 'समस्या का विषय')} *</label>
                  <input type="text" required className="input-control" value={consultForm.issueTitle} onChange={(e) => setConsultForm({ ...consultForm, issueTitle: e.target.value })} placeholder={pick('e.g., Leaf curling & flower drop', 'ఉదా: ఆకుల ముడత మరియు పూత రాలడం', 'उदा. पत्तियाँ मुड़ना और फूल झड़ना')} />
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Describe Problem & Field Condition', 'సమస్య మరియు పొలం స్థితిని వివరించండి', 'समस्या का विवरण लिखें')} *</label>
                <textarea rows={3} required className="input-control" value={consultForm.issueDescription} onChange={(e) => setConsultForm({ ...consultForm, issueDescription: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">{pick('Upload Crop Photos (up to 3)', 'పంట ఫోటోలు (గరిష్టం 3)', 'फसल की फोटो (अधिकतम 3)')}</label>
                <input type="file" multiple accept="image/*" onChange={(e) => setConsultPhotos(Array.from(e.target.files || []).slice(0, 3))} className="input-control" />
              </div>
              <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
                <Stethoscope size={20} />
                <span>{pick('Submit Request to Expert', 'నిపుణులకు అభ్యర్థన పంపండి', 'विशेषज्ञ को अनुरोध भेजें')}</span>
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 12px' }}>{pick('My Consultation Requests', 'నా నిపుణుల అభ్యర్థనలు', 'मेरे परामर्श अनुरोध')}</h3>
            {consultations.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>{pick('No consultation requests yet.', 'ఇంకా అభ్యర్థనలు లేవు.', 'अभी तक कोई अनुरोध नहीं है।')}</p>
            ) : (
              consultations.map((c) => (
                <div key={c.consultation_id} className="card" style={{ marginBottom: 12, background: 'var(--bg-page)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>#{c.consultation_id} • {c.issue_title}</strong>
                    <span className="badge badge-green">{c.status}</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '0.92rem' }}>{c.issue_description}</p>
                  {c.expert_name && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {pick('Expert', 'నిపుణుడు', 'विशेषज्ञ')}: {c.expert_name} ({c.expert_qualification})
                    </div>
                  )}
                  {c.responses?.map((r) => (
                    <div key={r.response_id} style={{ marginTop: 10, padding: 10, background: '#f0fdf4', borderRadius: 8, border: '1px solid #86efac' }}>
                      <strong><CheckCircle2 size={15} style={{ verticalAlign: 'middle' }} /> {r.responder_name}:</strong>
                      {r.verified_diagnosis && <div><strong>{pick('Diagnosis', 'నిర్ధారణ', 'निदान')}:</strong> {r.verified_diagnosis}</div>}
                      <div><strong>{pick('Treatment Advice', 'చికిత్స సలహా', 'उपचार सलाह')}:</strong> {r.treatment_recommendation}</div>
                      {r.preventive_advice && <div><strong>{pick('Prevention', 'నివారణ', 'रोकथाम')}:</strong> {r.preventive_advice}</div>}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* H: PREVIOUS REPORTS ARCHIVE */}
      {activeTab === 'REPORTS' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px', fontWeight: 800 }}>
            {pick('My Previous Reports & Advisories', 'నా పాత పరీక్ష నివేదికలు & సలహాలు', 'मेरी पिछली रिपोर्ट्स और सलाह')}
          </h2>
          {reports && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h3>{pick('Disease Scans', 'తెగుళ్ల పరీక్షలు', 'रोग जांच')} ({reports.diseaseReports?.length || 0})</h3>
                {reports.diseaseReports?.map((r) => (
                  <div key={r.report_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <strong>#{r.report_id} • {pickName(r.product_name_en, r.product_name_te) || pick('Crop', 'పంట', 'फसल')} — {r.disease_name_en || r.analysis_status}</strong>
                      <span className="badge badge-amber">{r.created_at}</span>
                    </div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{r.symptoms_text}</div>
                  </div>
                ))}
              </div>
              <div>
                <h3>{pick('Pest Scans', 'పురుగుల పరీక్షలు', 'कीट जांच')} ({reports.pestReports?.length || 0})</h3>
                {reports.pestReports?.map((r) => (
                  <div key={r.pest_report_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
                    <strong>#{r.pest_report_id} • {pickName(r.product_name_en, r.product_name_te) || pick('Crop', 'పంట', 'फसल')} — {r.pest_name_en || r.analysis_status}</strong>
                  </div>
                ))}
              </div>
              <div>
                <h3>{pick('Fertilizer Advisories', 'ఎరువుల సలహాలు', 'उर्वरक सलाह')} ({reports.fertilizerAdvisories?.length || 0})</h3>
                {reports.fertilizerAdvisories?.map((f) => (
                  <div key={f.advisory_id} className="card" style={{ marginBottom: 8, padding: 12 }}>
                    <strong>#{f.advisory_id} • {pickName(f.product_name_en, f.product_name_te)} ({f.cultivation_area_acres} {pick('ac', 'ఎకరాలు', 'एकड़')}, {f.crop_stage})</strong>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{f.source_institution}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
