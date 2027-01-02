import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera, Sprout, TrendingUp, CloudRain, ShieldAlert, CheckCircle2,
  Droplets, Wind, Sun, Thermometer, AlertTriangle, Bell, Printer,
  Truck, MapPin, Upload, Sparkles, Calendar, ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  Legend, BarChart, Bar, AreaChart, Area
} from 'recharts';

const DISTRICT_COORDS = {
  Hyderabad: [17.385, 78.4867], Rangareddy: [17.309, 78.329], Warangal: [17.9689, 79.5941],
  Nalgonda: [17.0575, 79.2684], Karimnagar: [18.4386, 79.1288], Nizamabad: [18.6725, 78.0941],
  Khammam: [17.2473, 80.1514], Suryapet: [17.1415, 79.6236], Mahbubnagar: [16.7488, 77.9845],
  Adilabad: [19.6641, 78.532], Medak: [18.0462, 78.2608], Siddipet: [18.1019, 78.852]
};

const DISEASE_LIBRARY = [
  {
    id: 'early-blight', crop: 'Tomato', name: 'Early Blight (Alternaria solani)', severity: 'Moderate', confidence: 88,
    summary: 'Dark brown concentric ring spots appearing first on older lower leaves, gradually causing yellowing and leaf drop.',
    treatment: ['Remove heavily spotted lower leaves and dispose away from the field.', 'Apply copper-based fungicide (Copper Oxychloride 50% WP @ 2.5 g/L) as recommended by your agriculture officer.', 'Avoid overhead sprinkling; switch to root-zone drip irrigation.'],
    prevention: ['Practice 2–3 year crop rotation with non-solanaceous crops.', 'Maintain proper plant spacing for airflow and sunlight.'],
    localRemedy: 'Neem oil spray (3 ml/L + mild soap) every 7 days as an organic preventive option.'
  },
  {
    id: 'powdery-mildew', crop: 'Chilli', name: 'Powdery Mildew', severity: 'Mild', confidence: 84,
    summary: 'White powdery fungal patches on upper leaf surfaces during warm dry days and cool nights.',
    treatment: ['Prune crowded interior shoots to improve airflow.', 'Spray wettable sulphur (2 g/L) during cool evening hours.'],
    prevention: ['Avoid excess nitrogen fertilizer.', 'Choose tolerant hybrid varieties for Rabi/summer seasons.'],
    localRemedy: 'Diluted buttermilk or potassium bicarbonate foliar mist for early low-severity patches.'
  },
  {
    id: 'leaf-spot', crop: 'Cotton', name: 'Cercospora Leaf Spot', severity: 'High', confidence: 76,
    summary: 'Circular grey-brown lesions with darker borders that spread rapidly in humid monsoon conditions.',
    treatment: ['Escalate to a local Agriculture Officer for field confirmation before heavy chemical use.', 'Clear fallen infected debris after harvest.'],
    prevention: ['Treat seeds with Trichoderma viride before sowing.', 'Ensure good field drainage.'],
    localRemedy: 'Pseudomonas fluorescens biocontrol spray at early vegetative stages.'
  }
];

const MANDI_BASELINES = {
  Tomato: { base: 1850, vol: 340 }, Onion: { base: 2450, vol: 290 }, Potato: { base: 1620, vol: 180 },
  Chilli: { base: 14200, vol: 1400 }, Cotton: { base: 6950, vol: 420 }, Paddy: { base: 2320, vol: 130 },
  Wheat: { base: 2420, vol: 140 }, Maize: { base: 2150, vol: 160 }, Jowar: { base: 3180, vol: 210 },
  Bajra: { base: 2620, vol: 180 }, Ragi: { base: 3850, vol: 240 }, Turmeric: { base: 13400, vol: 980 },
  Sugarcane: { base: 340, vol: 25 }, Groundnut: { base: 6250, vol: 380 }, Soybean: { base: 4650, vol: 290 },
  'Red Gram (Tur)': { base: 7450, vol: 520 }, 'Bengal Gram (Chana)': { base: 5650, vol: 320 },
  'Green Gram (Moong)': { base: 8100, vol: 490 }, 'Black Gram (Urad)': { base: 7600, vol: 460 },
  Sunflower: { base: 6100, vol: 350 }, Sesame: { base: 12800, vol: 800 }, Castor: { base: 5900, vol: 310 },
  Brinjal: { base: 1750, vol: 280 }, Okra: { base: 2800, vol: 320 }, Cabbage: { base: 1450, vol: 210 },
  Cauliflower: { base: 2100, vol: 290 }, Carrot: { base: 2650, vol: 260 }, Cucumber: { base: 1550, vol: 220 },
  'Bottle Gourd': { base: 1350, vol: 180 }, 'Bitter Gourd': { base: 3100, vol: 340 },
  Mango: { base: 5200, vol: 650 }, Banana: { base: 2680, vol: 240 }, Guava: { base: 3400, vol: 360 },
  Papaya: { base: 1900, vol: 220 }, Pomegranate: { base: 8900, vol: 720 }, Watermelon: { base: 1400, vol: 190 },
  Muskmelon: { base: 2300, vol: 260 }, Grapes: { base: 5800, vol: 510 }, 'Sweet Orange': { base: 4100, vol: 390 }
};

const MARKETS = [
  { name: 'Bowenpally (Hyderabad)', distKm: 18, adj: 1.06, transportPerQ: 75 },
  { name: 'Enumamula (Warangal)', distKm: 145, adj: 1.09, transportPerQ: 220 },
  { name: 'Nalgonda Mandi', distKm: 98, adj: 0.98, transportPerQ: 165 },
  { name: 'Karimnagar Market', distKm: 165, adj: 1.03, transportPerQ: 245 },
  { name: 'Nizamabad Yard', distKm: 175, adj: 1.01, transportPerQ: 260 },
  { name: 'Khammam Mandi', distKm: 192, adj: 1.05, transportPerQ: 280 }
];

const PLAN_CROPS = {
  Red: { Kharif: ['Cotton', 'Maize', 'Groundnut', 'Red Gram'], Rabi: ['Tomato', 'Chilli', 'Sunflower', 'Groundnut'], Zaid: ['Watermelon', 'Okra', 'Cucumber', 'Muskmelon'] },
  Black: { Kharif: ['Cotton', 'Soybean', 'Maize', 'Turmeric'], Rabi: ['Bengal Gram', 'Chilli', 'Onion', 'Sorghum'], Zaid: ['Sunflower', 'Sesame', 'Okra', 'Bottle Gourd'] },
  Alluvial: { Kharif: ['Paddy', 'Maize', 'Sugarcane', 'Turmeric'], Rabi: ['Tomato', 'Potato', 'Onion', 'Wheat'], Zaid: ['Cucumber', 'Watermelon', 'Leafy Greens', 'Maize'] },
  Loamy: { Kharif: ['Paddy', 'Tomato', 'Turmeric', 'Brinjal'], Rabi: ['Potato', 'Onion', 'Cabbage', 'Carrot'], Zaid: ['Muskmelon', 'Watermelon', 'Bitter Gourd', 'Beans'] },
  Sandy: { Kharif: ['Groundnut', 'Pearl Millet', 'Cowpea', 'Castor'], Rabi: ['Carrot', 'Radish', 'Onion', 'Cluster Bean'], Zaid: ['Watermelon', 'Muskmelon', 'Cucumber', 'Pumpkin'] }
};

const CROP_PROFILES = {
  Tomato: { seedKgPerAcre: 0.15, seedCost: 1800, fertCost: 6200, yieldMin: 95, yieldMax: 135, pricePerQ: 1850, durationWeeks: 16, water: 'Drip every 2–3 days (4–5 L/plant)', fertPlan: ['Basal: 2 bags DAP + 1 bag MOP + 4 tonnes FYM', 'Week 3–4: 1 bag Urea + micronutrients', 'Flowering: 19:19:19 foliar spray @ 5 g/L', 'Fruiting: 0:0:50 Potassium Sulphate + Calcium'] },
  Cotton: { seedKgPerAcre: 1.0, seedCost: 1750, fertCost: 5800, yieldMin: 8, yieldMax: 12, pricePerQ: 6950, durationWeeks: 22, water: 'Every 8–10 days (critical at flowering & boll stage)', fertPlan: ['Basal: 1 bag DAP + 2 tonnes FYM', 'Day 30: 1 bag Urea + Zinc sulphate', 'Day 60: 1 bag Urea + 0.5 bag MOP', 'Day 90: Foliar 13:0:45 for boll filling'] },
  Paddy: { seedKgPerAcre: 20, seedCost: 1600, fertCost: 5400, yieldMin: 22, yieldMax: 30, pricePerQ: 2320, durationWeeks: 18, water: 'Maintain 2–5 cm standing water; drain before harvest', fertPlan: ['Basal: 1.5 bags DAP + 0.5 bag MOP', 'Tillering (Day 25): 1 bag Urea', 'Panicle init (Day 50): 1 bag Urea + 0.5 bag MOP', 'Drain 12 days prior to harvesting'] },
  Chilli: { seedKgPerAcre: 0.25, seedCost: 2600, fertCost: 7500, yieldMin: 14, yieldMax: 22, pricePerQ: 14200, durationWeeks: 20, water: 'Drip every 3 days; avoid waterlogging', fertPlan: ['Basal: 2 bags DAP + 1 bag MOP + Neem cake', 'Day 30: 1 bag Urea + micronutrients', 'Flowering: Boron + Calcium spray', 'Picking stage: 0:0:50 fertigation'] }
};

const getProfile = name => CROP_PROFILES[name] || {
  seedKgPerAcre: 5, seedCost: 2200, fertCost: 4900, yieldMin: 18, yieldMax: 26, pricePerQ: 3200, durationWeeks: 16,
  water: 'Irrigate every 5–7 days depending on soil moisture',
  fertPlan: ['Basal: FYM + recommended NPK dose', 'Vegetative: Balanced Urea top-dress', 'Flowering: Micronutrient foliar spray']
};

const currency = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

function PageHeader({ eyebrow, title, sub, badge, action }) {
  return (
    <div className="pagehead">
      <div>
        <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>{eyebrow}</span>
          {badge && <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 800 }}>{badge}</span>}
        </div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function CropDoctorPage({ api, notifyToast, user }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [cropName, setCropName] = useState('Tomato');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user) return;
    api('/disease/scans').then(x => setHistory(Array.isArray(x) ? x : [])).catch(() => {});
  }, [api, user]);

  const onSelectFile = f => {
    if (!f) return;
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result || ''));
    reader.readAsDataURL(f);
  };

  const runAnalysis = async () => {
    if (!file && !preview) { notifyToast('Upload a leaf photo first (or click Try Sample).', 'error'); return; }
    setBusy(true);
    try {
      await new Promise(r => setTimeout(r, 600));
      const match = DISEASE_LIBRARY.find(d => d.crop.toLowerCase().includes(cropName.toLowerCase())) || DISEASE_LIBRARY[0];
      setResult({ ...match, crop: cropName, mode: 'demo-preview', escalate: match.confidence < 80 });
      notifyToast('Leaf analysis completed (Demo Preview mode)', 'info');
    } finally { setBusy(false); }
  };

  const severityColor = s => s === 'High' ? '#dc2626' : s === 'Mild' ? '#16a34a' : '#d97706';

  return (
    <>
      <PageHeader eyebrow="AI DIAGNOSTICS · PRIORITY 1" badge="AI CROP DOCTOR" title="Plant Disease Detection"
        sub="Upload a clear leaf photo to inspect symptoms, see treatment guidance, and escalate uncertain cases to an agriculture officer."
        action={<Link className="btn outline" to="/officer">Officer Review →</Link>} />
      <div className="twocol">
        <div className="panel">
          <h3><Camera size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Scan a Crop Leaf</h3>
          <label style={{ display: 'block', marginBottom: '12px' }}>Crop
            <select value={cropName} onChange={e => setCropName(e.target.value)}>
              {Object.keys(MANDI_BASELINES).map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '210px', border: '2px dashed #12834d', borderRadius: '14px', background: '#f0fdf4', cursor: 'pointer', padding: '16px', textAlign: 'center' }}>
            <input type="file" accept="image/*" capture="environment" hidden onChange={e => onSelectFile(e.target.files?.[0])} />
            {preview ? <img src={preview} alt="Leaf preview" style={{ maxHeight: '220px', borderRadius: '10px', objectFit: 'cover' }} /> : (
              <><Upload size={34} color="#12834d" /><b style={{ marginTop: '10px', color: '#0f3822' }}>Tap to upload or capture leaf photo</b><small style={{ color: '#4b5563' }}>JPG / PNG · Natural daylight</small></>
            )}
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
            <button className="btn" style={{ flex: 1 }} onClick={runAnalysis} disabled={busy}>
              <Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} />{busy ? 'Scanning…' : 'Analyze with AI Crop Doctor'}
            </button>
            <button type="button" className="btn outline" onClick={() => { setPreview('/data/images/vegetables-real/tomato.jpg'); setCropName('Tomato'); setResult({ ...DISEASE_LIBRARY[0], mode: 'demo-preview', escalate: false }); }}>Try Sample</button>
          </div>
          <div className="notice" style={{ marginTop: '12px', fontSize: '12px' }}>
            <b>Note:</b> Runs in <b>Demo Preview</b> mode until a licensed plant-disease vision API key is configured. Uncertain cases are flagged for Agriculture Officer review.
          </div>
        </div>
        <div className="panel">
          <h3><ShieldAlert size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Diagnosis &amp; Treatment Plan</h3>
          {!result ? (
            <div style={{ padding: '42px 20px', textAlign: 'center', color: '#6b7280' }}>
              <Sprout size={44} color="#16a34a" style={{ opacity: 0.45 }} />
              <p>Upload a leaf image or click <b>Try Sample</b> to view disease detection, confidence score, severity, and treatment steps.</p>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#6b7280' }}>{result.crop.toUpperCase()} · DEMO PREVIEW</div>
                  <h2 style={{ margin: '4px 0', color: '#0f3822' }}>{result.name}</h2>
                </div>
                <span style={{ background: severityColor(result.severity), color: '#fff', padding: '5px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 }}>{result.severity} Severity</span>
              </div>
              <div style={{ margin: '12px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}><span>Model Confidence</span><span>{result.confidence}%</span></div>
                <div style={{ height: '10px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${result.confidence}%`, height: '100%', background: result.confidence >= 80 ? '#12834d' : '#d97706' }} />
                </div>
              </div>
              <p style={{ fontSize: '14px', color: '#374151' }}>{result.summary}</p>
              {result.escalate && (
                <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '10px', padding: '10px 12px', marginBottom: '12px', fontSize: '13px', color: '#92400e' }}>
                  <AlertTriangle size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} /><b>Officer Escalation Recommended</b>
                </div>
              )}
              <h4 style={{ margin: '10px 0 6px' }}>Recommended Treatment</h4>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', lineHeight: 1.6 }}>{result.treatment.map((t, i) => <li key={i}>{t}</li>)}</ul>
              <h4 style={{ margin: '10px 0 6px' }}>Prevention Checklist</h4>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', lineHeight: 1.6 }}>{result.prevention.map((p, i) => <li key={i}>{p}</li>)}</ul>
              <div style={{ marginTop: '12px', padding: '10px 12px', borderRadius: '10px', background: '#ecfdf5', fontSize: '13px', color: '#065f46' }}><b>Organic Remedy:</b> {result.localRemedy}</div>
            </div>
          )}
        </div>
      </div>
      {history.length > 0 && (
        <div className="panel">
          <h3>Saved Scan History ({history.length})</h3>
          <div className="tablewrap"><table><thead><tr><th>Date</th><th>Crop</th><th>Status</th></tr></thead><tbody>
            {history.slice(0, 8).map(s => <tr key={s._id}><td>{new Date(s.createdAt).toLocaleDateString()}</td><td>{s.crop || 'Crop leaf'}</td><td>{s.status || 'Uploaded'}</td></tr>)}
          </tbody></table></div>
        </div>
      )}
    </>
  );
}

export function MandiIntelPage({ api, notifyToast }) {
  const [crop, setCrop] = useState('Tomato');
  const [range, setRange] = useState('30');
  const [targetPrice, setTargetPrice] = useState('');
  const [alerts, setAlerts] = useState(() => { try { return JSON.parse(localStorage.getItem('fp_price_alerts') || '[]'); } catch { return []; } });
  const [liveRows, setLiveRows] = useState([]);

  useEffect(() => { api('/prices').then(r => setLiveRows(Array.isArray(r) ? r : [])).catch(() => {}); }, [api]);

  const base = MANDI_BASELINES[crop] || MANDI_BASELINES.Tomato;
  const trendData = useMemo(() => {
    const days = Number(range);
    const out = [];
    for (let i = days; i >= -7; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const modal = Math.round(base.base + Math.sin((i + crop.length) * 0.42) * base.vol * 0.45 + Math.cos(i * 0.19) * base.vol * 0.25);
      out.push({ day: label, min: Math.round(modal - base.vol * 0.55), modal: i >= 0 ? modal : null, forecast: i <= 0 ? modal + (i < 0 ? Math.abs(i) * Math.round(base.vol * 0.04) : 0) : null, max: Math.round(modal + base.vol * 0.55) });
    }
    return out;
  }, [crop, range, base]);

  const marketCompare = useMemo(() => MARKETS.map(m => {
    const modal = Math.round(base.base * m.adj);
    return { ...m, modal, netPrice: modal - m.transportPerQ };
  }).sort((a, b) => b.netPrice - a.netPrice), [base]);

  const bestMarket = marketCompare[0];
  const todayModal = trendData.find(x => x.modal !== null && x.forecast !== null)?.modal || base.base;

  const saveAlert = e => {
    e.preventDefault();
    const val = Number(targetPrice);
    if (!val || val <= 0) return;
    const next = [{ id: Date.now(), crop, target: val, created: new Date().toLocaleDateString() }, ...alerts].slice(0, 6);
    setAlerts(next); localStorage.setItem('fp_price_alerts', JSON.stringify(next)); setTargetPrice('');
    notifyToast(`Price alert set: ${crop} @ ${currency(val)}/q`);
  };

  return (
    <>
      <PageHeader eyebrow="MARKET INTELLIGENCE · PRIORITY 2" badge="MANDI PREDICTOR" title="Smart Mandi Prices & Forecasts"
        sub="Compare min/max/modal rates across Telangana mandis, factor in transport cost, explore 7/30-day trends, and set target price alerts."
        action={<Link className="btn outline" to="/prices">Raw Price Table →</Link>} />
      <div className="panel" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'end' }}>
        <label style={{ minWidth: '180px' }}>Select Crop
          <select value={crop} onChange={e => setCrop(e.target.value)}>{Object.keys(MANDI_BASELINES).map(c => <option key={c}>{c}</option>)}</select>
        </label>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['7', '30'].map(r => <button key={r} type="button" className={range === r ? 'btn' : 'btn outline'} onClick={() => setRange(r)}>{r}-Day Trend</button>)}
        </div>
        <div style={{ marginLeft: 'auto', fontSize: '12px', color: '#4b5563' }}>{liveRows.length ? `${liveRows.length} live price rows connected` : 'Benchmark mandi estimates'}</div>
      </div>
      <div className="stats">
        <div className="stat"><span>Today's Modal Price</span><b>{currency(todayModal)}</b><small>per quintal ({crop})</small></div>
        <div className="stat"><span>Min / Max Range</span><b>{currency(todayModal * 0.9)} – {currency(todayModal * 1.1)}</b><small>Daily wholesale spread</small></div>
        <div className="stat"><span>Best Net Market</span><b style={{ fontSize: '18px' }}>{bestMarket.name.split(' ')[0]}</b><small>{currency(bestMarket.netPrice)}/q after transport</small></div>
        <div className="stat"><span>Active Alerts</span><b>{alerts.length}</b><small>Target price alerts</small></div>
      </div>
      <div className="panel">
        <h3><TrendingUp size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> {range}-Day History &amp; 7-Day Forecast Band ({crop})</h3>
        <p style={{ fontSize: '12px', color: '#6b7280', marginTop: 0 }}>Forecast shows an estimated uncertainty band, not guaranteed prices.</p>
        <div className="chart" style={{ height: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" minTickGap={18} /><YAxis /><Tooltip /><Legend />
              <Line type="monotone" dataKey="max" name="Max Band" stroke="#94a3b8" strokeDasharray="4 4" dot={false} />
              <Line type="monotone" dataKey="modal" name="Historical Modal" stroke="#12834d" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="forecast" name="7-Day Forecast" stroke="#2563eb" strokeWidth={2.5} strokeDasharray="5 3" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="min" name="Min Band" stroke="#e5a13b" strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="twocol">
        <div className="panel">
          <h3><Truck size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Best-Market Comparison (After Transport)</h3>
          <div className="tablewrap"><table><thead><tr><th>Mandi</th><th>Distance</th><th>Modal</th><th>Transport</th><th>Net ₹/q</th></tr></thead><tbody>
            {marketCompare.map((m, i) => (
              <tr key={m.name} style={i === 0 ? { background: '#ecfdf5', fontWeight: 700 } : undefined}>
                <td>{i === 0 ? '🏆 ' : ''}{m.name}</td><td>{m.distKm} km</td><td>{currency(m.modal)}</td><td>-{currency(m.transportPerQ)}</td><td style={{ color: '#12834d' }}>{currency(m.netPrice)}</td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
        <div className="panel">
          <h3><Bell size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Target Price Alert</h3>
          <form onSubmit={saveAlert} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label>Alert when <b>{crop}</b> reaches (₹ / quintal)
              <input type="number" min="100" required placeholder={`e.g. ${Math.round(todayModal * 1.12)}`} value={targetPrice} onChange={e => setTargetPrice(e.target.value)} />
            </label>
            <button className="btn" type="submit">Create Price Alert</button>
          </form>
          <div style={{ marginTop: '12px' }}>
            {alerts.map(a => <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#f8fafc', borderRadius: '8px', marginBottom: '6px', fontSize: '13px' }}><span><b>{a.crop}</b> → {currency(a.target)}/q</span><small>{a.created}</small></div>)}
          </div>
        </div>
      </div>
    </>
  );
}

export function SmartFarmingPlannerPage({ notifyToast }) {
  const [form, setForm] = useState({ soil: 'Red', acres: '2', season: 'Rabi', water: 'Drip / Borewell', district: 'Hyderabad', budget: '35000' });
  const [selectedCrop, setSelectedCrop] = useState('');
  const acres = Math.max(0.25, Number(form.acres) || 1);
  const budget = Math.max(5000, Number(form.budget) || 25000);
  const recommended = PLAN_CROPS[form.soil]?.[form.season] || PLAN_CROPS.Red.Rabi;
  const activeCrop = selectedCrop && recommended.includes(selectedCrop) ? selectedCrop : recommended[0];
  const prof = getProfile(activeCrop);
  const estSeedCost = Math.round(prof.seedCost * acres);
  const estFertCost = Math.round(prof.fertCost * acres);
  const estTotalCost = Math.round((prof.seedCost + prof.fertCost + 6500) * acres);
  const timeline = [
    { stage: 'Land Prep & Soil Test', week: 'Week 1–2', pct: 100 },
    { stage: 'Sowing / Transplanting', week: 'Week 3', pct: 100 },
    { stage: 'Vegetative Growth & Weeding', week: `Week 4–${Math.round(prof.durationWeeks * 0.45)}`, pct: 75 },
    { stage: 'Flowering & Nutrient Boost', week: `Week ${Math.round(prof.durationWeeks * 0.45) + 1}–${Math.round(prof.durationWeeks * 0.72)}`, pct: 55 },
    { stage: 'Harvest & Market Sale', week: `Week ${prof.durationWeeks - 1}–${prof.durationWeeks}`, pct: 25 }
  ];

  return (
    <>
      <PageHeader eyebrow="SMART PLANNING · PRIORITY 4" badge="AI FARM PLANNER" title="AI-Based Smart Farming Planner"
        sub="Enter your soil type, land size, season, water, and budget to generate a complete 7-part crop, fertilizer, irrigation, and profit plan."
        action={<button className="btn outline" onClick={() => { window.print(); notifyToast('Opened print / save-PDF dialog'); }}><Printer size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} /> Print / PDF</button>} />
      <div className="panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '12px' }}>
        <label>Soil Type<select value={form.soil} onChange={e => { setForm({ ...form, soil: e.target.value }); setSelectedCrop(''); }}>{Object.keys(PLAN_CROPS).map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Land (acres)<input type="number" min="0.25" step="0.25" value={form.acres} onChange={e => setForm({ ...form, acres: e.target.value })} /></label>
        <label>Season<select value={form.season} onChange={e => { setForm({ ...form, season: e.target.value }); setSelectedCrop(''); }}>{['Kharif', 'Rabi', 'Zaid'].map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Water<select value={form.water} onChange={e => setForm({ ...form, water: e.target.value })}>{['Drip / Borewell', 'Canal Irrigation', 'Rainfed Only', 'Tank / Pond'].map(w => <option key={w}>{w}</option>)}</select></label>
        <label>District<select value={form.district} onChange={e => setForm({ ...form, district: e.target.value })}>{Object.keys(DISTRICT_COORDS).map(d => <option key={d}>{d}</option>)}</select></label>
        <label>Budget (₹)<input type="number" min="5000" step="1000" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} /></label>
      </div>
      <div className="panel">
        <h3>1. Suitable Crop Suggestions ({form.soil} Soil · {form.season})</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
          {recommended.map((name, idx) => (
            <button key={name} type="button" onClick={() => setSelectedCrop(name)} style={{ textAlign: 'left', padding: '14px', borderRadius: '12px', border: activeCrop === name ? '2px solid #12834d' : '1px solid #d1d5db', background: activeCrop === name ? '#ecfdf5' : '#fff', cursor: 'pointer' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#12834d' }}>MATCH #{idx + 1} · {96 - idx * 6}% FIT</div>
              <div style={{ fontSize: '17px', fontWeight: 800, color: '#0f3822', marginTop: '4px' }}>{name}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="stats">
        <div className="stat"><span>2. Seed Required</span><b>{(prof.seedKgPerAcre * acres).toFixed(2)} kg</b><small>Est. {currency(estSeedCost)}</small></div>
        <div className="stat"><span>Total Input Cost</span><b>{currency(estTotalCost)}</b><small>{estTotalCost <= budget ? '✅ Within budget' : '⚠️ Above budget'}</small></div>
        <div className="stat"><span>6. Yield Range</span><b>{Math.round(prof.yieldMin * acres)}–{Math.round(prof.yieldMax * acres)} q</b><small>for {acres} acres</small></div>
        <div className="stat"><span>7. Harvest</span><b>{prof.durationWeeks} wks</b><small>{currency(Math.round(prof.yieldMin * acres) * prof.pricePerQ)}–{currency(Math.round(prof.yieldMax * acres) * prof.pricePerQ)}</small></div>
      </div>
      <div className="twocol">
        <div className="panel">
          <h3>3. Fertilizer Schedule ({activeCrop})</h3>
          <ul style={{ paddingLeft: '18px', fontSize: '13.5px', lineHeight: 1.7 }}>{prof.fertPlan.map((step, i) => <li key={i}>{step}</li>)}</ul>
          <h3>4. Irrigation Schedule</h3>
          <div style={{ padding: '12px', borderRadius: '10px', background: '#eff6ff', color: '#1e3a8a', fontSize: '13.5px' }}><Droplets size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} /><b>{form.water}:</b> {prof.water}</div>
        </div>
        <div className="panel">
          <h3>Budget Comparison (₹)</h3>
          <div className="chart" style={{ height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ name: 'Seeds', cost: estSeedCost }, { name: 'Fertilizer', cost: estFertCost }, { name: 'Labour', cost: Math.round(6500 * acres) }, { name: 'Budget', cost: budget }]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="cost" fill="#12834d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="panel">
        <h3><Calendar size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> 5. Crop Growth Timeline ({prof.durationWeeks} Weeks)</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {timeline.map((s, i) => (
            <div key={s.stage}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}><span>{i + 1}. {s.stage}</span><span style={{ color: '#12834d' }}>{s.week}</span></div>
              <div style={{ height: '10px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}><div style={{ width: `${s.pct}%`, height: '100%', background: i % 2 === 0 ? '#12834d' : '#2ea56a' }} /></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function LiveWeatherAlertsPage() {
  const [district, setDistrict] = useState('Hyderabad');
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    let live = true;
    const [lat, lon] = DISTRICT_COORDS[district] || DISTRICT_COORDS.Hyderabad;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`)
      .then(r => r.json())
      .then(d => {
        if (!live || !d?.current) return;
        const daily = (d.daily?.time || []).slice(0, 7).map((dt, i) => ({
          day: new Date(dt).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
          max: Math.round(d.daily.temperature_2m_max[i]), min: Math.round(d.daily.temperature_2m_min[i]),
          rainMm: Number(d.daily.precipitation_sum[i] || 0), rainPct: Number(d.daily.precipitation_probability_max[i] || 0)
        }));
        setWeather({ temp: Math.round(d.current.temperature_2m), humidity: Math.round(d.current.relative_humidity_2m), wind: Math.round(d.current.wind_speed_10m), rain: Number(d.current.precipitation || 0), daily, source: 'Open-Meteo Live' });
      })
      .catch(() => {
        if (!live) return;
        setWeather({ temp: 31, humidity: 64, wind: 12, rain: 0, daily: ['Today', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => ({ day, max: 31 + (i % 3), min: 21 + (i % 2), rainMm: i === 2 ? 12 : 0, rainPct: i === 2 ? 75 : 15 })), source: 'Offline estimate' });
      });
    return () => { live = false; };
  }, [district]);

  return (
    <>
      <PageHeader eyebrow="LIVE WEATHER · PRIORITY 5" badge="OPEN-METEO LIVE" title="Live Weather & Smart Agricultural Alerts"
        sub="Real-time temperature, rainfall forecast, humidity, wind speed, 7-day charts, and actionable field alerts."
        action={<select value={district} onChange={e => setDistrict(e.target.value)}>{Object.keys(DISTRICT_COORDS).map(d => <option key={d}>{d}</option>)}</select>} />
      {weather && (
        <>
          <div className="stats">
            <div className="stat"><span><Thermometer size={14} /> Temperature</span><b>{weather.temp} °C</b><small>{district} · {weather.source}</small></div>
            <div className="stat"><span><Droplets size={14} /> Humidity</span><b>{weather.humidity}%</b><small>{weather.humidity >= 75 ? 'High fungal watch' : 'Normal'}</small></div>
            <div className="stat"><span><Wind size={14} /> Wind</span><b>{weather.wind} km/h</b><small>{weather.wind <= 15 ? 'Good for spraying' : 'Delay spraying'}</small></div>
            <div className="stat"><span><CloudRain size={14} /> Current Rain</span><b>{weather.rain} mm</b><small>7d peak: {Math.max(...weather.daily.map(d => d.rainPct))}%</small></div>
          </div>
          <div className="twocol">
            <div className="panel">
              <h3>7-Day Temperature (°C)</h3>
              <div className="chart" style={{ height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weather.daily}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis /><Tooltip /><Legend />
                    <Area type="monotone" dataKey="max" name="Max °C" stroke="#ea580c" fill="#ffedd5" />
                    <Area type="monotone" dataKey="min" name="Min °C" stroke="#2563eb" fill="#dbeafe" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="panel">
              <h3>7-Day Rain Chance (%)</h3>
              <div className="chart" style={{ height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weather.daily}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis domain={[0, 100]} /><Tooltip />
                    <Bar dataKey="rainPct" name="Rain %" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <div className="panel">
            <h3>7-Day Daily Forecast</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '10px' }}>
              {weather.daily.map(d => (
                <div key={d.day} style={{ padding: '12px', borderRadius: '12px', background: '#f8fafc', textAlign: 'center', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontWeight: 700, fontSize: '13px' }}>{d.day}</div>
                  <div style={{ margin: '6px 0' }}>{d.rainPct >= 50 ? <CloudRain color="#0ea5e9" /> : <Sun color="#eab308" />}</div>
                  <div style={{ fontWeight: 800 }}>{d.max}° / <span style={{ color: '#6b7280', fontWeight: 500 }}>{d.min}°</span></div>
                  <small style={{ color: '#0284c7' }}>🌧 {d.rainPct}%</small>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function FlagshipShowcase() {
  const items = [
    { to: '/crop-doctor', badge: 'Priority 1 · AI', title: 'AI Crop Doctor', desc: 'Scan leaf photos for diseases, severity, treatment & officer escalation.', icon: '🩺' },
    { to: '/mandi-intel', badge: 'Priority 2 · Market', title: 'Smart Mandi Predictor', desc: '7/30-day trends, forecast bands, transport-adjusted best mandi & price alerts.', icon: '📈' },
    { to: '/marketplace', badge: 'Priority 3 · Trade', title: 'Direct Marketplace', desc: 'All 44+ fruits & vegetables, farmer listings, buyer offers, cart & tracking.', icon: '🛒' },
    { to: '/farm-planner', badge: 'Priority 4 · Plan', title: 'AI Farming Planner', desc: 'Soil + land + budget → crops, seeds, NPK schedule, timeline & profit range.', icon: '🗓️' },
    { to: '/weather', badge: 'Priority 5 · Live', title: 'Live Weather Alerts', desc: 'Real-time Open-Meteo forecasts, rain warnings, humidity & spraying windows.', icon: '🌦️' }
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '18px' }}>
      {items.map(it => (
        <Link key={it.to} to={it.to} className="feature" style={{ display: 'flex', flexDirection: 'column', gap: '6px', border: '1px solid #d1fae5', background: 'linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '26px' }}>{it.icon}</span>
            <span style={{ background: '#0f3822', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '999px' }}>{it.badge}</span>
          </div>
          <h3 style={{ margin: '4px 0 0' }}>{it.title}</h3>
          <p style={{ margin: 0, fontSize: '13px', color: '#4b5563', flex: 1 }}>{it.desc}</p>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: '#12834d', marginTop: '4px' }}>Open Page <ArrowRight size={14} /></span>
        </Link>
      ))}
    </div>
  );
}
