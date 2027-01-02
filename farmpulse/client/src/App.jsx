import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Sprout, Home, Leaf, Store, MessageCircle, ClipboardList, Bell, Users,
  LogOut, Menu, Mic, Send, Globe, Camera, Search, CloudRain, Trash2, Download
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import districtsData from './districts.json';
import { App as CapacitorApp } from '@capacitor/app';
import { io } from 'socket.io-client';
import { enqueueMutation, flushMutations, pendingMutations } from './offlineQueue.js';
import translations from './translations.json';
import {
  PrecisionFarmPage, SchemesFinancePage, SupplyChainProPage,
  TraceabilityPage, ServicesHubPage, AdminAnalyticsProPage
} from './NextGenPages.jsx';
import {
  IoTSimulatorPage, JudgeTourPage, SettingsPage
} from './HackathonSuite.jsx';
import {
  CropDoctorPage, MandiIntelPage, SmartFarmingPlannerPage,
  LiveWeatherAlertsPage, FlagshipShowcase
} from './RoadmapPages.jsx';
import {
  SoilAnalyzerPage, VoiceAssistantPage, OfficerMonitorPage, SmartLogisticsPage
} from './FlagshipFeatures.jsx';
import { ProfitCalculatorPage, OfflineFirstPage } from './RoadmapPart2.jsx';
import { SuperAppHome, FloatingBottomNav } from './SuperAppHome.jsx';

const districtOptions = districtsData.map(x => x.name);
const API = String(import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const API_ORIGIN = API.startsWith('http') ? API.replace(/\/api$/, '') : '';
const assetUrl = p => (p && API_ORIGIN && p.startsWith('/') ? `${API_ORIGIN}${p}` : p);
const PUBLIC_FRONTEND_URL = String(import.meta.env.VITE_PUBLIC_URL || window.location.origin).replace(/\/$/, '');

const pages = [
  ['Home', '/', 'home'],
  ['Dashboard', '/dashboard', 'dashboard'],
  ['AI Crop Doctor', '/crop-doctor', 'flagship'],
  ['Smart Mandi Predictor', '/mandi-intel', 'flagship'],
  ['AI Farming Planner', '/farm-planner', 'flagship'],
  ['Live Weather Alerts', '/weather', 'flagship'],
  ['Smart Soil Analyzer', '/soil-analyzer', 'flagship'],
  ['Voice Assistant', '/voice-assistant', 'flagship'],
  ['Officer Monitoring', '/officer-monitoring', 'flagship'],
  ['Smart Logistics Match', '/smart-logistics', 'flagship'],
  ['Profit & Expense Calc', '/profit-calculator', 'flagship'],
  ['Offline-First & Install', '/offline-sync', 'flagship'],
  ['Farm & Soil Management', '/farms', 'farms'],
  ['Crop Management', '/crops', 'crops'],
  ['Smart Crop Suggestion', '/suggest', 'suggest'],
  ['Expense, Sales & Profit/Loss', '/finance', 'finance'],
  ['Market Price Information', '/prices', 'prices'],
  ['Buyer Marketplace', '/marketplace', 'marketplace'],
  ['Farmer-Buyer Interaction', '/interaction', 'interaction'],
  ['Orders', '/orders', 'orders'],
  ['Cart', '/cart', 'cart'],
  ['Order Tracking', '/tracking', 'tracking'],
  ['Cold Storage', '/cold-storage', 'cold-storage'],
  ['Transportation', '/transportation', 'transportation'],
  ['Accounts', '/accounts', 'accounts'],
  ['Emergency & 108', '/emergency', 'emergency'],
  ['Advanced Phase', '/advanced', 'advanced'],
  ['Agricultural Advisories', '/advisories', 'advisories'],
  ['Agricultural Officer Dashboard', '/officer', 'officer'],
  ['Admin Dashboard', '/admin', 'admin'],
  ['Fruits & Vegetables Library', '/catalog', 'catalog'],
  ['Seeds & Fertilizers Library', '/inputs', 'inputs'],
  ['Soil Intelligence', '/soil-library', 'soil-library'],
  ['Booking Reports', '/reports', 'reports'],
  ['District Agriculture Analytics', '/district-analytics', 'district-analytics'],
  ['Dataset & AI Training Centre', '/dataset-lab', 'dataset-lab'],
  ['Company Review Demo', '/review', 'review'],
  ['Release Readiness', '/release-readiness', 'release-readiness'],
  ['Operations Health', '/operations', 'operations'],
  ['AI & Precision Farming', '/precision', 'precision'],
  ['Schemes, Loan Pack & TDS', '/schemes', 'schemes'],
  ['Bulk Auctions & Trucks', '/supply-pro', 'supply-pro'],
  ['QR Traceability', '/trace', 'trace'],
  ['Rentals, Labour & FPO', '/services', 'services'],
  ['Admin Funnel Analytics', '/admin-analytics', 'admin-analytics'],
  ['90s Judge Tour & Impact', '/judge-tour', 'judge-tour'],
  ['Live IoT Simulator', '/iot-simulator', 'iot-simulator'],
  ['Settings', '/settings', 'settings'],
  ['Smart Soil Health Analyzer', '/soil-analyzer', 'soil-analyzer'],
  ['QR Crop Traceability', '/crop-traceability', 'crop-traceability'],
  ['Multilingual Voice Assistant', '/voice-assistant', 'voice-assistant'],
  ['Agricultural Officer Monitoring', '/officer-monitoring', 'officer-monitoring'],
  ['Smart Logistics & Transport Matching', '/smart-logistics', 'smart-logistics'],
  ['1. Land Selection', '/lifecycle/land-selection', 'lifecycle'],
  ['2. Soil Testing', '/lifecycle/soil-testing', 'lifecycle'],
  ['3. Land Preparation', '/lifecycle/land-preparation', 'lifecycle'],
  ['4. Seed Selection', '/lifecycle/seed-selection', 'lifecycle'],
  ['5. Seed Treatment', '/lifecycle/seed-treatment', 'lifecycle'],
  ['6. Sowing / Planting', '/lifecycle/sowing-planting', 'lifecycle'],
  ['7. Germination', '/lifecycle/germination', 'lifecycle'],
  ['8. Seedling Growth', '/lifecycle/seedling-growth', 'lifecycle'],
  ['9. Vegetative Growth', '/lifecycle/vegetative-growth', 'lifecycle'],
  ['10. Irrigation & Nutrients', '/lifecycle/irrigation-nutrients', 'lifecycle'],
  ['11. Weed & Pest Control', '/lifecycle/weed-pest-control', 'lifecycle'],
  ['12. Flowering', '/lifecycle/flowering', 'lifecycle'],
  ['13. Fruit / Grain Formation', '/lifecycle/fruit-grain-formation', 'lifecycle'],
  ['14. Crop Maturity', '/lifecycle/crop-maturity', 'lifecycle'],
  ['15. Harvesting', '/lifecycle/harvesting', 'lifecycle'],
  ['16. Post-Harvest Processing', '/lifecycle/post-harvest-processing', 'lifecycle'],
  ['17. Grading & Packing', '/lifecycle/grading-packing', 'lifecycle'],
  ['18. Storage', '/lifecycle/storage', 'lifecycle'],
  ['19. Transportation', '/lifecycle/transportation', 'lifecycle'],
  ['20. Market / Selling', '/lifecycle/market-selling', 'lifecycle'],
  ['21. Profit Calculation', '/lifecycle/profit-calculation', 'lifecycle'],
  ['22. Next Crop Planning', '/lifecycle/next-crop-planning', 'lifecycle']
];

const lifecycleOrder = pages.filter(([, , key]) => key === 'lifecycle').map(([label, path]) => [label, path]);

const langCodes = {
  English: 'en-IN',
  Telugu: 'te-IN',
  Hindi: 'hi-IN',
  Kannada: 'kn-IN',
  Tamil: 'ta-IN'
};

const langs = {
  English: {
    welcome: 'Welcome to FarmPulse',
    dashboard: 'Dashboard',
    assistant: 'Farm assistant',
    send: 'Send',
    placeholder: 'Ask about crops, soil, irrigation or farming…',
    home: 'Home',
    login: 'Login',
    pagesCap: 'APPLICATION PAGES'
  },
  Telugu: {
    welcome: 'ఫార్మ్‌పల్స్‌కు స్వాగతం',
    dashboard: 'డ్యాష్‌బోర్డ్',
    assistant: 'వ్యవసాయ సహాయకుడు',
    send: 'పంపండి',
    placeholder: 'పంటలు, మట్టి, నీటిపారుదల గురించి అడగండి…',
    home: 'హోమ్',
    login: 'లాగిన్',
    pagesCap: 'అప్లికేషన్ పేజీలు'
  },
  Hindi: {
    welcome: 'फार्मपल्स में आपका स्वागत है',
    dashboard: 'डैशबोर्ड',
    assistant: 'कृषि सहायक',
    send: 'भेजें',
    placeholder: 'फसल, मिट्टी, सिंचाई के बारे में पूछें…',
    home: 'होम',
    login: 'लॉगिन',
    pagesCap: 'एप्लिकेशन पेज'
  },
  Kannada: {
    welcome: 'ಫಾರ್ಮ್‌ಪಲ್ಸ್‌ಗೆ ಸ್ವಾಗತ',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    assistant: 'ಕೃಷಿ ಸಹಾಯಕ',
    send: 'ಕಳುಹಿಸಿ',
    placeholder: 'ಬೆಳೆ, ಮಣ್ಣು, ನೀರಾವರಿ ಬಗ್ಗೆ ಕೇಳಿ…',
    home: 'ಹೋಮ್',
    login: 'ಲಾಗಿನ್',
    pagesCap: 'ಅಪ್ಲಿಕೇಶನ್ ಪುಟಗಳು'
  },
  Tamil: {
    welcome: 'ஃபார்ம்பல்ஸுக்கு வரவேற்கிறோம்',
    dashboard: 'டாஷ்போர்டு',
    assistant: 'விவசாய உதவியாளர்',
    send: 'அனுப்பு',
    placeholder: 'பயிர், மண், நீர்ப்பாசனம் பற்றி கேளுங்கள்…',
    home: 'முகப்பு',
    login: 'உள்நுழைக',
    pagesCap: 'பயன்பாட்டு பக்கங்கள்'
  }
};

const demoAccounts = ['farmer', 'buyer', 'middleman', 'cold_storage', 'officer', 'admin'];

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

function exportCsv(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

async function downloadAuthorizedFile(path, filename) {
  const token = sessionStorage.getItem('fp_token');
  const r = await fetch(API + path, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.message || `Download failed (${r.status})`);
  }
  const blob = await r.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function api(path, opts = {}) {
  const token = sessionStorage.getItem('fp_token');
  const headers = {
    ...(opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...opts.headers
  };
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), opts.timeoutMs || 15000);
  try {
    const r = await fetch(API + path, { ...opts, headers, signal: opts.signal || ctrl.signal });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.message || `Request failed (${r.status})`);
    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Request timed out. Check your connection and try again.');
    const method = String(opts.method || 'GET').toUpperCase();
    if (err instanceof TypeError && method === 'GET' && /^\/(farms|expenses)$/.test(path)) {
      try { return await pendingMutations(path); } catch {}
    }
    if (err instanceof TypeError && method === 'POST' && /^\/(farms|expenses)$/.test(path) && token && opts.body) {
      try {
        const mutation = await enqueueMutation(path, JSON.parse(opts.body));
        return { _id: mutation.id, _offlinePending: true, ...mutation.body };
      } catch {}
    }
    if (err instanceof TypeError) throw new Error('Network unreachable. Check your internet connection.');
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

window.addEventListener('online', () => {
  flushMutations(API, sessionStorage.getItem('fp_token')).then(count => {
    if (count) notifyToast(`${count} offline change${count === 1 ? '' : 's'} synced`, 'success');
  }).catch(() => {});
});

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(err) {
    return { hasError: true, message: err?.message || 'Unexpected UI error' };
  }
  componentDidCatch(err) {
    try {
      fetch(API + '/client-errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: String(err?.message || 'UI crash').slice(0, 200), component: 'ErrorBoundary', source: 'react' })
      }).catch(() => {});
    } catch {}
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary" role="alert">
          <h1>Something went wrong</h1>
          <p>{this.state.message}</p>
          <button className="btn" onClick={() => window.location.reload()}>Reload app</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function OfflineBanner({ lang = 'English' }) {
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  useEffect(() => {
    const onOff = () => setOffline(true);
    const onOn = () => setOffline(false);
    window.addEventListener('offline', onOff);
    window.addEventListener('online', onOn);
    return () => { window.removeEventListener('offline', onOff); window.removeEventListener('online', onOn); };
  }, []);
  if (!offline) return null;
  return <div className="offline-banner" role="alert">{translations[lang]?.offline || translations.English.offline}</div>;
}

function ProtectedImage({ src, alt, className = '', style = {} }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let url = '';
    setFailed(false);
    setBlobUrl('');
    const token = sessionStorage.getItem('fp_token');
    fetch(assetUrl(src), { headers: token ? { Authorization: 'Bearer ' + token } : {} })
      .then(r => { if (!r.ok) throw new Error('Image unavailable'); return r.blob(); })
      .then(b => {
        if (!active) return;
        url = URL.createObjectURL(b);
        setBlobUrl(url);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [src]);
  if (failed) return <div style={{ padding: '14px', fontSize: '11px', color: '#6b7280', background: '#f3f4f6', textAlign: 'center', ...style }}>Preview unavailable</div>;
  if (!blobUrl) return <div style={{ padding: '14px', fontSize: '11px', color: '#6b7280', background: '#f3f4f6', textAlign: 'center', ...style }}>Loading…</div>;
  return <img src={blobUrl} alt={alt} className={className} style={style} loading="lazy" />;
}

function getCartItems() {
  try {
    return JSON.parse(localStorage.getItem('fp_cart') || '[]');
  } catch {
    return [];
  }
}

function addToCartGlobal(name, category, price = 40, listingId = '') {
  try {
    const c = getCartItems();
    const idx = c.findIndex(x => x.name === name);
    if (idx >= 0) { c[idx].qty = (c[idx].qty || 1) + 1; if (listingId) c[idx].listingId = listingId; }
    else c.unshift({ id: Date.now() + Math.random(), listingId, name, category, price, qty: 1 });
    localStorage.setItem('fp_cart', JSON.stringify(c));
    window.dispatchEvent(new Event('fp-cart-updated'));
  } catch {}
}

function notifyToast(message, type = 'success') {
  window.dispatchEvent(new CustomEvent('fp-toast', { detail: { message, type } }));
}

function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  useEffect(() => {
    const handler = e => {
      const id = Date.now() + Math.random();
      const t = { id, message: e.detail.message, type: e.detail.type || 'success' };
      setToasts(prev => [...prev.slice(-3), t]);
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 3200);
    };
    window.addEventListener('fp-toast', handler);
    return () => window.removeEventListener('fp-toast', handler);
  }, []);
  if (!toasts.length) return null;
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.message}</span>
          <button
            style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', fontSize: '15px' }}
            onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
          >×</button>
        </div>
      ))}
    </div>
  );
}

function useCartCount() {
  const [count, setCount] = useState(() => getCartItems().reduce((s, x) => s + (x.qty || 1), 0));
  useEffect(() => {
    const sync = () => setCount(getCartItems().reduce((s, x) => s + (x.qty || 1), 0));
    window.addEventListener('fp-cart-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('fp-cart-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return count;
}

function usePersistedRecords(key) {
  const [records, setRecords] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(records)); } catch {}
  }, [key, records]);
  return [records, setRecords];
}

function useLoad(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    api(path)
      .then(x => { if (live) { setData(x); setError(''); } })
      .catch(e => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [path, reload]);
  return [data, error, () => setReload(x => x + 1)];
}

function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('fp_read_alerts') || '[]'); } catch { return []; }
  });

  const loadAlerts = useCallback(() => {
    const token = sessionStorage.getItem('fp_token');
    if (!token) return;
    api('/alerts/sms').then(rows => {
      if (Array.isArray(rows)) {
        setItems(rows.slice(0, 10).map(r => ({
          id: r._id,
          title: r.eventType === 'cold_storage_breach' ? 'Cold Storage Breach' : (r.order ? `Order #${r.order}` : 'FarmPulse Alert'),
          text: r.message || r.status,
          time: r.createdAt ? new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'
        })));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadAlerts();
    const onLive = e => {
      const ev = e.detail;
      if (!ev) return;
      setItems(prev => [{ id: `live-${Date.now()}`, title: ev.title, text: ev.text, time: 'Just now' }, ...prev.slice(0, 9)]);
    };
    window.addEventListener('fp-live-alert', onLive);
    return () => window.removeEventListener('fp-live-alert', onLive);
  }, [loadAlerts]);

  const markAllRead = () => {
    const next = [...new Set([...readIds, ...items.map(i => i.id)])];
    setReadIds(next);
    localStorage.setItem('fp_read_alerts', JSON.stringify(next));
  };

  const unread = items.filter(x => !readIds.includes(x.id)).length;
  return (
    <div style={{ position: 'relative' }}>
      <button className="iconbtn" onClick={() => { setOpen(!open); if (!open) loadAlerts(); }} title="Notifications" style={{ position: 'relative' }}>
        <Bell size={17} />
        {unread > 0 && (
          <span style={{ position: 'absolute', top: '-4px', right: '-4px', background: '#dc2626', color: '#fff', fontSize: '10px', fontWeight: 700, borderRadius: '999px', padding: '1px 5px' }}>
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: '42px', width: '300px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px', boxShadow: '0 12px 30px rgba(0,0,0,0.12)', padding: '12px', zIndex: 50 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <b>Live Alerts ({items.length})</b>
            <button className="smallbtn" onClick={markAllRead}>Mark all read</button>
          </div>
          {items.length ? items.map(n => {
            const isRead = readIds.includes(n.id);
            return (
              <div key={n.id} style={{ padding: '8px', borderRadius: '8px', marginBottom: '6px', background: isRead ? '#f9fafb' : '#e6f5ed' }}>
                <b style={{ fontSize: '12px' }}>{n.title}</b> <small style={{ opacity: 0.7 }}>· {n.time}</small>
                <div style={{ fontSize: '12px', marginTop: '2px' }}>{n.text}</div>
              </div>
            );
          }) : <div style={{ fontSize: '12px', color: '#6b7280', padding: '8px 0' }}>No alerts yet. Trigger a sensor breach in Live IoT Simulator to see it appear live!</div>}
        </div>
      )}
    </div>
  );
}

function WeatherBanner({ defaultDistrict = 'Hyderabad' }) {
  const [district, setDistrict] = useState(defaultDistrict);
  const [w, setW] = useState(null);
  const coords = {
    Hyderabad: [17.385, 78.4867], Rangareddy: [17.309, 78.329], Warangal: [17.9689, 79.5941],
    Nalgonda: [17.0575, 79.2684], Suryapet: [17.1415, 79.6236], Khammam: [17.2473, 80.1514],
    Nizamabad: [18.6725, 78.0941], Karimnagar: [18.4386, 79.1288], Adilabad: [19.6641, 78.532],
    Mahabubnagar: [16.7488, 77.9845], Medak: [18.0462, 78.2608], Siddipet: [18.1019, 78.852],
    Sangareddy: [17.619, 78.0816]
  };
  useEffect(() => {
    let live = true;
    const [lat, lon] = coords[district] || coords.Hyderabad;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=precipitation_probability_max&timezone=auto`)
      .then(r => r.json())
      .then(d => {
        if (!live || !d?.current) return;
        const temp = Math.round(d.current.temperature_2m);
        const humidity = Math.round(d.current.relative_humidity_2m);
        const wind = Math.round(d.current.wind_speed_10m);
        const rainChance = Math.round(d.daily?.precipitation_probability_max?.[0] || 0);
        const advice = rainChance >= 60
          ? `${district}: Rain likely (${rainChance}%) — pause irrigation & postpone spraying.`
          : temp >= 35
            ? `${district}: High heat (${temp}°C) — drip irrigate early morning & apply mulch.`
            : humidity >= 75
              ? `${district}: High humidity (${humidity}%) — monitor leaves for fungal blight.`
              : `${district}: Good conditions (${temp}°C, low wind ${wind} km/h) — suitable for field work.`;
        setW({ temp, humidity, wind, rainChance, advice, source: 'open-meteo' });
      })
      .catch(() => {
        api('/weather?district=' + encodeURIComponent(district))
          .then(d => live && setW(d))
          .catch(() => {});
      });
    return () => { live = false; };
  }, [district]);

  return (
    <div className="weather-banner">
      <div>
        <div style={{ fontSize: '10px', letterSpacing: '1.2px', opacity: 0.85, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CloudRain size={14} /> LIVE WEATHER &amp; IRRIGATION ADVISORY ({w?.source === 'open-meteo' ? 'Open-Meteo' : 'Estimated'})
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px', flexWrap: 'wrap' }}>
          <select
            value={district}
            onChange={e => setDistrict(e.target.value)}
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '8px', padding: '5px 10px', fontSize: '12px', fontWeight: 700 }}
          >
            {['Hyderabad', 'Rangareddy', 'Warangal', 'Nalgonda', 'Suryapet', 'Khammam', 'Nizamabad', 'Karimnagar', 'Adilabad', 'Mahabubnagar', 'Medak', 'Siddipet', 'Sangareddy'].map(d => (
              <option key={d} value={d} style={{ color: '#0f3822' }}>{d}</option>
            ))}
          </select>
          <span style={{ fontSize: '12px', opacity: 0.95 }}>{w?.advice || 'Loading weather advisory…'}</span>
        </div>
      </div>
      <div className="weather-metrics">
        <div className="weather-metric"><span>Temp</span><b>{w ? `${w.temp}°C` : '—'}</b></div>
        <div className="weather-metric"><span>Humidity</span><b>{w ? `${w.humidity}%` : '—'}</b></div>
        <div className="weather-metric"><span>Rain Prob.</span><b>{w ? `${w.rainChance}%` : '—'}</b></div>
        <div className="weather-metric"><span>Wind</span><b>{w ? `${w.wind} km/h` : '—'}</b></div>
      </div>
    </div>
  );
}

function App() {
  const nav = useNavigate();
  const loc = useLocation();
  const cartCount = useCartCount();
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('fp_user') || 'null'); } catch { return null; }
  });
  const [lang, setLang] = useState(() => localStorage.getItem('fp_lang') || 'English');
  useEffect(() => { if (navigator.onLine) flushMutations(API, sessionStorage.getItem('fp_token')).catch(() => {}); }, []);
  const [toggle, setToggle] = useState(false);
  const [lifecycleOpen, setLifecycleOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [publicConfig, setPublicConfig] = useState(null);
  const [authMode, setAuthMode] = useState(() => loc.pathname === '/register' ? 'register' : loc.pathname === '/forgot-password' ? 'forgot' : loc.pathname === '/reset-password' ? 'reset' : 'login');
  const t = { ...(langs[lang] || langs.English), ...(translations[lang] || translations.English) };

  useEffect(() => {
    if (localStorage.getItem('fp_lite_mode') === '1') document.body.classList.add('lite-mode');
    if (localStorage.getItem('fp_theme') === 'dark') document.body.classList.add('high-contrast-theme');
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const token = sessionStorage.getItem('fp_token');
    if (!token) return undefined;
    const socket = io(API_ORIGIN || window.location.origin, { auth: { token }, transports: ['websocket', 'polling'] });
    socket.on('coldstorage:reading', ev => {
      if (ev?.breached) {
        const text = `Cold-storage breach: ${ev.batchCode} hit ${ev.temperature}°C`;
        notifyToast(`🚨 ${text}`, 'error');
        window.dispatchEvent(new CustomEvent('fp-live-alert', { detail: { title: 'Cold Storage Breach', text } }));
      }
    });
    socket.on('auction:bid', ev => {
      if (ev?.auctionId) {
        const text = `New bid: ₹${ev.currentHighBid}/kg by ${ev.bidderName || 'Buyer'}`;
        notifyToast(text, 'info');
        window.dispatchEvent(new CustomEvent('fp-live-alert', { detail: { title: 'Live Auction Bid', text } }));
      }
    });
    return () => socket.disconnect();
  }, [user]);

  useEffect(() => {
    if (!CapacitorApp?.addListener) return undefined;
    let listener;
    CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      try {
        const link = new URL(url);
        if (link.pathname === '/reset-password' && link.hash.startsWith('#reset=')) {
          const token = link.hash.slice(7);
          window.history.replaceState(null, '', '/reset-password');
          setAuthMode('reset');
          nav('/reset-password', { state: { resetToken: token } });
        }
      } catch {}
    }).then(handle => { listener = handle; });
    return () => { if (listener) listener.remove(); };
  }, [nav]);

  useEffect(() => {
    if (loc.pathname === '/register') setAuthMode('register');
    else if (loc.pathname === '/forgot-password') setAuthMode('forgot');
    else if (loc.pathname === '/reset-password') setAuthMode('reset');
    else if (loc.pathname === '/login') setAuthMode('login');
  }, [loc.pathname]);

  useEffect(() => {
    let live = true;
    const loadHealth = () => api('/health').then(value => { if (live) setHealth(value); }).catch(() => { if (live) setHealth({ status: 'offline', database: 'disconnected', mlApi: 'offline', emailRecovery: 'unavailable' }); });
    loadHealth();
    api('/config/public').then(cfg => { if (live) setPublicConfig(cfg); }).catch(() => {});
    const timer = setInterval(loadHealth, 30000);
    return () => { live = false; clearInterval(timer); };
  }, []);

  const logout = () => {
    try { sessionStorage.clear(); } catch {}
    setUser(null);
    notifyToast('Logged out successfully', 'info');
    nav('/');
  };

  const login = async (data, demoLogin = false) => {
    const x = await api(demoLogin ? '/demo/login' : '/auth/login', { method: 'POST', body: JSON.stringify(data) });
    sessionStorage.setItem('fp_token', x.token);
    sessionStorage.setItem('fp_user', JSON.stringify(x.user));
    setUser(x.user);
    notifyToast(`Welcome back, ${x.user.name}!`);
    nav('/dashboard');
  };

  if (!user && !['/review', '/release-readiness', '/operations', '/crop-traceability', '/trace'].includes(loc.pathname)) {
    return (
      <div className="app">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <OfflineBanner lang={lang} />
        <ToastContainer />
        <header className="top">
          <div className="brand">
            <span className="brandmark"><Sprout /></span>
            <span>FARMPULSE<small>SMART AGRICULTURE PLATFORM</small></span>
          </div>
          <div className="topright">
            <span className="topbar-status" title="API & Database status">
              <span className={`status-dot ${health?.database === 'connected' ? 'ok' : 'warn'}`} />
              DB: {health?.dbMode || (health?.database === 'connected' ? 'ok' : 'connecting')}
            </span>
            <button className={authMode === 'login' ? 'btn' : 'btn outline'} onClick={() => { setAuthMode('login'); nav('/login'); }}>Login</button>
            <button className={authMode === 'register' ? 'btn' : 'btn outline'} onClick={() => { setAuthMode('register'); nav('/register'); }}>Register</button>
          </div>
        </header>
        <main id="main-content" className="main">
          <AuthPage mode={authMode} setMode={setAuthMode} login={login} demoMode={health?.demoMode === true} publicConfig={publicConfig} />
        </main>
        <footer><a href={publicConfig?.privacyUrl || '/privacy.html'}>Privacy</a> · <a href={publicConfig?.supportUrl || '/support.html'}>Support</a> · <a href={publicConfig?.deletionUrl || '/delete-account.html'}>Delete account</a> · <Link to="/review">Company demo</Link></footer>
      <FloatingBottomNav pathname={loc.pathname} cartCount={cartCount} />
      </div>
    );
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <OfflineBanner lang={lang} />
      <ToastContainer />
      <header className="top">
        <Link to="/" className="brand">
          <span className="brandmark"><Sprout /></span>
          <span>FARMPULSE<small>SMART AGRICULTURE PLATFORM</small></span>
        </Link>
        <div className="topright">
          <span className="topbar-status" title="Backend & ML API status">
            <span className={`status-dot ${health?.database === 'connected' ? 'ok' : 'off'}`} />
            {health?.dbMode ? `DB:${health.dbMode}` : 'DB'} · ML:{health?.mlApi === 'connected' ? 'on' : 'off'}
          </span>
          <button
            type="button"
            className="smallbtn"
            title="Toggle Low-Bandwidth 2G Lite Mode"
            onClick={() => {
              const next = !document.body.classList.contains('lite-mode');
              document.body.classList.toggle('lite-mode', next);
              localStorage.setItem('fp_lite_mode', next ? '1' : '0');
              notifyToast(next ? 'Lite Mode enabled (images hidden for 2G)' : 'Standard Mode enabled', 'info');
            }}
          >Lite</button>
          <Globe size={17} />
          <select
            aria-label="Select language"
            value={lang}
            onChange={e => {
              const nextLang = e.target.value;
              setLang(nextLang);
              localStorage.setItem('fp_lang', nextLang);
              if (typeof window.fpApplyGoogleTranslate === 'function') {
                window.fpApplyGoogleTranslate(nextLang);
              }
            }}
          >
            {Object.keys(langs).map(x => <option key={x}>{x}</option>)}
          </select>
          <Link to="/cart" className="cart-pill" title="Open Cart">
            <Store size={15} />
            <span className="cart-label">Cart</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>
          <NotificationsBell />
          {user ? (
            <>
              <span className="userpill">{user.name} · {user.role}</span>
              {health?.emailRecovery === 'unconfigured' && <span className="releaseActionWarning" title="Configure SMTP to enable account recovery">Recovery unavailable</span>}
              <button className="btn outline" onClick={logout} title="Logout"><LogOut size={16} /> Logout</button>
            </>
          ) : (
            <Link className="btn" to="/login">Login</Link>
          )}
          <button className="iconbtn mobile" onClick={() => setToggle(!toggle)} aria-label="Toggle menu"><Menu /></button>
        </div>
      </header>
      <nav className="fp-topstrip" aria-label="All FarmPulse pages">
        {pages.filter(([, , cat]) => cat !== 'lifecycle').map(([name, path]) => (
          <Link key={path} to={path} className={loc.pathname === path ? 'active' : ''}>
            {name}
          </Link>
        ))}
      </nav>
      <div className="shell">
        <aside className={toggle ? 'sidebar show' : 'sidebar'}>
          <div className="sidecap">{t.pagesCap}</div>
          {pages.filter(([, , cat]) => cat !== 'lifecycle').map(([name, path], i) => (
            <Link
              key={path}
              onClick={() => setToggle(false)}
              className={loc.pathname === path ? 'navitem active' : 'navitem'}
              to={path}
            >
              <span className="num">{String(i + 1).padStart(2, '0')}</span>{name}
            </Link>
          ))}
          <button type="button" className="side-group-btn" onClick={() => setLifecycleOpen(v => !v)}>
            <span>22-Stage Lifecycle</span><span>{lifecycleOpen ? '−' : '+'}</span>
          </button>
          {lifecycleOpen && pages.filter(([, , cat]) => cat === 'lifecycle').map(([name, path]) => (
            <Link
              key={path}
              onClick={() => setToggle(false)}
              className={loc.pathname === path ? 'navitem active' : 'navitem'}
              to={path}
            >
              {name}
            </Link>
          ))}
          <div className="sidefoot">FarmPulse · WDMS / EWP<br />SDG 9 &amp; SDG 12</div>
        </aside>
        <main id="main-content" className="main">
          <RoutesView user={user} login={login} logout={logout} setAuthMode={setAuthMode} lang={lang} setLang={setLang} t={t} demoMode={health?.demoMode === true} publicConfig={publicConfig} />
        </main>
      </div>
      <Assistant lang={lang} t={t} />
      <nav className="bottomnav" aria-label="Mobile quick navigation">
        <Link to="/"><Home size={20} /><span>Home</span></Link>
        <Link to="/catalog"><Leaf size={20} /><span>Categories</span></Link>
        <Link to="/orders"><ClipboardList size={20} /><span>Orders</span></Link>
        <Link to="/accounts"><Users size={20} /><span>Account</span></Link>
        <Link to="/cart"><Store size={20} /><span>Cart{cartCount > 0 ? ` (${cartCount})` : ''}</span></Link>
      </nav>
      <footer><a href={publicConfig?.privacyUrl || '/privacy.html'}>Privacy</a> · <a href={publicConfig?.supportUrl || '/support.html'}>Support</a> · <a href={publicConfig?.deletionUrl || '/delete-account.html'}>Delete account</a> · <Link to="/review">Company demo</Link> · Agriculture advice is indicative; verify locally.</footer>
    </div>
  );
}

function CompanyReviewPage({ user, login, demoMode }) {
  const nav = useNavigate();
  const [health, setHealth] = useState(null);
  useEffect(() => { api('/health').then(setHealth).catch(() => setHealth({ status: 'offline', database: 'disconnected', mlApi: 'offline' })); }, []);
  const steps = [
    ['Start with honest status', '/release-readiness', 'Check integrations and release blockers before judging demo screens.'],
    ['Compare stakeholder roles', '/login', 'Use isolated demo accounts only; create role-specific review accounts outside production.'],
    ['Walk through farm workflows', '/dashboard', 'Review farm, crop, soil, finance and indicative suggestions.'],
    ['Review marketplace and operations', '/marketplace', 'Inspect listings, orders, logistics, support and checkout disclosures.'],
    ['Finish privacy and release review', '/release-readiness', 'Check privacy, deletion, support and Play Store readiness items.']
  ];
  const jump = path => nav(path);
  return <>
    <Header eyebrow="STAKEHOLDER WALKTHROUGH" title="Company review demo" sub="A guided walkthrough with seeded sample data, visible service status, and clear demo-only limitations." action={<Link className="btn outline" to="/release-readiness">Release readiness</Link>} />
    <div className="notice demoNotice"><b>Evaluation environment only.</b> Demo role access is for isolated review. Never enter customer, payment, health or sensitive farm data here.</div>
    <div className="stats">
      <Stat label="Environment" value={health?.demoMode ? 'Demo' : 'Non-demo'} sub="Seeded accounts must stay isolated" />
      <Stat label="Database" value={health?.database || 'Checking'} sub={health?.dbMode || 'Connection mode'} />
      <Stat label="Crop model API" value={health?.mlApi || 'Checking'} sub="Predictions are indicative sample output" />
      <Stat label="Payment / SMS / vision" value={`${health?.paymentIntegration || 'Checking'} / ${health?.smsDelivery || 'Checking'}`} sub={`Disease AI: ${health?.diseaseDiagnosis || 'Checking'}`} />
    </div>
    <div className="panel"><h2>Five-step review path</h2><ol className="reviewsteps">{steps.map(([title, path, detail], index) => <li key={title}><b>{index + 1}. {title}</b><p>{detail}</p><button className="btn outline" onClick={() => jump(path)}>Open {path === '/login' ? 'role selection' : title.toLowerCase()} →</button></li>)}</ol></div>
    {demoMode && !user && <div className="panel"><h2>Role-based review access</h2><p>One-click role access is enabled only on the isolated local review instance. Never expose this demo instance to the public internet.</p><div className="demo-roles">{demoAccounts.map(role => <button className="demo-role-btn" key={role} onClick={() => login({ role }, true)}>Review as {role}</button>)}</div></div>}
    <div className="panel"><h2>Integration status</h2><ul><li>Checkout and notification providers activate only when server credentials and webhook settings are configured.</li><li>Vision screening uses the configured provider and escalates low-confidence results to officers.</li><li>Crop model predictions remain indicative and are not agronomic guarantees.</li></ul><p>Use the release-readiness page for unresolved company, privacy, provider, device and store checks.</p></div>
  </>;
}

function OperationsHealthPage({ user }) {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const refresh = useCallback(() => api('/metrics/health').then(h => { setHealth(h); setError(''); }).catch(e => setError(e.message)), []);
  useEffect(() => {
    if (!['officer', 'admin'].includes(user?.role)) return undefined;
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [refresh, user?.role]);
  const check = health?.checks || {};
  if (!['officer', 'admin'].includes(user?.role)) return <div className="notice">Operations health requires an officer or administrator account.</div>;
  return <>
    <Header eyebrow="OPERATIONS" title="Service health and alerts" sub="Database, model, email, error counters, and audit checks refreshed every 30s." action={<button className="btn outline" onClick={refresh}>Refresh checks</button>} />
    {error && <div className="notice">Health data unavailable: {error}</div>}
    <div className="stats">
      <Stat label="Overall service" value={health?.status || 'Checking'} />
      <Stat label="MongoDB" value={check.database?.healthy ? 'Connected' : 'Unavailable'} sub={`Mode: ${check.database?.mode || '—'} · Disconnects: ${check.database?.disconnects ?? 0}`} />
      <Stat label="Crop model" value={check.modelService?.healthy ? 'Connected' : 'Unavailable'} />
      <Stat label="Recovery email" value={check.emailRecovery?.healthy ? 'Healthy' : check.emailRecovery?.configured ? 'Unhealthy' : 'Not configured'} />
      <Stat label="Requests / 5xx" value={health ? `${health.counters?.requestsTotal ?? 0} / ${health.counters?.errors5xx ?? 0}` : '—'} sub={`Client errors: ${health?.counters?.clientErrors ?? 0}`} />
      <Stat label="API uptime / latency" value={health ? `${health.uptimeSeconds}s` : '—'} sub={health ? `${health.responseTimeMs} ms` : ''} />
    </div>
    <div className="panel">
      <h2>Alerts and limitations</h2>
      <p>Error rate: <b>{health?.errorRate || 'Collecting…'}</b></p>
      <p>The optional <code>ALERT_WEBHOOK_URL</code> receives health/error notifications with a 5-minute cooldown; attach a durable APM/uptime monitor for production on-call alerting.</p>
      <p>Payments: {check.payments?.status || 'disabled'} · SMS delivery: {check.smsDelivery?.status || 'not-implemented'} · Disease diagnosis: {check.diseaseDiagnosis?.status || 'not-implemented'}.</p>
    </div>
    {user?.role === 'admin' && (
      <div className="twocol">
        <div className="panel">
          <h3>Recent sanitized errors</h3>
          <DataTable
            heads={['Time', 'Source', 'Code', 'Message']}
            rows={(health?.recentErrors || []).map(e => [new Date(e.at).toLocaleTimeString(), e.source, e.code, e.message])}
          />
        </div>
        <div className="panel">
          <h3>Recent operational audit events</h3>
          <DataTable
            heads={['Time', 'Action', 'Role', 'Outcome']}
            rows={(health?.recentAudit || []).map(a => [new Date(a.createdAt).toLocaleString(), a.action, a.actorRole, a.outcome])}
          />
        </div>
      </div>
    )}
  </>;
}

function ReleaseReadinessPage({ publicConfig }) {
  const checks = [
    ['Company identity and contact', publicConfig?.legalPlaceholdersPresent ? 'BLOCKED: Privacy, deletion and support still contain placeholders.' : 'Configured via environment; confirm legal approval before launch.'],
    ['Production access', 'Demo role login and seeding are restricted to DEMO_MODE=true non-production review instances.'],
    ['API and transport security', 'Configure public HTTPS domain, Caddy TLS, CLIENT_ORIGIN, SMTP, strong JWT_SECRET, and backup schedules.'],
    ['Recovery and monitoring', 'One-time reset tokens, password change, structured logging, /api/health/ready, ErrorBoundary, and alert webhook implemented.'],
    ['Upload inspection & moderation', 'Extension, MIME type, magic-byte validation, ClamAV scanning, auth-only serving, and officer/admin review queue implemented. Production uploads fail closed without scanner configuration.'],
    ['Provider integrations', 'Razorpay/Stripe, Twilio/MSG91/FCM, and licensed plant-vision adapters are connected; provision server secrets and provider webhooks before live traffic.'],
    ['Data safety and privacy', 'Self-service JSON export, account deletion, and retention-purge script implemented. Publish approved Play Console Data Safety disclosures.'],
    ['Android release', 'Release builds require the private company keystore, final application ID, HTTPS API domain, and real primary/backup SPKI certificate pins.'],
    ['App Links', 'Replace assetlinks.json fingerprint and appLinkHost placeholder, publish on HTTPS domain, and verify reset-link opening on real Android devices.'],
    ['Store listing', 'Company must approve audience, content rating, screenshots, support/privacy/deletion links, and Play Console disclosures.'],
    ['Signed package tests', 'Build the signed Android AAB and execute MOBILE_QA_CHECKLIST.md on real devices before staged rollout.'],
    ['Agriculture and emergency claims', 'Validate advice, district information, phone numbers and regulatory requirements with qualified experts.']
  ];
  return <><Header eyebrow="PRE-RELEASE REVIEW" title="Release readiness" sub="A practical review checklist. Checklist completion is not Play Store approval or a security certification." /><div className="notice"><b>Not production approved.</b> Public company contact, approved legal policy, deployed HTTPS domain, SMTP, real-device tests, signing key, and Play Console submission remain company responsibilities.</div><div className="panel"><h2>Release blockers and evidence</h2><div className="releaseChecks">{checks.map(([title, detail]) => <article key={title}><span className="releaseStatus">{detail.startsWith('BLOCKED') ? 'Blocker' : 'Company action'}</span><h3>{title}</h3><p>{detail}</p></article>)}</div><p><a href={publicConfig?.privacyUrl || '/privacy.html'}>Privacy notice</a> · <a href={publicConfig?.deletionUrl || '/delete-account.html'}>Account deletion</a> · <a href={publicConfig?.supportUrl || '/support.html'}>Support</a></p><p>Runbooks: <code>MOBILE_QA_CHECKLIST.md</code>, <code>STORE_RELEASE_PACKET.md</code>, <code>OPERATIONS_RUNBOOK.md</code>, <code>resources/play-release-checklist.csv</code>.</p></div></>;
}

function RoutesView({ user, login, logout, setAuthMode, lang, setLang, t, demoMode, publicConfig }) {
  const path = useLocation().pathname;
  if (path.startsWith('/lifecycle/')) {
    const match = lifecycleOrder.find(([, p]) => p === path);
    if (match) {
      const stageName = match[0].replace(/^\d+\.\s*/, '');
      return <LifecyclePage stage={stageName} />;
    }
  }
  switch (path) {
    case '/': return <HomePage t={t} />;
    case '/crop-doctor': return <CropDoctorPage api={api} notifyToast={notifyToast} user={user} />;
    case '/mandi-intel': return <MandiIntelPage api={api} notifyToast={notifyToast} />;
    case '/farm-planner': return <SmartFarmingPlannerPage notifyToast={notifyToast} />;
    case '/weather': return <LiveWeatherAlertsPage />;
    case '/profit-calculator': return <ProfitCalculatorPage notifyToast={notifyToast} />;
    case '/offline-sync': return <OfflineFirstPage api={api} notifyToast={notifyToast} />;
    case '/review': return <CompanyReviewPage user={user} login={login} demoMode={demoMode} />;
    case '/release-readiness': return <ReleaseReadinessPage publicConfig={publicConfig} />;
    case '/operations': return <OperationsHealthPage user={user} />;
    case '/precision': return <PrecisionFarmPage api={api} notifyToast={notifyToast} />;
    case '/schemes': return <SchemesFinancePage api={api} downloadAuthorizedFile={downloadAuthorizedFile} notifyToast={notifyToast} />;
    case '/supply-pro': return <SupplyChainProPage api={api} notifyToast={notifyToast} />;
    case '/trace': return <TraceabilityPage api={api} notifyToast={notifyToast} />;
    case '/services': return <ServicesHubPage api={api} notifyToast={notifyToast} />;
    case '/admin-analytics': return <AdminAnalyticsProPage user={user} api={api} notifyToast={notifyToast} />;
    case '/judge-tour': return <JudgeTourPage api={api} notifyToast={notifyToast} />;
    case '/iot-simulator': return <IoTSimulatorPage api={api} notifyToast={notifyToast} user={user} />;
    case '/settings': return <SettingsPage lang={lang} setLang={setLang} langs={langs} user={user} notifyToast={notifyToast} api={api} />;
    case '/soil-analyzer': return <SoilAnalyzerPage api={api} notifyToast={notifyToast} />;
    case '/crop-traceability': return <TraceabilityPage api={api} notifyToast={notifyToast} />;
    case '/voice-assistant': return <VoiceAssistantPage api={api} lang={lang} notifyToast={notifyToast} />;
    case '/officer-monitoring': return <OfficerMonitorPage api={api} user={user} notifyToast={notifyToast} />;
    case '/smart-logistics': return <SmartLogisticsPage api={api} user={user} notifyToast={notifyToast} />;
    case '/forgot-password': return <AuthPage mode="forgot" setMode={setAuthMode} login={login} demoMode={demoMode} publicConfig={publicConfig} />;
    case '/reset-password': return <AuthPage mode="reset" setMode={setAuthMode} login={login} demoMode={demoMode} publicConfig={publicConfig} />;
    case '/register': return <AuthPage mode="register" setMode={setAuthMode} login={login} demoMode={demoMode} publicConfig={publicConfig} />;
    case '/login': return <AuthPage mode="login" setMode={setAuthMode} login={login} demoMode={demoMode} publicConfig={publicConfig} />;
    case '/dashboard': return <Dashboard user={user} t={t} />;
    case '/farms': return <FarmPage user={user} />;
    case '/crops': return <CropPage />;
    case '/suggest': return <SuggestPage user={user} />;
    case '/finance': return <FinancePage />;
    case '/prices': return <PricesPage />;
    case '/marketplace': return <MarketPage user={user} />;
    case '/interaction': return <InteractionPage user={user} />;
    case '/orders': return <OrdersPage />;
    case '/cart': return <CartPage />;
    case '/tracking': return <TrackingPage />;
    case '/cold-storage': return <ColdStoragePage user={user} />;
    case '/transportation': return <TransportationPage />;
    case '/accounts': return <AccountsPage user={user} logout={logout} demoMode={demoMode} publicConfig={publicConfig} />;
    case '/emergency': return <EmergencyPage />;
    case '/advanced': return <AdvancedPhasePage />;
    case '/advisories': return <AdvisoriesPage user={user} />;
    case '/officer': return <OfficerPage />;
    case '/admin': return <AdminPage />;
    case '/catalog': return <CatalogPage />;
    case '/inputs': return <InputsPage />;
    case '/soil-library': return <SoilLibraryPage />;
    case '/reports': return <ReportsPage />;
    case '/district-analytics': return <DistrictAnalyticsPage />;
    case '/dataset-lab': return <DatasetLabPage />;
    default: return <HomePage t={t} />;
  }
}

function Header({ eyebrow, title, sub, action }) {
  return (
    <div className="pagehead">
      <div>
        <div className="eyebrow">{eyebrow || 'FARMPULSE WORKSPACE'}</div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

function HomePage({ t }) {
  return (
    <>
      <SuperAppHome t={t} />
      <section className="hero">
        <div className="heroText">
          <span className="tag">FARM SMARTER · GROW BETTER</span>
          <h1>{t.welcome}.<br /><em>Better farming starts here.</em></h1>
          <p>Manage your farm, understand your soil, explore crop guidance and connect directly with buyers — all in one place.</p>
          <div className="actions">
            <Link className="btn" to="/dashboard">Open Dashboard</Link>
            <Link className="btn outline" to="/soil-analyzer">Soil Analyzer</Link>
            <Link className="btn outline" to="/crop-traceability">QR Traceability</Link>
            <Link className="btn outline" to="/voice-assistant">Voice Assistant</Link>
            <Link className="btn outline" to="/officer-monitoring">Officer Monitor</Link>
            <Link className="btn outline" to="/smart-logistics">Smart Logistics</Link>
            <Link className="btn outline" to="/settings">Settings</Link>
          </div>
          <div className="heroStats">
            <span><b>30%</b> Est. water saved</span>
            <span><b>&lt;1 min</b> Breach alerts</span>
            <span><b>33</b> Telangana districts</span>
          </div>
        </div>
        <div className="heroVisual">
          <img src={assetUrl('/data/images/vegetables-real/tomato.jpg')} alt="Fresh tomatoes" />
          <div className="floatcard">
            <Sprout />
            <span><b>Farm insights</b><small>Records, crops &amp; market</small></span>
          </div>
        </div>
      </section>
      <div className="sectionTitle">
        <div>
          <div className="eyebrow">FLAGSHIP FEATURES</div>
          <h2>5 Core Modules — One Connected Ecosystem</h2>
        </div>
      </div>
      <FlagshipShowcase />
      <div className="sectionTitle">
        <div>
          <div className="eyebrow">ONE CONNECTED ECOSYSTEM</div>
          <h2>Everything your farm needs</h2>
        </div>
      </div>
      <div className="featuregrid">
        {[
          ['Smart Soil Health Analyzer', 'Enter verified soil-test values for pH and NPK; see rule-based crop and fertilizer suggestions.', '/soil-analyzer'],
          ['QR Crop Traceability', 'Create a harvest lot, generate a local QR, and let buyers scan its batch history.', '/crop-traceability'],
          ['Multilingual Voice Assistant', 'Ask a farming question by voice or text and hear the answer in your selected language.', '/voice-assistant'],
          ['Agricultural Officer Monitor', 'Review district farmer, crop, market, advisory, complaint and disease-report summaries.', '/officer-monitoring'],
          ['Smart Logistics & Transport', 'Compare farmer transport requests with available return trucks and update shipment status.', '/smart-logistics'],
          ['Farm & soil records', 'Organize farms, soil tests and crop history.', '/farms'],
          ['Smart crop guidance', 'Explore rule-based & ML crop recommendations based on soil and season.', '/suggest'],
          ['Financial clarity', 'Track expenses, sales, profit/loss & export CSV reports.', '/finance'],
          ['Buyer marketplace', 'Publish produce, discover listings and place orders.', '/marketplace']
        ].map(([a, b, c]) => (
          <Link key={c} className="feature" to={c}><Sprout /><h3>{a}</h3><p>{b}</p><span>Explore →</span></Link>
        ))}
      </div>
      <div className="notice">
        <b>Demo notice:</b> Some dashboard values include seeded sample records. Crop suggestions are indicative; the leaf-image workflow stores photos but does not diagnose disease.
      </div>
    </>
  );
}

function AuthPage({ mode, setMode, login, demoMode, publicConfig }) {
  const nav = useNavigate();
  const location = useLocation();
  const registrationOpen = demoMode || publicConfig?.registrationOpen === true;
  const initialResetToken = location.state?.resetToken || (window.location.hash.startsWith('#reset=') ? window.location.hash.slice(7) : '');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'farmer', district: 'Hyderabad', privacyConsent: false, token: initialResetToken });
  const [msg, setMsg] = useState('');
  const [isErr, setIsErr] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (initialResetToken) window.history.replaceState(null, '', window.location.pathname);
  }, [initialResetToken]);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setIsErr(false);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else if (mode === 'forgot') {
        const result = await api('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: form.email }) });
        const preview = result.previewToken ? ` Local review reset token: ${result.previewToken}` : '';
        setMsg((result.message || 'If the address belongs to an active account, recovery instructions will be sent.') + preview);
        setIsErr(false);
      } else if (mode === 'reset') {
        await api('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token: form.token, password: form.password }) });
        setMsg('Password reset. Sign in with your new password.');
        setIsErr(false);
        setTimeout(() => { setMode && setMode('login'); nav('/login'); }, 1500);
      } else {
        await api('/auth/register', { method: 'POST', body: JSON.stringify(form) });
        setMsg('Account created! Redirecting to login…');
        notifyToast('Account created successfully! Please log in.');
        setTimeout(() => { setMode && setMode('login'); nav('/login'); }, 800);
      }
    } catch (err) {
      setIsErr(true);
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async role => {
    setBusy(true);
    setMsg('');
    setIsErr(false);
    try {
      await login({ role }, true);
    } catch (err) {
      setIsErr(true);
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="authwrap">
      <div className="authart">
        <Sprout size={55} />
        <h2>Grow with confidence.</h2>
        <p>One platform for farm records, 22-stage crop lifecycle, cold storage, transportation, live market prices &amp; direct buyer access.</p>
      </div>
      <form className="panel authform" onSubmit={submit}>
        <div className="eyebrow">SECURE ACCOUNT</div>
        <h1>{mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : mode === 'forgot' ? 'Recover your account' : 'Set a new password'}</h1>
        {mode === 'register' && (
          <>
            <label>Full name<input name="name" required value={form.name} onChange={change} /></label>
            <label>Mobile number<input name="phone" inputMode="tel" value={form.phone} onChange={change} /></label>
            <label>Account type
              <select name="role" value={form.role} onChange={change}>
                <option value="farmer">Farmer</option>
                <option value="buyer">Buyer</option>
              </select>
            </label>
            <label>District
              <select name="district" value={form.district} onChange={change}>
                {districtOptions.map(d => <option key={d}>{d}</option>)}
              </select>
            </label>
          </>
        )}
        {mode !== 'reset' && <label>Email address<input name="email" type="email" required value={form.email} onChange={change} /></label>}
        {mode === 'reset' && <label>One-time reset token<input name="token" required minLength={32} autoComplete="one-time-code" value={form.token} onChange={change} /></label>}
        {mode !== 'forgot' && <label>Password<input name="password" type="password" minLength={mode === 'reset' ? 12 : 10} required value={form.password} onChange={change} /></label>}
        {mode === 'register' && registrationOpen && <label className="privacyConsent"><input name="privacyConsent" type="checkbox" required checked={form.privacyConsent} onChange={e => setForm({ ...form, privacyConsent: e.target.checked })} /> I have reviewed the <a href={publicConfig?.privacyUrl || '/privacy.html'} target="_blank" rel="noreferrer">privacy notice</a>{demoMode ? ' draft (local review only)' : ''}.</label>}
        {mode === 'register' && !registrationOpen && <p className="notice">Account registration is closed until the company has approved privacy terms and configured account recovery email.</p>}
        <button className="btn full" disabled={busy || (mode === 'register' && !registrationOpen)}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : mode === 'register' ? 'Register' : mode === 'forgot' ? 'Send recovery instructions' : 'Reset password'}</button>
        {msg && <p className="feedback" style={{ color: isErr ? '#dc2626' : '#16834d' }}>{msg}</p>}
        {mode === 'login' && <div className="auth-switch"><button type="button" onClick={() => { setMode && setMode('forgot'); nav('/forgot-password'); }}>Forgot your password?</button></div>}
        {mode === 'forgot' && <div className="authLegal">A neutral response protects account privacy. Configure a company SMTP service for real reset delivery.</div>}
        {mode === 'reset' && <div className="authLegal">Reset links expire after 30 minutes and may only be used once.</div>}
        {mode === 'login' && demoMode && (
          <div className="demo" role="note">
            <b>Company-review demo accounts only. Do not use for private or production data.</b>
            <br /><span>One-click demo login:</span>
            <div className="demo-roles">
              {demoAccounts.map(role => (
                <button key={role} type="button" className="demo-role-btn" disabled={busy} onClick={() => quickLogin(role)}>
                  Review as {role}
                </button>
              ))}
            </div>
            <div style={{ marginTop: '8px' }}>Local company-review access only. Never expose this demo instance to the public internet or store real data here.</div>
          </div>
        )}
        {mode === 'forgot' && <div className="auth-switch">Enter your account email. If recovery email is unavailable, contact the company support address.</div>}
        {mode === 'reset' && <div className="auth-switch">Reset links are one-time use and expire after 30 minutes. Use the secure token from the recovery email.</div>}
        <p className="authLegal">By using FarmPulse, review the <a href="/privacy.html">Privacy Notice</a> and <a href="/support.html">Support information</a>. Do not enter sensitive information in demo mode.</p>
        <div className="auth-switch">
          {mode === 'login' ? (
            <>New here? <button type="button" onClick={() => { setMode && setMode('register'); nav('/register'); }}>Create an account</button></>
          ) : (
            <>Already have an account? <button type="button" onClick={() => { setMode && setMode('login'); nav('/login'); }}>Sign in</button></>
          )}
        </div>
      </form>
      <p className="authLegal" style={{ textAlign: 'center', marginTop: '12px' }}><Link to="/operations">Service health and monitoring status</Link></p>
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value ?? '—'}</strong>
      {sub && <small>{sub}</small>}
    </div>
  );
}

function DataTable({ heads, rows }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>{heads.map((x, i) => <th key={x + '-' + i}>{x}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => <td key={ci}>{cell}</td>)}
            </tr>
          )) : (
            <tr><td colSpan={heads.length} className="empty">No records yet. Add a record to see it here.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function FormPanel({ title, fields, onSubmit, button = 'Save record' }) {
  const initialValues = () => Object.fromEntries(fields.map(f => [f.name, f.options ? f.options[0] : '']));
  const [values, setValues] = useState(initialValues);
  const [message, setMessage] = useState('');
  const [isErr, setIsErr] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setMessage('');
    setIsErr(false);
    try {
      await onSubmit(values);
      setValues(initialValues());
      setMessage('Saved successfully.');
      notifyToast('Record saved successfully.');
    } catch (err) {
      setIsErr(true);
      setMessage(err.message);
      notifyToast(err.message, 'error');
    }
  };

  return (
    <form className="panel formpanel" onSubmit={submit}>
      <h3>{title}</h3>
      <div className="formgrid">
        {fields.map(f => (
          <label key={f.name}>
            {f.label}
            {f.options ? (
              <select
                required={f.required !== false}
                value={values[f.name] ?? f.options[0]}
                onChange={e => setValues({ ...values, [f.name]: e.target.value })}
              >
                {f.options.map(o => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input
                required={f.required !== false}
                type={f.type || 'text'}
                step={f.step}
                placeholder={f.placeholder || ''}
                value={values[f.name] ?? ''}
                onChange={e => setValues({ ...values, [f.name]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>
      <button className="btn">{button}</button>
      {message && <small className="feedback" style={{ marginLeft: '10px', color: isErr ? '#dc2626' : '#16834d' }}>{message}</small>}
    </form>
  );
}

function Dashboard({ user, t }) {
  const [data] = useLoad('/dashboard');
  const [vegs, setVegs] = useState([]);
  const [fruits, setFruits] = useState([]);

  useEffect(() => {
  api('/catalog/vegetables').then(x => setVegs(x || [])).catch(() => {});
  api('/catalog/fruits').then(x => setFruits(x || [])).catch(() => {});
  }, []);

  const addItem = (name, cat, price) => {
    addToCartGlobal(name, cat, price);
    notifyToast(`Added ${name} to cart!`);
  };

  return (
    <>
      <Header
        eyebrow="FARMPULSE WORKSPACE"
        title={t.dashboard}
        sub={user ? `Good day, ${user.name}. Here is your live platform overview.` : 'Unified overview for all stakeholders.'}
      />
      <WeatherBanner defaultDistrict={user?.district || 'Hyderabad'} />
      <div className="actions" style={{ flexWrap: 'wrap', marginBottom: 14 }}>
        <Link className="btn outline" to="/soil-analyzer">Soil Analyzer</Link>
        <Link className="btn outline" to="/crop-traceability">QR Traceability</Link>
        <Link className="btn outline" to="/voice-assistant">Voice Assistant</Link>
        <Link className="btn outline" to="/officer-monitoring">Officer Monitor</Link>
        <Link className="btn outline" to="/smart-logistics">Smart Logistics</Link>
        <Link className="btn outline" to="/settings">Settings</Link>
      </div>
      <div className="stats">
        <Stat label="Farms" value={data?.farms ?? 0} sub={`${Number(data?.farmAreaAcres || 0).toLocaleString()} acres · ${data?.crops ?? 0} crops`} />
        <Stat label="Crop Lifecycle" value={data?.lifecycleCount ?? 0} sub="Saved records for this account" />
        <Stat label="Cold-Storage Batches" value={data?.coldStorage ?? 0} sub={`Shared stock register · ${Number(data?.coldStorageQuantityKg || 0).toLocaleString()} kg`} />
        <Stat label="Shipments Tracked" value={data?.shipments ?? 0} sub="Across recorded operations" />
        <Stat label="Farm Expenses" value={money(data?.expenseTotal)} sub={`Sales ${money(data?.revenue)} · Profit ${money(data?.profit)}`} />
        <Stat label="Platform Orders" value={data?.platformOrders ?? 0} sub={`Your orders ${data?.orders ?? 0} · Active ${data?.activeOrders ?? 0}`} />
      </div>
      <div className="panel">
        <Header eyebrow="FARM RECORDS" title="Your farms" sub="Live registered farms and their location, area, and irrigation values." action={<Link className="btn outline" to="/farms">Manage farms</Link>} />
        <DataTable heads={['Farm', 'Location', 'District', 'Area', 'Irrigation']} rows={(data?.farmRecords || []).map(farm => [farm.name, farm.location, farm.district, `${Number(farm.areaAcres || 0).toLocaleString()} acres`, farm.irrigation || 'Not specified'])} />
        <h3>Expense records</h3>
        <DataTable heads={['Crop', 'Category', 'Amount', 'Date']} rows={(data?.expenses || []).map(expense => [expense.crop, expense.category, money(expense.amount), expense.date ? new Date(expense.date).toLocaleDateString() : 'Not dated'])} />
        <h3>Sales records</h3>
        <DataTable heads={['Crop', 'Quantity', 'Price per kg', 'Total value', 'Date']} rows={(data?.sales || []).map(sale => [sale.crop, `${Number(sale.quantityKg || 0).toLocaleString()} kg`, money(sale.pricePerKg), money(sale.total), sale.date ? new Date(sale.date).toLocaleDateString() : 'Not dated'])} />
        <small>Totals and rows come from this account's saved database records.</small>
      </div>
      <div className="panel">
        <Header eyebrow="LIVE INVENTORY VALUES" title="Cold-storage batches" sub="Current saved stock, quantity, chamber temperature, and operator values from the shared storage register." action={<Link className="btn outline" to="/cold-storage">Manage cold storage</Link>} />
        <div className="stats">
          <Stat label="Recorded batches" value={data?.coldStorage ?? 0} />
          <Stat label="Tracked quantity" value={`${Number(data?.coldStorageQuantityKg || 0).toLocaleString()} kg`} />
          <Stat label="Tracked shipments" value={data?.shipments ?? 0} />
          <Stat label="Open listings" value={data?.listings ?? 0} />
        </div>
        <DataTable heads={['Produce', 'Batch', 'Quantity', 'Temperature', 'Chamber', 'Operator role']} rows={(data?.coldStorageBatches || []).map(batch => [batch.produce, batch.batch, `${Number(batch.quantity || 0).toLocaleString()} kg`, `${batch.temperature} °C`, batch.chamber || 'Not assigned', batch.owner?.role || 'Storage operator'])} />
        <small>These are recorded inventory values, not live sensor readings.</small>
        <h3 style={{ marginTop: '20px' }}>Tracked shipments</h3>
        <DataTable heads={['Batch', 'Vehicle', 'Route', 'Status', 'Operator role']} rows={(data?.shipmentRecords || []).map(item => [item.batch, item.vehicle, `${item.from} → ${item.to}`, item.status, item.owner?.role || 'Logistics operator'])} />
        <h3 style={{ marginTop: '20px' }}>Demo alert activity</h3>
        <p>{data?.smsAlerts ?? 0} alert records for this account. These are stored locally; no SMS or push alert is sent.</p>
      </div>
      <div className="sectionTitle">
        <div><div className="eyebrow">STAKEHOLDER PORTALS</div><h2>Quick Access by Role</h2></div>
      </div>
      <div className="featuregrid">
        {[
          ['AI Crop Doctor', 'Scan leaf photos for disease detection & officer escalation.', '/crop-doctor'],
          ['Smart Mandi Predictor', '7/30-day trends, forecast bands & best mandi after transport.', '/mandi-intel'],
          ['AI Farming Planner', 'Soil + land + budget to crop, NPK, irrigation & profit plan.', '/farm-planner'],
          ['Live Weather Alerts', 'Open-Meteo forecasts, rain warnings & spraying windows.', '/weather'],
          ['Farmer Portal', 'Manage farms, soil tests, crops & finances.', '/farms'],
          ['Buyer Marketplace', 'Browse produce, publish listings & place orders.', '/marketplace'],
          ['Middleman & Chat', 'Coordinate supply with live multi-role chat.', '/interaction'],
          ['Officer Dashboard', 'Publish advisories & view district reach.', '/officer'],
          ['Cold Storage', 'Manage batches, chambers & temperatures.', '/cold-storage'],
          ['Transportation', 'Schedule vehicles & monitor routes.', '/transportation'],
          ['Orders & Fulfillment', 'Review orders & update statuses.', '/orders'],
          ['Live Order Tracking', '6-stage timeline, GPS map & SMS alerts.', '/tracking']
        ].map(([a, b, c]) => (
          <Link className="feature" key={a} to={c}><Sprout /><h3>{a}</h3><p>{b}</p><span>Open →</span></Link>
        ))}
      </div>
      <div className="panel">
        <h3>Featured Vegetables (Real Dataset Images)</h3>
        <div className="cataloggrid">
          {vegs.map(x => (
            <article className="catalogcard" key={x.id || x.name}>
              <img src={assetUrl('/data/' + x.image)} alt={x.name} style={{ objectFit: 'cover' }} loading="lazy" />
              <div>
                <b>{x.name}</b>
                <small>₹40 / kg · Fresh</small>
                <button className="btn" style={{ marginTop: '6px', width: '100%' }} onClick={() => addItem(x.name, 'Vegetable', 40)}>Add to Cart</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="panel">
        <h3>Featured Fruits (Real Fruits-360 Images)</h3>
        <div className="cataloggrid">
          {fruits.map(x => (
            <article className="catalogcard" key={x.id || x.name}>
              <img src={assetUrl('/data/' + x.image)} alt={x.name} style={{ objectFit: 'cover' }} loading="lazy" />
              <div>
                <b>{x.name}</b>
                <small>₹90 / kg · Fresh</small>
                <button className="btn" style={{ marginTop: '6px', width: '100%' }} onClick={() => addItem(x.name, 'Fruit', 90)}>Add to Cart</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="twocol">
        <div className="panel">
          <h3>Monthly farm activity</h3>
          {(data?.monthly || []).some(m => m.expense || m.revenue) ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="expense" name="Expenses (₹)" fill="#e5a13b" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="revenue" name="Sales (₹)" fill="#12834d" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="notice">
              No expense or sale activity is recorded for this account yet. <Link to="/farms"><b>Add a farm</b></Link> or <Link to="/finance"><b>record an expense / sale</b></Link> to populate the graph.
            </div>
          )}
        </div>
        <div className="panel">
          <h3>Stakeholder &amp; financial breakdown</h3>
          {(() => {
            const pieItems = [
              { name: 'Farms', value: Number(data?.farms) || 0, color: '#12834d' },
              { name: 'Crops', value: Number(data?.crops) || 0, color: '#2ea56a' },
              { name: 'Cold Storage', value: Number(data?.coldStorage) || 0, color: '#0ea5e9' },
              { name: 'Shipments', value: Number(data?.shipments) || 0, color: '#6366f1' },
              { name: 'Listings', value: Number(data?.listings) || 0, color: '#e5a13b' },
              { name: 'Active Orders', value: Number(data?.platformOrders) || 0, color: '#ef4444' }
            ].filter(x => x.value > 0);
            return pieItems.length ? (
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieItems} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={42} paddingAngle={3} label>
                      {pieItems.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="notice">
                No platform activity recorded in MongoDB Atlas yet. Create farms, crops, cold-storage batches, or listings to see the pie chart.
              </div>
            );
          })()}
        </div>
      </div>
      <div className="panel">
        <h3>Crop-wise profit and loss</h3>
        <DataTable
          heads={['Crop', 'Expense', 'Revenue', 'Profit / Loss']}
          rows={(data?.cropSummary || []).map(x => [x.crop, money(x.expense), money(x.revenue), money(x.profit)])}
        />
      </div>
    </>
  );
}

function FarmPage() {
  const [data, , reload] = useLoad('/farms');
  const [soils, , reloadSoil] = useLoad('/soils');

  const delFarm = async id => {
    try { await api('/farms/' + id, { method: 'DELETE' }); reload(); notifyToast('Farm deleted'); }
    catch (e) { notifyToast(e.message, 'error'); }
  };
  const delSoil = async id => {
    try { await api('/soils/' + id, { method: 'DELETE' }); reloadSoil(); notifyToast('Soil test deleted'); }
    catch (e) { notifyToast(e.message, 'error'); }
  };

  return (
    <>
      <Header title="Farm & soil management" sub="Create farm records and track soil health readings." />
      <div className="twocol">
        <FormPanel
          title="Add a farm"
          fields={[
            { name: 'name', label: 'Farm name' },
            { name: 'location', label: 'Village / Mandal' },
            { name: 'district', label: 'District', options: districtOptions },
            { name: 'areaAcres', label: 'Area (acres)', type: 'number', step: '0.1' },
            { name: 'irrigation', label: 'Irrigation', options: ['Rainfed', 'Canal', 'Borewell', 'Drip', 'Sprinkler'] }
          ]}
          onSubmit={async v => {
            await api('/farms', { method: 'POST', body: JSON.stringify({ ...v, areaAcres: Number(v.areaAcres) }) });
            reload();
          }}
        />
        <FormPanel
          title="Add soil test"
          fields={[
            { name: 'ph', label: 'Soil pH', type: 'number', step: '0.1' },
            { name: 'nitrogen', label: 'Nitrogen (kg/ha)', type: 'number' },
            { name: 'phosphorus', label: 'Phosphorus (kg/ha)', type: 'number' },
            { name: 'potassium', label: 'Potassium (kg/ha)', type: 'number' },
            { name: 'testedOn', label: 'Test date', type: 'date' }
          ]}
          onSubmit={async v => {
            const f = data?.[0];
            await api('/soils', { method: 'POST', body: JSON.stringify({ ...v, farm: f?._id, ph: +v.ph, nitrogen: +v.nitrogen, phosphorus: +v.phosphorus, potassium: +v.potassium }) });
            reloadSoil();
          }}
        />
      </div>
      <div className="panel">
        <h3>Your farms</h3>
        <DataTable
          heads={['Farm', 'Location', 'District', 'Area (acres)', 'Irrigation', 'Action']}
          rows={(data || []).map(x => [
            x.name, x.location, x.district, x.areaAcres, x.irrigation,
            <button key={x._id} className="smallbtn danger" onClick={() => delFarm(x._id)}><Trash2 size={12} /></button>
          ])}
        />
      </div>
      <div className="panel">
        <h3>Soil test records</h3>
        <DataTable
          heads={['pH', 'N', 'P', 'K', 'Tested on', 'Action']}
          rows={(soils || []).map(x => [
            x.ph, x.nitrogen, x.phosphorus, x.potassium,
            x.testedOn ? new Date(x.testedOn).toLocaleDateString() : '—',
            <button key={x._id} className="smallbtn danger" onClick={() => delSoil(x._id)}><Trash2 size={12} /></button>
          ])}
        />
      </div>
    </>
  );
}

function GenericCatalogPage({ title, category }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  useEffect(() => { fetch('/data/' + category + '.json').then(r => r.json()).then(setItems).catch(() => {}); }, [category]);
  const filtered = items.filter(x => x.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Header title={title} sub="Explore the built-in agriculture reference catalog." />
      <div className="toolbar">
        <div className="search"><Search /><input placeholder="Search catalog…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <span>{filtered.length} records</span>
      </div>
      <div className="cataloggrid">
        {filtered.map(x => (
          <div key={x.id || x.name} className="catalogcard">
            <img src={assetUrl('/data/' + x.image)} alt={x.name} loading="lazy" />
            <div><b>{x.name}</b><small>{x.description}</small></div>
          </div>
        ))}
      </div>
    </>
  );
}

function CropPage() {
  const [data, , reload] = useLoad('/crops');
  const [farms] = useLoad('/farms');
  const [seedCatalog, setSeedCatalog] = useState([]);
  const [form, setForm] = useState({ name: 'Rice', season: 'Kharif', areaAcres: 1, status: 'Growing' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/data/seeds.json').then(r => r.json()).then(list => {
      setSeedCatalog(list);
      if (list.length) setForm(f => ({ ...f, name: list[0].name }));
    }).catch(() => {});
  }, []);

  const save = async e => {
    e.preventDefault();
    try {
      await api('/crops', { method: 'POST', body: JSON.stringify({ ...form, areaAcres: +form.areaAcres, farm: farms?.[0]?._id }) });
      setMsg('Crop record saved.');
      notifyToast('Crop record added!');
      reload();
    } catch (err) {
      setMsg(err.message);
      notifyToast(err.message, 'error');
    }
  };
  const remove = async id => {
    try { await api('/crops/' + id, { method: 'DELETE' }); reload(); notifyToast('Crop deleted'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <Header title="Crop management" sub="Record crops by farm, season, area and current status. Browse the real seed catalog below." />
      <form className="panel" onSubmit={save}>
        <h3>Add crop record</h3>
        <div className="formgrid">
          <label>Crop / seed name
            <select value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}>
              {seedCatalog.map(x => <option key={x.id || x.name}>{x.name}</option>)}
              <option>Rice</option><option>Tomato</option><option>Maize</option><option>Cotton</option><option>Chilli</option>
            </select>
          </label>
          <label>Season
            <select value={form.season} onChange={e => setForm({ ...form, season: e.target.value })}>
              <option>Kharif</option><option>Rabi</option><option>Summer</option>
            </select>
          </label>
          <label>Area (acres)<input type="number" step="0.1" value={form.areaAcres} onChange={e => setForm({ ...form, areaAcres: e.target.value })} /></label>
          <label>Status
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option>Growing</option><option>Harvested</option><option>Planned</option>
            </select>
          </label>
        </div>
        <button className="btn">Add crop</button>
        {msg && <p className="feedback">{msg}</p>}
      </form>
      <div className="panel">
        <h3>Your crop records</h3>
        <DataTable
          heads={['Crop', 'Season', 'Area (acres)', 'Status', 'Action']}
          rows={(data || []).map(x => [
            x.name, x.season, x.areaAcres, x.status,
            <button key={x._id} className="smallbtn danger" onClick={() => remove(x._id)}>Delete</button>
          ])}
        />
      </div>
      <GenericCatalogPage title="Seed reference catalog" category="seeds" />
    </>
  );
}

const soilGuide = {
  'Loamy soil': { crops: 'Chilli, Tomato, Cotton, Maize', seeds: 'Teja Chilli / Arka Vikas Tomato', fertilizer: 'NPK 19:19:19 + Vermicompost (split dose)', watering: 'Every 4–5 days (drip recommended)', stage: 'Harvest ready in 90–120 days', outcome: 'Chilli ~12–15 quintals/acre', coldWait: 'Store within 1–2 days after harvest at 8–10 °C', coldPrice: '₹1.50 / kg / month', buyerRate: '₹160 – ₹210 / kg (dry chilli)', benefits: 'Balanced drainage & aeration; high export demand', estCost: 42000, estRev: 192000 },
  'Black / Clayey soil': { crops: 'Cotton, Chilli, Soybean, Rice', seeds: 'BT Cotton / Guntur Sannam Chilli', fertilizer: 'DAP basal + Urea + Potash top-dress', watering: 'Every 6–8 days (avoid waterlogging)', stage: 'Harvest ready in 110–150 days', outcome: 'Chilli ~14 quintals/acre', coldWait: 'Dry 2–3 days, then store at 7–10 °C', coldPrice: '₹1.60 / kg / month', buyerRate: '₹155 – ₹200 / kg', benefits: 'High moisture retention; strong nutrient holding', estCost: 45000, estRev: 185000 },
  'Alluvial soil': { crops: 'Rice, Wheat, Potato, Tomato', seeds: 'BPT 5204 Rice / Kufri Jyoti Potato', fertilizer: 'Zinc Sulphate + NPK balanced dose', watering: 'Every 3–5 days (critical at flowering)', stage: 'Harvest ready in 95–130 days', outcome: 'Potato ~80–100 quintals/acre', coldWait: 'Store within 2–3 days at 2–4 °C', coldPrice: '₹1.40 / kg / month', buyerRate: '₹18 – ₹28 / kg (potato)', benefits: 'Very fertile river silt; ideal for high-yield staples', estCost: 38000, estRev: 145000 },
  'Sandy loam': { crops: 'Groundnut, Carrot, Onion, Watermelon', seeds: 'TAG-24 Groundnut / Pusa Kesar Carrot', fertilizer: 'Gypsum + Organic compost + Boron', watering: 'Every 3–4 days (light frequent irrigation)', stage: 'Harvest ready in 80–110 days', outcome: 'Carrot ~65–80 quintals/acre', coldWait: 'Pre-cool within 24 hrs; store at 0–2 °C', coldPrice: '₹1.80 / kg / month', buyerRate: '₹25 – ₹40 / kg (carrot)', benefits: 'Easy root growth & fast warm-up in spring', estCost: 32000, estRev: 128000 },
  'Laterite soil': { crops: 'Cashew, Coconut, Pepper, Turmeric', seeds: 'Salem Turmeric / Vengurla Cashew', fertilizer: 'Lime (if acidic) + FYM + Rock Phosphate', watering: 'Every 5–7 days (mulching advised)', stage: 'Harvest ready in 180–240 days', outcome: 'Turmeric ~20–25 quintals/acre', coldWait: 'Cure/boil & dry 7 days before storage', coldPrice: '₹1.50 / kg / month', buyerRate: '₹95 – ₹135 / kg (dry turmeric)', benefits: 'High iron content; great for plantation crops', estCost: 48000, estRev: 165000 },
  'Sandy soil': { crops: 'Millet, Watermelon, Groundnut, Dates', seeds: 'Sugar Baby Watermelon / Pearl Millet', fertilizer: 'Heavy FYM + Slow-release nitrogen', watering: 'Every 2–3 days (drip essential)', stage: 'Harvest ready in 75–95 days', outcome: 'Watermelon ~120 quintals/acre', coldWait: 'Store within 1 day at 10–15 °C', coldPrice: '₹1.70 / kg / month', buyerRate: '₹12 – ₹22 / kg', benefits: 'Fast drainage; minimal root-rot risk', estCost: 28000, estRev: 112000 }
};

function SuggestPage({ user }) {
  const [soil, setSoil] = useState('Loamy soil');
  const [form, setForm] = useState({ ph: 6.5, nitrogen: 60, phosphorus: 40, potassium: 35, rainfall: 100, season: 'Kharif', water: 'Medium' });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const g = soilGuide[soil];

  const run = async () => {
    setBusy(true);
    try {
      const data = await api('/suggest', { method: 'POST', body: JSON.stringify(form) });
      setResult(data);
      notifyToast(data.mlSource === 'fastapi-random-forest' ? 'Rule-based + ML predictions ready!' : 'Rule-based recommendations ready');
    } catch (e) {
      notifyToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header title="Smart Crop & Soil-to-Profit Advisor" sub="Complete guide from soil type, seeds & fertilizers to cold-storage, ML predictions and profit/loss." />
      <WeatherBanner defaultDistrict={user?.district || 'Hyderabad'} />
      <div className="panel">
        <h3>1. Choose Your Soil Type</h3>
        <div className="toolbar">
          <select value={soil} onChange={e => setSoil(e.target.value)}>
            {Object.keys(soilGuide).map(s => <option key={s}>{s}</option>)}
          </select>
          <span className="tag">Estimated Profit: {money(g.estRev - g.estCost)} / acre</span>
        </div>
        <div className="featuregrid">
          <div className="feature"><Sprout /><h3>Best Crops</h3><p>{g.crops}</p></div>
          <div className="feature"><Leaf /><h3>Seeds</h3><p>{g.seeds}</p></div>
          <div className="feature"><Sprout /><h3>Fertilizers</h3><p>{g.fertilizer}</p></div>
          <div className="feature"><Sprout /><h3>Watering Updates</h3><p>{g.watering}</p></div>
          <div className="feature"><Sprout /><h3>Field Stage &amp; Outcome</h3><p>{g.stage}. {g.outcome}</p></div>
          <div className="feature"><Sprout /><h3>Cold Storage Wait &amp; Price</h3><p>{g.coldWait}. Rate: <b>{g.coldPrice}</b></p></div>
          <div className="feature"><Store /><h3>Buyer Rate (per kg)</h3><p>{g.buyerRate}</p></div>
          <div className="feature"><Sprout /><h3>Benefits &amp; Profit/Loss</h3><p>{g.benefits}<br />Cost: {money(g.estCost)} · Rev: {money(g.estRev)} · <b>Profit: {money(g.estRev - g.estCost)}</b></p></div>
        </div>
      </div>
      <div className="panel">
        <h3>2. Soil Parameter Scoring &amp; RandomForest ML Prediction</h3>
        <div className="formgrid">
          <label>Soil pH<input type="number" step="0.1" value={form.ph} onChange={e => setForm({ ...form, ph: +e.target.value })} /></label>
          <label>Nitrogen (N)<input type="number" value={form.nitrogen} onChange={e => setForm({ ...form, nitrogen: +e.target.value })} /></label>
          <label>Phosphorus (P)<input type="number" value={form.phosphorus} onChange={e => setForm({ ...form, phosphorus: +e.target.value })} /></label>
          <label>Potassium (K)<input type="number" value={form.potassium} onChange={e => setForm({ ...form, potassium: +e.target.value })} /></label>
          <label>Rainfall (mm)<input type="number" value={form.rainfall} onChange={e => setForm({ ...form, rainfall: +e.target.value })} /></label>
          <label>Season
            <select value={form.season} onChange={e => setForm({ ...form, season: e.target.value })}>
              <option>Kharif</option><option>Rabi</option><option>Summer</option>
            </select>
          </label>
          <label>Water availability
            <select value={form.water} onChange={e => setForm({ ...form, water: e.target.value })}>
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
          </label>
        </div>
        <button className="btn" disabled={busy} onClick={run}>{busy ? 'Analyzing…' : 'Get recommendations'}</button>
      </div>
      {result && (
        <>
          <div className="panel">
            <h3>Rule-based Top Crop Matches</h3>
            <div className="suggestgrid">
              {result.suggestions.map(x => (
                <div className="panel" key={x.crop} style={{ margin: 0 }}>
                  <div className="score">{x.score}<small>/100</small></div>
                  <h3>{x.crop}</h3>
                  {x.reasons.map(r => <p className="reason" key={r}>✓ {r}</p>)}
                </div>
              ))}
            </div>
          </div>
          {result.mlRecommendations && (
            <div className="panel">
              <h3>FastAPI RandomForest ML Model Predictions</h3>
              <div className="featuregrid">
                {result.mlRecommendations.map(m => (
                  <div className="feature" key={m.crop}>
                    <h3>{m.crop}</h3>
                    <div className="score">{m.confidence}<small>% confidence</small></div>
                    <div className="ml-bar-wrap"><div className="ml-bar" style={{ width: `${Math.min(100, m.confidence)}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="notice">
            <b>ML Engine:</b> {result.mlSource === 'fastapi-random-forest' ? 'Connected to FastAPI RandomForest model.' : 'ML microservice offline — showing rule-based engine.'} {result.disclaimer}
          </div>
        </>
      )}
    </>
  );
}

function FinancePage() {
  const [data, , reload] = useLoad('/dashboard');
  const [expenses, , reloadE] = useLoad('/expenses');
  const [sales, , reloadS] = useLoad('/sales');

  const delExpense = async id => {
    try { await api('/expenses/' + id, { method: 'DELETE' }); reloadE(); reload(); notifyToast('Expense deleted'); }
    catch (e) { notifyToast(e.message, 'error'); }
  };
  const delSale = async id => {
    try { await api('/sales/' + id, { method: 'DELETE' }); reloadS(); reload(); notifyToast('Sale deleted'); }
    catch (e) { notifyToast(e.message, 'error'); }
  };
  const downloadCsv = () => {
    const rows = [
      ...(expenses || []).map(x => ['Expense', x.category, -x.amount, x.date ? new Date(x.date).toLocaleDateString() : '', x.note || '']),
      ...(sales || []).map(x => ['Sale', `${x.quantityKg} kg @ ₹${x.pricePerKg}`, x.quantityKg * x.pricePerKg, x.date ? new Date(x.date).toLocaleDateString() : '', x.buyerName || ''])
    ];
    exportCsv('farmpulse-finance-report.csv', ['Type', 'Details', 'Amount (INR)', 'Date', 'Party / Note'], rows);
    notifyToast('Exported CSV report!');
  };

  return (
    <>
      <Header
        title="Expense, sales & profit/loss"
        sub="Enter financial records, monitor your farm performance, and export CSV reports."
        action={<button className="btn outline" onClick={downloadCsv}><Download size={15} /> Export CSV</button>}
      />
      <div className="stats">
        <Stat label="Total expenses" value={money(data?.expenseTotal)} />
        <Stat label="Total revenue" value={money(data?.revenue)} />
        <Stat label="Net profit / loss" value={money(data?.profit)} />
      </div>
      <div className="twocol">
        <FormPanel
          title="Record an expense"
          fields={[
            { name: 'category', label: 'Category', options: ['Seeds', 'Fertilizer', 'Labour', 'Irrigation', 'Equipment', 'Transport', 'Other'] },
            { name: 'amount', label: 'Amount (₹)', type: 'number' },
            { name: 'date', label: 'Date', type: 'date' },
            { name: 'note', label: 'Notes', required: false }
          ]}
          onSubmit={async v => {
            await api('/expenses', { method: 'POST', body: JSON.stringify({ ...v, amount: +v.amount }) });
            reloadE();
            reload();
          }}
        />
        <FormPanel
          title="Record a sale"
          fields={[
            { name: 'quantityKg', label: 'Quantity (kg)', type: 'number' },
            { name: 'pricePerKg', label: 'Price per kg (₹)', type: 'number' },
            { name: 'buyerName', label: 'Buyer name' },
            { name: 'date', label: 'Sale date', type: 'date' }
          ]}
          onSubmit={async v => {
            await api('/sales', { method: 'POST', body: JSON.stringify({ ...v, quantityKg: +v.quantityKg, pricePerKg: +v.pricePerKg }) });
            reloadS();
            reload();
          }}
        />
      </div>
      <div className="panel">
        <h3>Expense history</h3>
        <DataTable
          heads={['Category', 'Amount', 'Date', 'Note', 'Action']}
          rows={(expenses || []).map(x => [
            x.category, money(x.amount), x.date ? new Date(x.date).toLocaleDateString() : '—', x.note || '—',
            <button key={x._id} className="smallbtn danger" onClick={() => delExpense(x._id)}>Delete</button>
          ])}
        />
      </div>
      <div className="panel">
        <h3>Sales history</h3>
        <DataTable
          heads={['Quantity (kg)', 'Price/kg', 'Buyer', 'Revenue', 'Action']}
          rows={(sales || []).map(x => [
            x.quantityKg, money(x.pricePerKg), x.buyerName, money((x.quantityKg || 0) * (x.pricePerKg || 0)),
            <button key={x._id} className="smallbtn danger" onClick={() => delSale(x._id)}>Delete</button>
          ])}
        />
      </div>
    </>
  );
}

function PricesPage() {
  const [prices, setPrices] = useState([]);
  const [dist, setDist] = useState('Hyderabad');
  const [crop, setCrop] = useState('Tomato');
  const [liveMode, setLiveMode] = useState(false);
  const [note, setNote] = useState('');
  const [comparison, setComparison] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [alertForm, setAlertForm] = useState({ crop: 'Tomato', district: 'Hyderabad', direction: 'above', targetPrice: 2500, phone: '' });

  const loadAlerts = useCallback(() => api('/price-alerts').then(setAlerts).catch(() => {}), []);
  useEffect(() => { loadAlerts(); }, [loadAlerts]);

  useEffect(() => {
    if (liveMode) {
      api('/market/live-prices')
        .then(r => { setPrices(r.records || []); setNote(`Source: ${r.source}${r.note ? ' — ' + r.note : ''}`); })
        .catch(() => {});
    } else {
      const params = new URLSearchParams();
      if (dist !== 'All') params.set('district', dist);
      if (crop !== 'All') params.set('crop', crop);
      api('/market/prices?' + params.toString())
        .then(d => { setPrices(d || []); setNote(''); })
        .catch(() => {});
      if (dist !== 'All' && crop !== 'All') {
        api(`/market/comparison?crop=${encodeURIComponent(crop)}&district=${encodeURIComponent(dist)}`)
          .then(setComparison).catch(() => setComparison(null));
      } else {
        setComparison(null);
      }
    }
  }, [dist, crop, liveMode]);

  const syncMandi = async () => {
    try {
      const res = await api('/market/sync', { method: 'POST' });
      notifyToast(`Synced ${res.synced ?? 0} Agmarknet records (${res.source || 'done'}).`);
    } catch (e) { notifyToast(e.message, 'error'); }
  };

  const addAlert = async e => {
    e.preventDefault();
    try {
      await api('/price-alerts', { method: 'POST', body: JSON.stringify({ ...alertForm, targetPrice: Number(alertForm.targetPrice) }) });
      notifyToast('Price alert saved!');
      loadAlerts();
    } catch (err) { notifyToast(err.message, 'error'); }
  };

  const chartData = useMemo(() => {
    const byMonth = new Map();
    for (const x of prices) {
      const dt = x.date ? new Date(x.date) : null;
      const key = dt ? dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) : (x.arrival_date || 'N/A');
      const val = Number(x.pricePerQuintal ?? x.modal_price ?? 0);
      if (!val) continue;
      if (!byMonth.has(key)) byMonth.set(key, { label: key, sum: 0, count: 0 });
      const b = byMonth.get(key);
      b.sum += val;
      b.count += 1;
    }
    return [...byMonth.values()].map(b => ({ month: b.label, pricePerQuintal: Math.round(b.sum / b.count) }));
  }, [prices]);

  return (
    <>
      <Header
        title="Market price information"
        sub="Browse all 33 Telangana districts, compare 7-day trends, sync Agmarknet, and set price alerts."
        action={
          <div className="actions">
            <button className="btn outline" onClick={syncMandi}>Sync Agmarknet</button>
            <button className={liveMode ? 'btn' : 'btn outline'} onClick={() => setLiveMode(!liveMode)}>
              {liveMode ? 'Showing Live Feed (Switch to Local)' : 'Try Live Agmarknet API'}
            </button>
          </div>
        }
      />
      {note && <div className="notice">{note}</div>}
      {!liveMode && (
        <div className="toolbar">
          <label className="inlinefilter" style={{ margin: 0 }}>District
            <select value={dist} onChange={e => setDist(e.target.value)}>
              <option>All</option>
              {districtOptions.map(d => <option key={d}>{d}</option>)}
            </select>
          </label>
          <label className="inlinefilter" style={{ margin: 0 }}>Crop
            <select value={crop} onChange={e => setCrop(e.target.value)}>
              <option>All</option>
              {['Tomato', 'Rice', 'Maize', 'Onion', 'Chilli', 'Cotton'].map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <span className="tag">{prices.length} records</span>
        </div>
      )}
      {comparison?.latest && (
        <div className="stats">
          <Stat label="Latest Modal Price" value={money(comparison.latest.pricePerQuintal)} sub={`${comparison.crop} · ${comparison.district}`} />
          <Stat label="7-Day Baseline" value={comparison.sevenDayAverage ? money(comparison.sevenDayAverage) : '—'} />
          <Stat label="Trend vs 7-Day" value={comparison.changePct !== null ? `${comparison.changePct > 0 ? '+' : ''}${comparison.changePct}%` : '—'} />
        </div>
      )}
      <div className="panel">
        <h3>Average market price trend (₹ per quintal)</h3>
        <div className="chart tall">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="pricePerQuintal" stroke="#12834d" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="twocol">
        <form className="panel" onSubmit={addAlert}>
          <h3>Price-Drop / Surge Alert</h3>
          <div className="formgrid">
            <label>Crop<select value={alertForm.crop} onChange={e => setAlertForm({ ...alertForm, crop: e.target.value })}>{['Tomato', 'Rice', 'Maize', 'Onion', 'Chilli', 'Cotton'].map(c => <option key={c}>{c}</option>)}</select></label>
            <label>District<select value={alertForm.district} onChange={e => setAlertForm({ ...alertForm, district: e.target.value })}>{districtOptions.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>Notify when<select value={alertForm.direction} onChange={e => setAlertForm({ ...alertForm, direction: e.target.value })}><option value="above">Above target</option><option value="below">Below target</option></select></label>
            <label>Target (₹/quintal)<input type="number" required value={alertForm.targetPrice} onChange={e => setAlertForm({ ...alertForm, targetPrice: e.target.value })} /></label>
          </div>
          <button className="btn">Save Price Alert</button>
        </form>
        <div className="panel">
          <h3>Active Price Alerts</h3>
          <DataTable
            heads={['Crop', 'District', 'Condition', 'Target']}
            rows={alerts.map(a => [a.crop, a.district, a.direction, money(a.targetPrice)])}
          />
        </div>
      </div>
      <div className="panel">
        <h3>Available price records</h3>
        <DataTable
          heads={['Crop', 'Market', 'District', 'Date', '₹ / quintal']}
          rows={prices.slice(0, 100).map(x => [
            x.crop || x.commodity || '—',
            x.market || '—',
            x.district || '—',
            x.date ? new Date(x.date).toLocaleDateString() : (x.arrival_date || '—'),
            money(x.pricePerQuintal ?? x.modal_price ?? 0)
          ])}
        />
      </div>
    </>
  );
}

function MarketPage({ user }) {
  const [data, setData] = useState([]);
  const [q, setQ] = useState('');
  const [qty, setQty] = useState({});
  const [showAdd, setShowAdd] = useState(false);

  const loadListings = useCallback(() => {
    api('/listings').then(setData).catch(e => notifyToast(e.message, 'error'));
  }, []);
  useEffect(() => { loadListings(); }, [loadListings]);

  const order = async x => {
    try {
      await api('/orders', { method: 'POST', body: JSON.stringify({ listing: x._id, quantityKg: +(qty[x._id] || 1), message: 'Order from FarmPulse' }) });
      notifyToast(`Order placed for ${x.cropName}!`);
    } catch (e) {
      notifyToast(e.message, 'error');
    }
  };

  const delListing = async id => {
    try {
      await api('/listings/' + id, { method: 'DELETE' });
      loadListings();
      notifyToast('Listing removed');
    } catch (e) {
      notifyToast(e.message, 'error');
    }
  };

  const canPost = user?.role === 'farmer' || user?.role === 'admin';

  return (
    <>
      <Header
        title="Buyer marketplace"
        sub="Search fresh produce listings published by farmers, add to cart, or place direct orders."
        action={canPost && <button className="btn" onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Close Form' : '+ Publish Listing'}</button>}
      />
      {showAdd && canPost && (
        <FormPanel
          title="Publish fresh produce listing"
          fields={[
            { name: 'cropName', label: 'Produce name', placeholder: 'e.g. Organic Tomatoes' },
            { name: 'quantityKg', label: 'Available quantity (kg)', type: 'number' },
            { name: 'pricePerKg', label: 'Price per kg (₹)', type: 'number' },
            { name: 'location', label: 'Village / Mandi', placeholder: 'Chevella' },
            { name: 'district', label: 'District', options: districtOptions },
            { name: 'description', label: 'Short description', required: false }
          ]}
          onSubmit={async v => {
            await api('/listings', { method: 'POST', body: JSON.stringify({ ...v, quantityKg: +v.quantityKg, pricePerKg: +v.pricePerKg }) });
            setShowAdd(false);
            loadListings();
          }}
        />
      )}
      <div className="toolbar">
        <div className="search"><Search /><input placeholder="Search produce…" value={q} onChange={e => setQ(e.target.value)} /></div>
        <span>{data.length} open listings</span>
      </div>
      <div className="marketgrid">
        {data.filter(x => x.cropName?.toLowerCase().includes(q.toLowerCase())).map(x => (
          <div key={x._id} className="panel product">
            <img src={assetUrl('/data/images/vegetables-real/tomato.jpg')} alt={x.cropName} style={{ objectFit: 'cover' }} />
            <div style={{ flex: 1 }}>
              <h3>{x.cropName}</h3>
              <b>{money(x.pricePerKg)} / kg</b>
              <p>{x.quantityKg} kg available · {x.district}</p>
              <small>Farmer: {x.owner?.name || 'Farm owner'}{x.owner?.verifiedBadge ? ' · Verified' : ''}{x.owner?.ratingCount ? ` · ${Number(x.owner.ratingAvg).toFixed(1)}★ (${x.owner.ratingCount})` : ''}</small>
              <div className="orderrow" style={{ flexWrap: 'wrap' }}>
                <input type="number" min="1" max={x.quantityKg} value={qty[x._id] || 1} onChange={e => setQty({ ...qty, [x._id]: e.target.value })} />
                <button className="btn" onClick={() => order(x)}>Place order</button>
                <button className="btn outline" onClick={() => { addToCartGlobal(x.cropName, 'Marketplace', x.pricePerKg, x._id); notifyToast(`Added ${x.cropName} to cart!`); }}>+ Cart</button>
                {(user?.role === 'admin' || x.owner?._id === user?.id) && (
                  <button className="smallbtn danger" onClick={() => delListing(x._id)}>Delete</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function InteractionPage({ user }) {
  const currentUserId = String(user?.id || user?._id || '');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [scans, setScans] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [role, setRole] = useState(user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Farmer');
  const [sender, setSender] = useState(user?.name || 'Farmer');
  const [text, setText] = useState('');
  const [listings, setListings] = useState([]);
  const [dealListing, setDealListing] = useState('');
  const [dealRoom, setDealRoom] = useState('');
  const [socket, setSocket] = useState(null);
  const [offer, setOffer] = useState({ quantityKg: '', pricePerKg: '' });
  const [offers, setOffers] = useState([]);
  const loadOffers = useCallback(() => api('/offers').then(setOffers).catch(() => {}), []);

  const loadChat = useCallback(() => api('/chat?room=' + encodeURIComponent(dealRoom || 'general')).then(setMsgs).catch(() => {}), [dealRoom]);
  const loadScans = useCallback(() => api('/disease/scans').then(setScans).catch(() => {}), []);

  useEffect(() => {
    loadChat();
    loadScans();
    loadOffers();
    api('/listings').then(setListings).catch(() => {});
  }, [loadChat, loadScans, loadOffers]);

  useEffect(() => {
    if (!dealRoom) return;
    const client = io(API_ORIGIN || window.location.origin, { auth: { token: sessionStorage.getItem('fp_token') } });
    client.emit('deal:join', dealRoom, response => { if (response?.error) notifyToast(response.error, 'error'); });
    client.on('deal:message', message => setMsgs(current => current.some(x => x._id === message._id) ? current : [...current, message]));
    setSocket(client);
    return () => { client.disconnect(); setSocket(null); };
  }, [dealRoom]);

  const openDeal = async () => {
    if (!dealListing) return;
    try { const room = await api(`/deals/${dealListing}/room`, { method: 'POST', body: '{}' }); setDealRoom(room.room); }
    catch (error) { notifyToast(error.message, 'error'); }
  };

  const sendChat = async e => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      if (dealRoom && socket?.connected) {
        await new Promise((resolve, reject) => socket.emit('deal:message', { room: dealRoom, text }, result => result?.error ? reject(new Error(result.error)) : resolve()));
      } else {
        await api('/chat', { method: 'POST', body: JSON.stringify({ text, room: dealRoom || 'general' }) });
      }
      setText('');
      if (!dealRoom) loadChat();
    } catch (err) {
      notifyToast(err.message, 'error');
    }
  };

  const submit = async e => {
    e.preventDefault();
    if (!image) { setError('Please select an image first.'); return; }
    const fd = new FormData();
    fd.append('image', image);
    setBusy(true);
    setError('');
    try {
      const res = await api('/disease/scan', { method: 'POST', body: fd });
      setResult(res);
      loadScans();
      notifyToast('Image uploaded successfully!');
    } catch (err) {
      setError(err.message);
      notifyToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header title="Farmer–buyer interaction & live chat" sub="Shared deal rooms, offers, and plant image screening with officer escalation when the model is unavailable or uncertain." />
      <div className="twocol">
        <form className="panel" onSubmit={submit}>
          <Camera />
          <h3>Upload a crop / leaf image</h3>
          <p>JPG, PNG or WEBP · Maximum 8 MB</p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={e => {
              const f = e.target.files?.[0];
              if (!f) return;
              setImage(f);
              setPreview(URL.createObjectURL(f));
            }}
          />
          {preview && <img className="preview" src={preview} alt="Preview" />}
          <div style={{ marginTop: '10px' }}>
            <button className="btn" disabled={busy}>{busy ? 'Uploading…' : 'Screen leaf image and route for review'}</button>
          </div>
          {error && <p className="feedback" style={{ color: '#dc2626' }}>{error}</p>}
          {result && (
            <div className="notice">
              <b>Upload received.</b>
              <p>{result.message}</p>
              {result.nextSteps?.map(x => <p key={x}>• {x}</p>)}
            </div>
          )}
          {scans.length > 0 && (
            <div style={{ marginTop: '14px' }}>
              <b style={{ fontSize: '12px' }}>Uploaded Photos ({scans.length})</b>
              <div className="scan-grid">
                {scans.slice(0, 6).map(s => (
                  <div key={s._id} className="scan-card">
                    <ProtectedImage src={s.imageUrl} alt={s.originalName} style={{ width: '100%', height: '110px', objectFit: 'cover' }} />
                    <div>
                      <b>{s.originalName}</b><br />
                      <span>{new Date(s.createdAt).toLocaleDateString()} · {s.reviewStatus || 'pending-review'}</span>
                      <div style={{ marginTop: '4px' }}>
                        <button type="button" className="smallbtn danger" onClick={async () => {
                          try { await api('/disease/scans/' + s._id, { method: 'DELETE' }); loadScans(); notifyToast('Photo deleted'); }
                          catch (e) { notifyToast(e.message, 'error'); }
                        }}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
        <div className="panel">
          <MessageCircle />
          <h3>Buyer–farmer deal room</h3>
          <p style={{ fontSize: '11px', color: '#586b5e', marginTop: 0 }}>Posting as <b>{user?.name}</b> ({user?.role}). Sender identity is enforced by the server.</p>
          <div className="formgrid" style={{ marginBottom: '10px' }}>
            <label>{user?.role === 'farmer' ? 'Your listing with a buyer chat' : 'Open produce listing'}<select value={dealListing} onChange={e => setDealListing(e.target.value)}><option value="">Choose a listing</option>{listings.filter(x => x.status === 'Open' && (user?.role === 'farmer' ? String(x.owner?._id || x.owner) === currentUserId : String(x.owner?._id || x.owner) !== currentUserId)).map(x => <option key={x._id} value={x._id}>{x.cropName} · {x.district} · ₹{x.pricePerKg}/kg</option>)}</select></label>
            <button type="button" className="btn outline" disabled={!dealListing} onClick={openDeal}>Open shared deal room</button>
          </div>
          {dealRoom && <p className="notice">Realtime deal room connected · {dealRoom}</p>}
          <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.5rem', background: '#f9fafb' }}>
            {msgs.length ? msgs.map(m => (
              <div key={m._id} style={{ marginBottom: '0.5rem', padding: '0.45rem 0.65rem', borderRadius: '6px', background: m.role === 'Farmer' ? '#e6f5ed' : m.role === 'Buyer' ? '#eff6ff' : '#fef3c7' }}>
                <b>{m.sender}</b> <small style={{ opacity: 0.75 }}>({m.role})</small>
                <div>{m.text}</div>
              </div>
            )) : <small>No messages yet. Start a conversation.</small>}
          </div>
          <form onSubmit={sendChat} style={{ display: 'flex', gap: '0.5rem' }}>
            <input style={{ flex: 1 }} placeholder="Type a message…" value={text} onChange={e => setText(e.target.value)} />
            <button className="btn">Send</button>
          </form>
          {dealRoom && <form className="formgrid" style={{ marginTop: '10px' }} onSubmit={async e => { e.preventDefault(); try { await api('/offers', { method: 'POST', body: JSON.stringify({ listing: dealListing, quantityKg: Number(offer.quantityKg), pricePerKg: Number(offer.pricePerKg) }) }); notifyToast('Offer sent'); setOffer({ quantityKg: '', pricePerKg: '' }); loadOffers(); } catch (error) { notifyToast(error.message, 'error'); } }}><label>Offer quantity (kg)<input type="number" min="1" value={offer.quantityKg} onChange={e => setOffer({ ...offer, quantityKg: e.target.value })} required /></label><label>Offer price per kg<input type="number" min="0.01" step="0.01" value={offer.pricePerKg} onChange={e => setOffer({ ...offer, pricePerKg: e.target.value })} required /></label><button className="btn">Send offer</button></form>}
          {offers.filter(x => ['pending', 'countered'].includes(x.status)).length > 0 && <div style={{ marginTop: 12 }}><b>Open offers</b>{offers.filter(x => ['pending', 'countered'].includes(x.status)).slice(0, 10).map(x => { const madeByMe = String(x.proposedBy) === currentUserId; return <div key={x._id} className="notice" style={{ marginTop: 6 }}>{x.listing?.cropName || 'Produce'} · {x.quantityKg} kg × ₹{x.pricePerKg}/kg · from {madeByMe ? 'you' : x.buyer?.name || x.farmer?.name || 'partner'}{!madeByMe && <button type="button" className="smallbtn" style={{ marginLeft: 8 }} onClick={async () => { try { const done = await api(`/offers/${x._id}/respond`, { method: 'POST', body: JSON.stringify({ action: 'accept' }) }); notifyToast(`Accepted; order ${String(done.order._id).slice(-6)} created`); loadOffers(); } catch (error) { notifyToast(error.message, 'error'); } }}>Accept → Create order</button>}</div>; })}</div>}
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
            <Link className="btn outline" to="/marketplace">Open marketplace</Link>
            <Link className="btn outline" to="/tracking">Track orders</Link>
          </div>
        </div>
      </div>
    </>
  );
}

function OrdersPage() {
  const [data, , reload] = useLoad('/orders');
  const [ratings, setRatings] = useState({});
  const [reviewOrder, setReviewOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const update = async (id, status) => {
    try {
      await api('/orders/' + id, { method: 'PATCH', body: JSON.stringify({ status }) });
      reload();
      notifyToast(`Order marked ${status}`);
    } catch (e) { notifyToast(e.message, 'error'); }
  };

  const downloadInvoice = async id => {
    try {
      await downloadAuthorizedFile(`/orders/${id}/invoice.pdf`, `farmpulse-invoice-${String(id).slice(-6).toUpperCase()}.pdf`);
      notifyToast('GST invoice PDF downloaded.');
    } catch (e) { notifyToast(e.message, 'error'); }
  };

  const submitReview = async e => {
    e.preventDefault();
    if (!reviewOrder) return;
    try {
      await api(`/orders/${reviewOrder}/reviews`, { method: 'POST', body: JSON.stringify({ rating: Number(rating), comment }) });
      notifyToast('Review submitted!');
      setReviewOrder(null); setComment(''); setRating(5);
    } catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <Header
        title="Orders"
        sub="Manage order fulfillment, download GST PDF invoices, and rate completed orders."
        action={<div className="actions"><Link className="btn" to="/marketplace">+ New Order</Link><Link className="btn outline" to="/tracking">Live Tracking →</Link></div>}
      />
      <div className="panel">
        <DataTable
          heads={['Order', 'Produce', 'Qty', 'Buyer', 'Farmer', 'Status', 'Payment', 'Actions']}
          rows={(data || []).map(x => [
            String(x._id).slice(-6).toUpperCase(),
            x.listing?.cropName || 'Produce',
            x.quantityKg + ' kg',
            x.buyer?.name || '—',
            x.farmer?.name || '—',
            <div key={x._id}><select value={x.status} onChange={e => update(x._id, e.target.value)}>
              <option>Pending</option><option>Accepted</option><option>Rejected</option><option>Completed</option>
            </select>{x.status === 'Completed' && <div style={{ marginTop: 4 }}><select aria-label="Rating" value={ratings[x._id] || 5} onChange={e => setRatings({ ...ratings, [x._id]: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}</select><button className="smallbtn" onClick={async () => { try { await api(`/orders/${x._id}/reviews`, { method: 'POST', body: JSON.stringify({ rating: ratings[x._id] || 5 }) }); notifyToast('Review saved'); } catch (error) { notifyToast(error.message, 'error'); } }}>Submit review</button></div>}</div>,
            x.paymentStatus || 'unpaid',
            <div key={'a-' + x._id} style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              <button className="smallbtn" onClick={() => downloadInvoice(x._id)}>Invoice PDF</button>
              {x.status === 'Completed' && <button className="smallbtn" onClick={() => setReviewOrder(x._id)}>Rate</button>}
              <Link className="smallbtn" to="/tracking">Track</Link>
            </div>
          ])}
        />
      </div>
      {reviewOrder && (
        <form className="panel" onSubmit={submitReview}>
          <h3>Rate Completed Order #{String(reviewOrder).slice(-6).toUpperCase()}</h3>
          <div className="formgrid">
            <label>Rating (1–5)<select value={rating} onChange={e => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}</select></label>
            <label>Comment<input placeholder="Quality, packaging, timeliness…" value={comment} onChange={e => setComment(e.target.value)} /></label>
          </div>
          <div className="actions">
            <button className="btn">Submit Review</button>
            <button type="button" className="btn outline" onClick={() => setReviewOrder(null)}>Cancel</button>
          </div>
        </form>
      )}
    </>
  );
}

function AdvisoriesPage({ user }) {
  const [data, , reload] = useLoad('/advisories');
  const [district, setDistrict] = useState('All');
  const [q, setQ] = useState('');
  const canDelete = user?.role === 'officer' || user?.role === 'admin';

  const del = async id => {
    try { await api('/advisories/' + id, { method: 'DELETE' }); reload(); notifyToast('Advisory deleted'); }
    catch (e) { notifyToast(e.message, 'error'); }
  };

  const filtered = (data || []).filter(x =>
    (district === 'All' || x.district === 'All' || x.district === district) &&
    (`${x.title} ${x.body} ${x.crop}`.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <>
      <Header title="Agricultural advisories" sub="Official guidance and seasonal updates published by agricultural officers." />
      <div className="toolbar">
        <select value={district} onChange={e => setDistrict(e.target.value)}>
          <option>All</option>
          {districtOptions.map(d => <option key={d}>{d}</option>)}
        </select>
        <input placeholder="Search advisories…" value={q} onChange={e => setQ(e.target.value)} />
        <span className="tag">{filtered.length} advisories</span>
      </div>
      <div className="panel">
        <h3>Latest advisories</h3>
        {filtered.length ? filtered.map(x => (
          <div key={x._id} className="advisory">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="tag">{x.district || 'All districts'} · {x.crop || 'All crops'}</span>
              {canDelete && <button className="smallbtn danger" onClick={() => del(x._id)}>Delete</button>}
            </div>
            <h3>{x.title}</h3>
            <p>{x.body}</p>
            <small>{x.author?.name || 'Agriculture department'} · {new Date(x.createdAt).toLocaleDateString()}</small>
          </div>
        )) : <p className="empty">No matching advisories found.</p>}
      </div>
    </>
  );
}

function OfficerPage() {
  const [stats, setStats] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [district, setDistrict] = useState('All');
  const [crop, setCrop] = useState('All crops');
  const [msg, setMsg] = useState('');

  const loadUploads = useCallback(() => api('/disease/scans').then(setUploads).catch(() => {}), []);
  useEffect(() => {
    api('/admin/stats').then(setStats).catch(e => setMsg(e.message));
    loadUploads();
  }, [loadUploads]);

  const reviewUpload = async (id, reviewStatus) => {
    try {
      await api('/disease/scans/' + id + '/review', { method: 'PATCH', body: JSON.stringify({ reviewStatus, reviewNote: reviewNotes[id] || '' }) });
      loadUploads();
      notifyToast(`Upload marked ${reviewStatus}`);
    } catch (e) { notifyToast(e.message, 'error'); }
  };

  const deleteUpload = async id => {
    try { await api('/disease/scans/' + id, { method: 'DELETE' }); loadUploads(); notifyToast('Upload removed'); }
    catch (e) { notifyToast(e.message, 'error'); }
  };

  const publish = async e => {
    e.preventDefault();
    try {
      await api('/advisories', { method: 'POST', body: JSON.stringify({ title, body, district, crop }) });
      setMsg('Advisory published.');
      notifyToast('Advisory published!');
      setTitle('');
      setBody('');
    } catch (err) {
      setMsg(err.message);
      notifyToast(err.message, 'error');
    }
  };

  return (
    <>
      <Header title="Agricultural officer dashboard" sub="Monitor platform reach, publish advisories, and review uploaded crop photos." />
      <div className="stats">
        <Stat label="Farmers" value={stats?.farmers} />
        <Stat label="Buyers" value={stats?.buyers} />
        <Stat label="Farms" value={stats?.farms} />
        <Stat label="Advisories" value={stats?.advisories} />
        <Stat label="Pending Photos" value={stats?.pendingUploads ?? 0} />
        <Stat label="Telangana districts" value="33" />
      </div>
      <form className="panel" onSubmit={publish}>
        <h3>Publish an advisory</h3>
        <div className="formgrid">
          <label>Title<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
          <label>Crop<input value={crop} onChange={e => setCrop(e.target.value)} /></label>
          <label>District
            <select value={district} onChange={e => setDistrict(e.target.value)}>
              {['All', ...districtOptions].map(x => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label>Advisory details<textarea required value={body} onChange={e => setBody(e.target.value)} /></label>
        </div>
        <button className="btn">Publish advisory</button>
        {msg && <p className="feedback">{msg}</p>}
      </form>
      <div className="panel">
        <h3>Uploaded Image Review Queue ({uploads.length})</h3>
        {uploads.length ? (
          <div className="scan-grid">
            {uploads.map(u => (
              <div key={u._id} className="scan-card">
                <ProtectedImage src={u.imageUrl} alt={u.originalName} style={{ width: '100%', height: '130px', objectFit: 'cover' }} />
                <div>
                  <b>{u.originalName}</b><br />
                  <span>Status: <b>{u.reviewStatus || 'pending-review'}</b></span><br />
                  <span>{u.owner?.name || 'User'} · {new Date(u.createdAt).toLocaleDateString()}</span>
                  <input
                    placeholder="Review note…"
                    value={reviewNotes[u._id] ?? u.reviewNote ?? ''}
                    onChange={e => setReviewNotes(p => ({ ...p, [u._id]: e.target.value }))}
                    style={{ width: '100%', margin: '6px 0', padding: '5px', fontSize: '10px' }}
                  />
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    <button type="button" className="smallbtn" onClick={() => reviewUpload(u._id, 'approved')}>Approve</button>
                    <button type="button" className="smallbtn" onClick={() => reviewUpload(u._id, 'flagged')}>Flag</button>
                    <button type="button" className="smallbtn danger" onClick={() => deleteUpload(u._id)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="empty">No uploaded images awaiting review.</p>}
      </div>
    </>
  );
}

function AdminPage() {
  const [data, , reload] = useLoad('/admin/users');
  const [payments, , reloadPayments] = useLoad('/payments/transactions');
  const [msg, setMsg] = useState('');
  const [payoutRefs, setPayoutRefs] = useState({});
  const reviewKyc = async (u, status) => {
    try { await api(`/admin/users/${u._id}/kyc`, { method: 'PATCH', body: JSON.stringify({ status }) }); reload(); notifyToast(`KYC ${status}`); }
    catch (error) { setMsg(error.message); notifyToast(error.message, 'error'); }
  };
  const toggle = async u => {
    try {
      await api('/admin/users/' + u._id + '/active', { method: 'PATCH', body: JSON.stringify({ active: !u.active }) });
      reload();
      notifyToast(`${u.name} ${u.active ? 'disabled' : 'enabled'}`);
    } catch (e) {
      setMsg(e.message);
      notifyToast(e.message, 'error');
    }
  };
  return (
    <>
      <Header title="Admin dashboard" sub="Manage platform accounts and monitor role-based access." />
      <div className="stats">
        <Stat label="Total users" value={data?.length} />
        <Stat label="Farmers" value={data?.filter(x => x.role === 'farmer').length} />
        <Stat label="Buyers" value={data?.filter(x => x.role === 'buyer').length} />
        <Stat label="Officers" value={data?.filter(x => x.role === 'officer').length} />
      </div>
      <div className="panel">
        <h3>User management</h3>
        <DataTable
          heads={['Name', 'Email', 'Role', 'District', 'Phone/KYC', 'Status', 'Action']}
          rows={(data || []).map(x => [
            x.name, x.email, x.role, x.district, `${x.phoneVerified ? 'OTP ✓' : 'OTP —'} / ${x.kycStatus || 'unverified'}`, x.active ? 'Active' : 'Disabled',
            <div key={x._id} className="actions"><button className="smallbtn" onClick={() => toggle(x)}>{x.active ? 'Disable' : 'Enable'}</button>{x.kycStatus === 'pending' && <button className="smallbtn" onClick={() => reviewKyc(x, 'verified')}>Verify KYC</button>}</div>
          ])}
        />
        {msg && <p className="feedback">{msg}</p>}
      </div>
      <div className="panel">
        <h3>Payment, refund &amp; payout register</h3>
        <p>Payout status is recorded here. Mark paid only after you verify the external bank transfer.</p>
        <DataTable heads={['Transaction', 'Amount', 'Provider', 'Payment', 'Payout', 'Reference / action']} rows={(payments || []).map(tx => [String(tx._id).slice(-8), money(tx.amountInr), tx.provider, tx.status, tx.payoutStatus, <div key={tx._id}><input aria-label="Payout reference" placeholder="Bank transfer reference" value={payoutRefs[tx._id] || ''} onChange={e => setPayoutRefs({ ...payoutRefs, [tx._id]: e.target.value })} />{tx.status === 'escrow_held' && <button className="smallbtn" onClick={async () => { try { await api(`/payments/${tx._id}/payout`, { method: 'PATCH', body: JSON.stringify({ status: 'paid', payoutRef: payoutRefs[tx._id] || '' }) }); reloadPayments(); notifyToast('Payout marked paid'); } catch (error) { notifyToast(error.message, 'error'); } }}>Mark payout paid</button>}{tx.status === 'escrow_held' && <button className="smallbtn danger" onClick={async () => { try { await api(`/payments/${tx._id}/refund`, { method: 'POST', body: JSON.stringify({ reason: 'Admin refund' }) }); reloadPayments(); notifyToast('Refund submitted'); } catch (error) { notifyToast(error.message, 'error'); } }}>Refund</button>}</div>])} />
      </div>
    </>
  );
}

function CatalogPage() {
  const loc = useLocation();
  const initTab = new URLSearchParams(loc.search).get('tab') === 'fruits' ? 'fruits' : 'vegetables';
  const [category, setCategory] = useState(initTab);
  useEffect(() => {
    const tab = new URLSearchParams(loc.search).get('tab');
    if (tab === 'fruits' || tab === 'vegetables') setCategory(tab);
  }, [loc.search]);
  const [data, setData] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setBusy(true);
    api('/catalog/' + category).then(setData).catch(() => setData([])).finally(() => setBusy(false));
  }, [category]);

  const filtered = data.filter(x => x.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Header title="Fruits & vegetables library" sub="Explore the FarmPulse produce catalogue with real dataset images." />
      <div className="panel">
        <div className="toolbar">
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="vegetables">Vegetables (17 real classes)</option>
            <option value="fruits">Fruits (27 real classes)</option>
          </select>
          <input placeholder="Search produce…" value={q} onChange={e => setQ(e.target.value)} />
          <span className="tag">{filtered.length} records</span>
        </div>
        {busy ? <p>Loading catalogue…</p> : (
          <div className="cataloggrid">
            {filtered.map(x => (
              <article className="catalogcard" key={x.id || x.name}>
                <img src={assetUrl('/data/' + x.image)} alt={x.name} style={{ objectFit: 'cover' }} loading="lazy" />
                <div>
                  <b>{x.name}</b>
                  <small>{x.category || 'Agriculture produce'}</small>
                  <p>{x.description}</p>
                  <button className="btn" style={{ marginTop: '8px', width: '100%' }} onClick={() => {
                    addToCartGlobal(x.name, x.category || category, category === 'fruits' ? 90 : 40);
                    notifyToast(`Added ${x.name} to cart!`);
                  }}>Add to Cart</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function InputsPage() {
  const [category, setCategory] = useState('seeds');
  const [data, setData] = useState([]);
  const [q, setQ] = useState('');
  const [bookings, setBookings] = usePersistedRecords('fp_input_bookings');

  useEffect(() => { api('/catalog/' + category).then(setData).catch(() => setData([])); }, [category]);
  const filtered = data.filter(x => x.name.toLowerCase().includes(q.toLowerCase()));

  const book = x => {
    setBookings(b => [{ id: Date.now(), name: x.name, category, date: new Date().toLocaleDateString(), status: 'Booked' }, ...b]);
    notifyToast(`Booked "${x.name}" successfully!`);
  };

  return (
    <>
      <Header title="Seeds & fertilizers booking" sub="Browse available seeds and fertilizers and reserve for farm pickup." />
      <div className="panel">
        <div className="toolbar">
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="seeds">Seeds (10 real images)</option>
            <option value="fertilizers">Fertilizers (70 entries)</option>
          </select>
          <input placeholder="Search seeds or fertilizers…" value={q} onChange={e => setQ(e.target.value)} />
          <span className="tag">{filtered.length} records</span>
        </div>
        <div className="featuregrid">
          {filtered.map(x => (
            <article className="feature" key={x.id || x.name}>
              {x.image && <img src={assetUrl('/data/' + x.image)} alt={x.name} style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', marginBottom: '8px' }} loading="lazy" />}
              <span className="tag">{x.category || category}</span>
              <h3>{x.name}</h3>
              <p>{x.description}</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn" onClick={() => book(x)}>Book Now</button>
                <button className="btn outline" onClick={() => {
                  addToCartGlobal(x.name, category, category === 'seeds' ? 450 : 650);
                  notifyToast(`Added "${x.name}" to cart!`);
                }}>Add to Cart</button>
              </div>
            </article>
          ))}
        </div>
        <div className="notice">Use seed and fertilizer labels, soil-test reports and local agricultural recommendations. This catalogue does not prescribe application rates.</div>
      </div>
      <div className="panel">
        <h3>My Booked Seeds &amp; Fertilizers</h3>
        <DataTable
          heads={['Item', 'Category', 'Date', 'Price', 'Status', 'Actions']}
          rows={bookings.map(b => {
            const price = b.category === 'seeds' ? '₹450 / kg' : '₹650 / bag';
            return [
              b.name, b.category, b.date, price, b.status,
              <div key={b.id} style={{ display: 'flex', gap: '6px' }}>
                <button className="smallbtn" onClick={() => downloadText(`booking-${b.name}.txt`, `FarmPulse Booking Report\nItem: ${b.name}\nCategory: ${b.category}\nDate: ${b.date}\nPrice: ${price}\nStatus: ${b.status}`)}>Report</button>
                <button className="smallbtn danger" onClick={() => { setBookings(x => x.filter(i => i.id !== b.id)); notifyToast('Booking removed'); }}>Cancel</button>
              </div>
            ];
          })}
        />
      </div>
    </>
  );
}

function SoilLibraryPage() {
  const [data, setData] = useState([]);
  const [q, setQ] = useState('');
  const [bookings, setBookings] = usePersistedRecords('fp_soil_bookings');

  useEffect(() => { api('/catalog/soils').then(setData).catch(() => setData([])); }, []);
  const filtered = data.filter(x => x.name.toLowerCase().includes(q.toLowerCase()));
  const realSoils = [
    ['Alluvial soil', 'alluvial_soil.png'], ['Clayey soils', 'clayey_soils.png'],
    ['Laterite soil', 'laterite_soil.png'], ['Loamy soil', 'loamy_soil.png'],
    ['Sandy loam', 'sandy_loam.png'], ['Sandy soil', 'sandy_soil.png']
  ];

  const bookSoil = name => {
    setBookings(b => [{ id: Date.now(), soil: name, date: new Date().toLocaleDateString(), status: 'Soil Test Booked' }, ...b]);
    notifyToast(`Soil test booked for "${name}"!`);
  };

  return (
    <>
      <Header title="Soil intelligence" sub="Explore 20 soil categories, real dataset soil photos, and book a lab soil test." />
      <div className="panel">
        <h3>Real Dataset Soil Images (6 Classes)</h3>
        <div className="cataloggrid">
          {realSoils.map(([name, file]) => (
            <article className="catalogcard" key={file}>
              <img src={assetUrl('/data/images/soils-real/' + file)} alt={name} style={{ objectFit: 'cover' }} loading="lazy" />
              <div>
                <b>{name}</b>
                <small>Soil Types Dataset</small>
                <button className="btn" style={{ marginTop: '8px', width: '100%' }} onClick={() => bookSoil(name)}>Book Soil Test</button>
                <button className="btn outline" style={{ marginTop: '6px', width: '100%' }} onClick={() => {
                  addToCartGlobal(`${name} Soil Test`, 'Soil Test', 350);
                  notifyToast(`Added "${name} Soil Test" to cart!`);
                }}>Add to Cart</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="panel">
        <div className="toolbar">
          <input placeholder="Search soil type…" value={q} onChange={e => setQ(e.target.value)} />
          <span className="tag">{filtered.length} soil types</span>
        </div>
        <div className="featuregrid">
          {filtered.map(x => (
            <article className="feature" key={x.id || x.name}>
              <span className="tag">{x.category || 'Soil category'}</span>
              <h3>{x.name}</h3>
              <p>{x.description}</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn" onClick={() => bookSoil(x.name)}>Book Soil Test</button>
                <button className="btn outline" onClick={() => {
                  addToCartGlobal(`${x.name} Soil Test`, 'Soil Test', 350);
                  notifyToast(`Added "${x.name} Soil Test" to cart!`);
                }}>Add to Cart</button>
              </div>
            </article>
          ))}
        </div>
        <div className="notice">A soil image cannot replace a laboratory test. Confirm pH and nutrient levels through a recognized soil testing facility.</div>
      </div>
      <div className="panel">
        <h3>My Booked Soil Tests</h3>
        <DataTable
          heads={['Soil Type', 'Date', 'Price', 'Status', 'Actions']}
          rows={bookings.map(b => [
            b.soil, b.date, '₹350', b.status,
            <div key={b.id} style={{ display: 'flex', gap: '6px' }}>
              <button className="smallbtn" onClick={() => downloadText(`soil-report-${b.soil}.txt`, `FarmPulse Soil Test Report\nSoil Type: ${b.soil}\nDate: ${b.date}\nPrice: Rs. 350\nStatus: ${b.status}`)}>Report</button>
              <button className="smallbtn danger" onClick={() => { setBookings(x => x.filter(i => i.id !== b.id)); notifyToast('Soil booking removed'); }}>Cancel</button>
            </div>
          ])}
        />
      </div>
    </>
  );
}

function DistrictAnalyticsPage() {
  const [districts, setDistricts] = useState([]);
  const [prices, setPrices] = useState([]);
  const [selected, setSelected] = useState('Hyderabad');
  useEffect(() => {
    api('/districts').then(setDistricts).catch(() => {});
    api('/market/prices').then(setPrices).catch(() => {});
  }, []);
  const shown = selected === 'All' ? prices : prices.filter(x => x.district === selected);
  const crops = [...new Set(shown.map(x => x.crop))];
  const visiblePrices = shown.slice(0, 120);

  return (
    <>
      <Header title="District agriculture analytics" sub="Browse all 33 Telangana districts and available FarmPulse market records." />
      <div className="stats">
        <Stat label="Telangana districts" value={districts.length || 33} />
        <Stat label="Market records loaded" value={prices.length} />
        <Stat label="District selected" value={selected} />
        <Stat label="Crops represented" value={crops.length} />
      </div>
      <div className="panel">
        <label>Choose district
          <select value={selected} onChange={e => setSelected(e.target.value)}>
            <option>All</option>
            {districts.map(d => <option key={d.name}>{d.name}</option>)}
          </select>
        </label>
        <h3>{selected} · Market data</h3>
        {shown.length ? (
          <>
            <DataTable
              heads={['Crop', 'Market', 'District', 'Date', 'Price / quintal']}
              rows={visiblePrices.map(x => [x.crop, x.market, x.district, new Date(x.date).toLocaleDateString(), money(x.pricePerQuintal)])}
            />
            {shown.length > 120 && <small>Showing first 120 of {shown.length} demonstration records.</small>}
          </>
        ) : (
          <div className="notice">No market records are currently stored for this district.</div>
        )}
      </div>
      <div className="panel">
        <h3>District directory</h3>
        <div className="districtgrid">
          {districts.map(d => (
            <button key={d.name} className={'districtchip ' + (selected === d.name ? 'selected' : '')} onClick={() => setSelected(d.name)}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function DatasetLabPage() {
  const sources = [
    { name: 'Fruits-360', kind: 'Image dataset', detail: 'Fruit, vegetable, nut and seed image classes. CC BY-SA 4.0.', url: 'https://github.com/fruits-360/fruits-360-100x100' },
    { name: 'VegAnn', kind: 'Crop image dataset', detail: 'Field images and segmentation annotations. CC BY 4.0.', url: 'https://zenodo.org/records/7636408' },
    { name: 'Soil Classification Dataset', kind: 'Soil images', detail: 'Seven soil categories. Check repository licence.', url: 'https://github.com/Phantom-fs/Soil-Classification-Dataset' },
    { name: 'Indian Edible Oil Seed Dataset', kind: 'Seed images', detail: '14,745 JPG images across nine seed types. CC BY 4.0.', url: 'https://data.mendeley.com/datasets/zh73hz8sr9/1' },
    { name: 'Crop Recommendation Dataset', kind: 'Tabular ML', detail: 'N, P, K, temperature, humidity, pH, rainfall and crop label.', url: 'https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset' },
    { name: 'India Crop Production', kind: 'District and production data', detail: 'State, district, season, crop, area and production.', url: 'https://www.kaggle.com/datasets/abhinand05/crop-production-in-india' },
    { name: 'Fertilizer Recommendation CSV', kind: 'Tabular ML', detail: 'Soil, crop, nutrient and fertilizer fields.', url: 'https://github.com/TinTurtle/Fertilizer-Classification' },
    { name: 'Mendeley Crop Recommendation', kind: 'Tabular ML', detail: 'Soil, climate, nutrients and crop attributes. CC BY 4.0.', url: 'https://data.mendeley.com/datasets/vynxnppr7j/1' }
  ];
  const uploadedZips = [
    ['Vegetable Recognition Dataset.zip', '25.7 MB', 'Vegetable image dataset', 'Dataset reference'],
    ['archive.zip', '80.6 MB', 'Soil Types image dataset', 'Dataset reference'],
    ['archive (1).zip', '1.5 MB', 'FertilizersProduct.csv', 'Fertilizer reference / ML'],
    ['archive (2).zip', '0.1 MB', 'Data Collection.xlsx', 'Dataset reference'],
    ['archive (4).zip', '60.3 MB', 'Soil test image dataset', 'Dataset reference'],
    ['FarmPulse_20_Page_Dataset_Resources.zip', '0.2 MB', 'Dataset sources and catalog', 'Dataset reference']
  ];

  return (
    <>
      <Header title="Dataset & AI training centre" sub="Dataset source register, local inventory and model-development workflow." />
      <div className="stats">
        <Stat label="External sources" value={sources.length} />
        <Stat label="Active JSON records" value="144" sub="17 veg · 27 fruit · 20 soil · 10 seed · 70 fert" />
        <Stat label="Crop ML API" value="RandomForest" sub="ml/api.py (port 8000)" />
        <Stat label="District coverage" value="33" />
      </div>
      <div className="panel">
        <h3>Your Uploaded Dataset Archives (WDMS Folder)</h3>
        <DataTable heads={['File Name', 'Size', 'Contents', 'Used In App']} rows={uploadedZips} />
      </div>
      <div className="panel">
        <h3>External Datasets Reference</h3>
        <div className="sourcegrid">
          {sources.map((x, i) => (
            <article className="sourcecard" key={x.name}>
              <span className="tag">{x.kind}</span>
              <h3>{i + 1}. {x.name}</h3>
              <p>{x.detail}</p>
              <a href={x.url} target="_blank" rel="noreferrer">Open dataset source ↗</a>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}

function answerQuestion(q, lang) {
  const s = q.toLowerCase();
  let en = 'I can help with general agriculture information. Share your crop, district, soil test or visible symptoms. For chemical use or disease confirmation, contact your local agriculture extension officer.';
  if (/soil|ph|మట్టి|मिट्टी|ಮಣ್ಣು|மண்/.test(s)) {
    en = 'Soil testing is the safest starting point. Record pH, N, P and K, then choose amendments based on the lab report and local recommendations.';
  } else if (/water|irrigat|నీరు|पानी|ನೀರು|நீர்/.test(s)) {
    en = 'Check soil moisture near the root zone, crop stage and live weather on your Dashboard. Prefer drip irrigation in early morning and avoid waterlogging.';
  } else if (/tomato|టమాట|टमाटर|ಟೊಮೆಟೊ|தக்காளி/.test(s)) {
    en = 'For tomato, monitor leaf spots, wilting and fruit damage. Keep field hygiene, avoid overhead irrigation, and confirm symptoms before treatment.';
  } else if (/fertili|ఎరువు|खाद|ಗೊಬ್ಬರ|உரம்/.test(s)) {
    en = 'Use a recent soil test and crop-specific recommendations. Apply nutrients in split doses and follow product label instructions.';
  } else if (/price|mandi|market|ధర|भाव|ಬೆಲೆ|விலை/.test(s)) {
    en = 'Open Market Price Information to compare all 33 Telangana districts by crop, or try the live Agmarknet feed.';
  } else if (/disease|పురుగు|వ్యాధి|रोग|ರೋಗ|நோய்/.test(s)) {
    en = 'Upload a clear leaf image in Farmer–Buyer Interaction. The app stores scans safely; seek local expert confirmation before spraying pesticides.';
  }

  if (lang === 'Telugu') return 'సాధారణ సూచన: ' + en + ' స్థానిక వ్యవసాయ అధికారిని సంప్రదించి నిర్ధారించండి.';
  if (lang === 'Hindi') return 'सामान्य जानकारी: ' + en + ' स्थानीय कृषि अधिकारी से पुष्टि करें।';
  if (lang === 'Kannada') return 'ಸಾಮಾನ್ಯ ಮಾಹಿತಿ: ' + en + ' ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯಿಂದ ದೃಢೀಕರಿಸಿ.';
  if (lang === 'Tamil') return 'பொதுவான தகவல்: ' + en + ' உள்ளூர் வேளாண் அலுவலரிடம் உறுதிப்படுத்தவும்.';
  return en;
}

function Assistant({ lang, t }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { id: 1, from: 'bot', text: 'Hello! I can help with crop, soil, irrigation, market prices and FarmPulse navigation questions.' }
  ]);
  const [recording, setRecording] = useState(false);

  const send = text => {
    if (!text.trim()) return;
    const answer = answerQuestion(text, lang);
    setMessages(m => [
      ...m,
      { id: Date.now(), from: 'user', text },
      { id: Date.now() + 1, from: 'bot', text: answer }
    ]);
    setInput('');
  };

  const speak = text => {
    if (!('speechSynthesis' in window)) {
      notifyToast('Speech output is not supported in this browser.', 'info');
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCodes[lang] || 'en-IN';
    window.speechSynthesis.speak(u);
  };

  const mic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      notifyToast('Speech recognition is not supported in this browser. Try Chrome or Edge.', 'info');
      return;
    }
    const r = new SR();
    r.lang = langCodes[lang] || 'en-IN';
    r.onstart = () => setRecording(true);
    r.onend = () => setRecording(false);
    r.onerror = () => setRecording(false);
    r.onresult = e => send(e.results[0][0].transcript);
    r.start();
  };

  return (
    <>
      <button className="assistantfab" onClick={() => setOpen(!open)}>
        <MessageCircle size={18} /> AI Assistant
      </button>
      {open && (
        <div className="assistant">
          <div className="assistanthead">
            <div><b>{t.assistant}</b><small>Text + voice · {lang}</small></div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant">×</button>
          </div>
          <div className="chatlog">
            {messages.map(m => (
              <div key={m.id} className={'bubble ' + m.from}>
                {m.text}
                {m.from === 'bot' && <button className="speak" onClick={() => speak(m.text)}>🔊 Listen</button>}
              </div>
            ))}
          </div>
          <div className="chip-row">
            {['Soil pH', 'Irrigation', 'Tomato care', 'Fertilizer', 'Market prices'].map(chip => (
              <button key={chip} type="button" className="chip-btn" onClick={() => send(chip)}>{chip}</button>
            ))}
          </div>
          <form className="chatinput" onSubmit={e => { e.preventDefault(); send(input); }}>
            <input value={input} onChange={e => setInput(e.target.value)} placeholder={t.placeholder} />
            <button type="button" className="micbtn" onClick={mic} title="Speak"><Mic size={17} /></button>
            <button className="sendbtn" title={t.send}><Send size={17} /></button>
          </form>
          {recording && <small className="feedback" style={{ padding: '0 12px' }}>Listening…</small>}
          <small className="ai-disclaimer">Built-in multilingual FAQ assistant. Verify advice locally.</small>
        </div>
      )}
    </>
  );
}

function LifecyclePage({ stage }) {
  const [records, setRecords] = useState([]);
  const [allRecords, setAllRecords] = useState([]);
  const [form, setForm] = useState({ crop: '', date: '', status: 'Planned', notes: '' });
  const idx = lifecycleOrder.findIndex(([l]) => l.toLowerCase().includes(stage.toLowerCase()));
  const prev = idx > 0 ? lifecycleOrder[idx - 1] : null;
  const next = idx >= 0 && idx < lifecycleOrder.length - 1 ? lifecycleOrder[idx + 1] : lifecycleOrder[0];

  const load = useCallback(() => {
    api('/lifecycle?stage=' + encodeURIComponent(stage)).then(setRecords).catch(() => {});
    api('/lifecycle').then(setAllRecords).catch(() => {});
  }, [stage]);
  useEffect(() => { load(); }, [load]);

  const completedStages = new Set(allRecords.filter(r => r.status === 'Completed').map(r => r.stage)).size;
  const pct = Math.round((completedStages / 22) * 100);

  const save = async e => {
    e.preventDefault();
    try {
      await api('/lifecycle', { method: 'POST', body: JSON.stringify({ stage, ...form }) });
      setForm({ crop: '', date: '', status: 'Planned', notes: '' });
      load();
      notifyToast(`${stage} record saved to MongoDB!`);
    } catch (err) {
      notifyToast(err.message, 'error');
    }
  };
  const updateStatus = async (id, status) => {
    try { await api('/lifecycle/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }); load(); notifyToast(`Status updated to ${status}`); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const del = async id => {
    try { await api('/lifecycle/' + id, { method: 'DELETE' }); load(); notifyToast('Record deleted'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <Header
        eyebrow={`CROP LIFECYCLE · STAGE ${idx >= 0 ? idx + 1 : ''} OF 22`}
        title={stage}
        sub="Saved directly to MongoDB across all 22 farming lifecycle stages."
        action={
          <div className="actions">
            {prev && <Link className="btn outline" to={prev[1]}>← {prev[0]}</Link>}
            <Link className="btn" to={next[1]}>{idx === lifecycleOrder.length - 1 ? 'Repeat Cycle → 1. Land Selection' : `${next[0]} →`}</Link>
          </div>
        }
      />
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
          <span>Overall 22-Stage Lifecycle Completion</span>
          <span>{completedStages} / 22 stages ({pct}%)</span>
        </div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
      </div>
      <form className="panel" onSubmit={save}>
        <h3>Add {stage} record</h3>
        <div className="formgrid">
          <label>Crop / batch<input required value={form.crop} onChange={e => setForm({ ...form, crop: e.target.value })} /></label>
          <label>Date<input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
          <label>Status
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option>Planned</option><option>In progress</option><option>Completed</option><option>Delayed</option>
            </select>
          </label>
          <label>Notes<textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
        </div>
        <button className="btn">Save stage record</button>
      </form>
      <div className="panel">
        <h3>Stage records (MongoDB)</h3>
        <DataTable
          heads={['Crop / batch', 'Date', 'Status', 'Notes', 'Action']}
          rows={records.map(x => [
            x.crop, x.date,
            <select key={x._id} value={x.status} onChange={e => updateStatus(x._id, e.target.value)}>
              <option>Planned</option><option>In progress</option><option>Completed</option><option>Delayed</option>
            </select>,
            x.notes || '—',
            <button key={'d-' + x._id} className="smallbtn danger" onClick={() => del(x._id)}>Delete</button>
          ])}
        />
      </div>
    </>
  );
}

function ColdStoragePage({ user }) {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ produce: '', batch: '', quantity: '', temperature: '', chamber: '' });
  const load = useCallback(() => api('/cold-storage').then(setRecords).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const canManage = ['admin', 'cold_storage'].includes(user?.role);
  const canRelease = record => user?.role === 'admin' || String(record.owner?._id || record.owner) === String(user?.id);

  const save = async e => {
    e.preventDefault();
    try {
      await api('/cold-storage', { method: 'POST', body: JSON.stringify({ ...form, quantity: Number(form.quantity), temperature: Number(form.temperature) }) });
      setForm({ produce: '', batch: '', quantity: '', temperature: '', chamber: '' });
      load();
      notifyToast('Cold-storage batch saved to MongoDB!');
    } catch (err) {
      notifyToast(err.message, 'error');
    }
  };
  const del = async id => {
    try { await api('/cold-storage/' + id, { method: 'DELETE' }); load(); notifyToast('Batch deleted'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  const nearby = [
    ['Sri Sai Cold Storage', 'Kodad', '3 km', '2,000 MT', '2–4 °C', '₹1.50 / kg / mo', '₹1,500 / ton'],
    ['Suryapet Agri Cold Hub', 'Suryapet', '32 km', '5,000 MT', '0–6 °C', '₹1.80 / kg / mo', '₹1,800 / ton'],
    ['Nalgonda Cool Chain', 'Nalgonda', '68 km', '4,200 MT', '2–8 °C', '₹2.00 / kg / mo', '₹2,000 / ton'],
    ['Miryalaguda Fresh Vault', 'Miryalaguda', '45 km', '3,500 MT', '1–5 °C', '₹1.60 / kg / mo', '₹1,600 / ton'],
    ['Hyderabad Mega Cold Park', 'Hyderabad', '175 km', '12,000 MT', '-2–4 °C', '₹2.40 / kg / mo', '₹2,400 / ton']
  ];

  return (
    <>
      <Header eyebrow="POST-HARVEST" title="Cold Storage" sub="Shared stock register: view recorded batches and values. Only the storage operator or administrator can add stock; only the owner or admin can release a batch." />
      <div className="panel">
        <h3>Nearby Cold Storages &amp; Storage Pricing</h3>
        <DataTable heads={['Facility', 'Location', 'Distance', 'Capacity', 'Temp Range', 'Rate (per kg)', 'Rate (per ton)']} rows={nearby} />
      </div>
      {canManage && <form className="panel" onSubmit={save}>
        <h3>Add cold-storage batch</h3>
        <div className="formgrid">
          <label>Produce<input required value={form.produce} onChange={e => setForm({ ...form, produce: e.target.value })} /></label>
          <label>Batch / lot<input required value={form.batch} onChange={e => setForm({ ...form, batch: e.target.value })} /></label>
          <label>Quantity (kg)<input required type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></label>
          <label>Temperature (°C)<input required type="number" value={form.temperature} onChange={e => setForm({ ...form, temperature: e.target.value })} /></label>
          <label>Chamber<input value={form.chamber} onChange={e => setForm({ ...form, chamber: e.target.value })} /></label>
        </div>
        <button className="btn">Store batch</button>
      </form>}
      <div className="panel">
        <h3>Stored batches (MongoDB)</h3>
        <DataTable
          heads={['Produce', 'Batch', 'Quantity', 'Temperature', 'Chamber', 'Operator', 'Access']}
          rows={records.map(x => [
            x.produce, x.batch, `${Number(x.quantity || 0).toLocaleString()} kg`, `${x.temperature} °C`, x.chamber || 'Not assigned', 'Storage operator',
            canRelease(x)
              ? <button key={x._id} className="smallbtn danger" onClick={() => del(x._id)}>Release</button>
              : 'View only'
          ])}
        />
      </div>
    </>
  );
}

function TransportationPage() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ batch: '', vehicle: '', from: '', to: '', driver: '', status: 'Scheduled' });
  const load = useCallback(() => api('/transportation').then(setRecords).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const sendGps = id => {
    if (!navigator.geolocation) { notifyToast('Geolocation not supported.', 'error'); return; }
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        await api(`/transportation/${id}/gps`, { method: 'POST', body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, speedKmh: 0 }) });
        load();
        notifyToast('Live GPS location updated!');
      } catch (err) { notifyToast(err.message, 'error'); }
    }, () => notifyToast('Allow location permission to send live GPS.', 'info'));
  };

  const downloadWaybill = async (id, batch) => {
    try {
      await downloadAuthorizedFile(`/transportation/${id}/waybill.pdf`, `waybill-${batch || id}.pdf`);
      notifyToast('Waybill PDF downloaded.');
    } catch (err) { notifyToast(err.message, 'error'); }
  };

  const save = async e => {
    e.preventDefault();
    try {
      await api('/transportation', { method: 'POST', body: JSON.stringify(form) });
      setForm({ batch: '', vehicle: '', from: '', to: '', driver: '', status: 'Scheduled' });
      load();
      notifyToast('Shipment scheduled in MongoDB!');
    } catch (err) {
      notifyToast(err.message, 'error');
    }
  };
  const updateStatus = async (id, status) => {
    try { await api('/transportation/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }); load(); notifyToast(`Shipment marked ${status}`); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const del = async id => {
    try { await api('/transportation/' + id, { method: 'DELETE' }); load(); notifyToast('Shipment deleted'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  const providers = [
    ['Mini Pickup Van (Tata Ace)', '1.5 Tons', '₹500', '₹14 / km', '₹1,900 (100 km)'],
    ['Bolero Agri Cargo', '2.5 Tons', '₹700', '₹18 / km', '₹2,500 (100 km)'],
    ['Reefer Cold Truck (AC)', '5 Tons', '₹1,500', '₹32 / km', '₹4,700 (100 km)'],
    ['Tractor Trailer', '4 Tons', '₹600', '₹20 / km', '₹2,600 (100 km)'],
    ['Heavy Goods Lorry', '10 Tons', '₹2,200', '₹45 / km', '₹6,700 (100 km)']
  ];

  return (
    <>
      <Header eyebrow="LOGISTICS" title="Transportation" sub="Schedule shipments, update live status, and compare vehicle rates (persisted in MongoDB)." />
      <div className="panel">
        <h3>Nearby Transportation Options &amp; Rates</h3>
        <DataTable heads={['Vehicle Type', 'Capacity', 'Base Fare', 'Rate / km', 'Est. Total (100 km)']} rows={providers} />
      </div>
      <form className="panel" onSubmit={save}>
        <h3>Create shipment</h3>
        <div className="formgrid">
          <label>Batch / order<input required value={form.batch} onChange={e => setForm({ ...form, batch: e.target.value })} /></label>
          <label>Vehicle<input required value={form.vehicle} onChange={e => setForm({ ...form, vehicle: e.target.value })} /></label>
          <label>From<input required value={form.from} onChange={e => setForm({ ...form, from: e.target.value })} /></label>
          <label>To / destination<input required value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} /></label>
          <label>Driver<input value={form.driver} onChange={e => setForm({ ...form, driver: e.target.value })} /></label>
          <label>Status
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option>Scheduled</option><option>In transit</option><option>Delivered</option><option>Delayed</option>
            </select>
          </label>
        </div>
        <button className="btn">Schedule shipment</button>
      </form>
      <div className="panel">
        <h3>Shipments (MongoDB)</h3>
        <DataTable
          heads={['Batch', 'Vehicle', 'Route', 'GPS', 'Status', 'Action']}
          rows={records.map(x => [
            x.batch, x.vehicle, `${x.from} → ${x.to}`,
            Number.isFinite(x.currentLat) ? `${x.currentLat.toFixed(3)}, ${x.currentLng.toFixed(3)}` : 'Not sent',
            <select key={x._id} value={x.status} onChange={e => updateStatus(x._id, e.target.value)}>
              <option>Scheduled</option><option>In transit</option><option>Delivered</option><option>Delayed</option>
            </select>,
            <div key={'a-' + x._id} style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              <button className="smallbtn" onClick={() => sendGps(x._id)}>Send GPS</button>
              <button className="smallbtn" onClick={() => downloadWaybill(x._id, x.batch)}>Waybill PDF</button>
              <button className="smallbtn danger" onClick={() => del(x._id)}>Delete</button>
            </div>
          ])}
        />
      </div>
    </>
  );
}

const trackSteps = ['Order Placed', 'Farmer Accepted', 'Harvested & Packed', 'Cold Storage / Hub', 'Out for Delivery', 'Delivered'];
function statusToStep(status) { if (status === 'Completed') return 5; if (status === 'Accepted') return 2; if (status === 'Rejected') return 0; return 1; }

function TrackingPage() {
  const [data] = useLoad('/orders');
  const [q, setQ] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [channels] = useState({ sms: true, push: true, whatsapp: false });

  const loadAlerts = useCallback(() => api('/alerts/sms').then(setAlerts).catch(() => {}), []);
  useEffect(() => { loadAlerts(); }, [loadAlerts]);

  const orders = (data || []).filter(x => {
    const id = String(x._id || '').slice(-8).toUpperCase();
    const crop = (x.listing?.cropName || '').toLowerCase();
    return !q || id.includes(q.toUpperCase()) || crop.includes(q.toLowerCase());
  });

  const sendAlert = async (orderId, statusText) => {
    const ch = Object.keys(channels).filter(k => channels[k]).join(', ') || 'sms';
    const message = `Order ${orderId}: ${statusText}. ETA within 24 hrs.`;
    try {
      const res = await api('/alerts/sms', { method: 'POST', body: JSON.stringify({ order: orderId, phone: '', channels: ch, message }) });
      loadAlerts();
      notifyToast(res.note || 'Alert logged to MongoDB!');
    } catch (e) {
      notifyToast(e.message, 'error');
    }
  };

  return (
    <>
      <Header
        eyebrow="DEMO ORDER TRACKING"
        title="Order Tracking & Demo Alerts"
        sub="Review the milestone timeline. Alert actions only write a local demo log; no SMS or push notification is sent."
        action={<Link className="btn outline" to="/orders">Manage Orders</Link>}
      />
      <div className="panel">
        <div className="toolbar">
          <div className="search"><Search /><input placeholder="Search by Tracking ID or produce…" value={q} onChange={e => setQ(e.target.value)} /></div>
          <span className="tag">{orders.length} active orders</span>
        </div>
        {orders.length ? orders.map(x => {
          const tid = String(x._id).slice(-8).toUpperCase();
          const step = statusToStep(x.status);
          return (
            <div className="panel" key={x._id} style={{ marginTop: '1rem', borderLeft: '4px solid #12834d' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                <div>
                  <b>#{tid} · {x.listing?.cropName || 'Produce'} ({x.quantityKg} kg)</b>
                  <div style={{ fontSize: '0.88rem', opacity: 0.8 }}>Farmer: {x.farmer?.name || '—'} → Buyer: {x.buyer?.name || '—'}</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className="tag">{x.status === 'Completed' ? 'Delivered' : 'ETA: Tomorrow, 10:00 AM'}</span>
                  <button className="smallbtn" onClick={() => sendAlert(tid, trackSteps[step])}>Log demo alert · not sent</button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))', gap: '0.5rem', marginTop: '1rem' }}>
                {trackSteps.map((label, i) => (
                  <div key={label} style={{ padding: '0.55rem', borderRadius: '8px', textAlign: 'center', fontSize: '0.8rem', background: i <= step ? '#e6f5ed' : '#f3f4f6', border: i === step ? '2px solid #12834d' : '1px solid #d1d5db', fontWeight: i <= step ? 600 : 400, color: i <= step ? '#0d5f37' : '#6b7280' }}>
                    <div>{i < step ? '✓' : i === step ? '●' : '○'}</div>
                    <div>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        }) : <div className="notice">No orders found. Place an order in the Marketplace to see the live timeline.</div>}
      </div>
      <div className="twocol">
        <div className="panel">
          <h3><Bell size={18} style={{ verticalAlign: 'middle' }} /> Demo alert log · no SMS is sent</h3>
          <p className="notice">SMS, push, and WhatsApp providers are not connected. This action only writes a demo activity record and sends nothing.</p>
          <button className="btn" onClick={() => sendAlert(orders[0] ? String(orders[0]._id).slice(-8).toUpperCase() : 'DEMO-101', 'Out for Delivery')}>Log demo alert · not sent</button>
        </div>
        <div className="panel">
          <h3>Recent Alert Log (MongoDB)</h3>
          <DataTable heads={['Order', 'Channel', 'Message', 'Status']} rows={alerts.slice(0, 8).map(a => [a.order, a.channels, a.message, a.status])} />
        </div>
      </div>
      <div className="panel">
        <h3>Live GPS Route Map (Farm → Cold Storage → Buyer Mandi)</h3>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem', alignItems: 'center' }}>
          <button className="btn outline" onClick={() => {
            if (!navigator.geolocation) { notifyToast('GPS not supported', 'error'); return; }
            navigator.geolocation.getCurrentPosition(p => window.open(`https://www.google.com/maps?q=${p.coords.latitude},${p.coords.longitude}`, '_blank'), () => notifyToast('Please allow location permission.', 'info'));
          }}>Use My Live GPS ↗</button>
          <a className="btn" href="https://www.google.com/maps/dir/Kodad,+Telangana/Nalgonda,+Telangana/Hyderabad,+Telangana" target="_blank" rel="noreferrer">Open Route in Google Maps ↗</a>
        </div>
        <iframe title="FarmPulse GPS Route Map" style={{ width: '100%', height: '300px', border: '1px solid #d1d5db', borderRadius: '10px' }} src="https://www.openstreetmap.org/export/embed.html?bbox=78.30%2C16.85%2C80.15%2C17.60&layer=mapnik&marker=17.24%2C79.13" />
      </div>
    </>
  );
}

function AccountsPage({ user, logout, demoMode, publicConfig }) {
  const [profile, setProfile] = useState(null);
  const [kycForm, setKycForm] = useState({ kycDocType: 'Aadhaar / Voter Ref', kycDocRef: '', gstin: '' });
  const [phoneInput, setPhoneInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [delPwd, setDelPwd] = useState('');
  const [delConfirm, setDelConfirm] = useState('');

  const loadProfile = useCallback(() => api('/auth/me').then(p => {
    setProfile(p);
    setPhoneInput(p.phone || '');
    setKycForm({ kycDocType: p.kycDocType || 'Aadhaar / Voter Ref', kycDocRef: p.kycDocRef || '', gstin: p.gstin || '' });
  }).catch(() => {}), []);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const sendOtp = async () => {
    try { await api('/auth/phone/send-otp', { method: 'POST', body: JSON.stringify({ phone: phoneInput }) }); notifyToast('OTP sent to your mobile!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const verifyOtp = async () => {
    try { await api('/auth/phone/verify-otp', { method: 'POST', body: JSON.stringify({ code: otpCode }) }); setOtpCode(''); loadProfile(); notifyToast('Phone verified!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const submitKyc = async e => {
    e.preventDefault();
    try { await api('/auth/profile', { method: 'PATCH', body: JSON.stringify(kycForm) }); loadProfile(); notifyToast('KYC details submitted for review.'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const roles = [
    ['Farmer', 'Creates farms/crops, manages production and fulfils orders'],
    ['Buyer', 'Browses marketplace, places orders and tracks delivery'],
    ['Middleman', 'Coordinates aggregation, transport and buyer connections'],
    ['Agriculture Officer', 'Publishes advisories and monitors districts'],
    ['Cold-Storage Operator', 'Receives, stores and releases produce batches'],
    ['Administrator', 'Manages users, roles and platform access']
  ];
  const changePassword = async e => {
    e.preventDefault();
    setPwMsg('');
    try {
      const res = await api('/auth/change-password', { method: 'POST', body: JSON.stringify(pwForm) });
      if (res.token) sessionStorage.setItem('fp_token', res.token);
      setPwForm({ currentPassword: '', newPassword: '' });
      setPwMsg(res.message);
      notifyToast('Password updated!');
    } catch (err) {
      setPwMsg(err.message);
      notifyToast(err.message, 'error');
    }
  };
  const exportData = async () => {
    try {
      const data = await api('/auth/me/export');
      downloadText('farmpulse-my-data-export.json', JSON.stringify(data, null, 2));
      notifyToast('Personal data export downloaded.');
    } catch (err) { notifyToast(err.message, 'error'); }
  };
  const deleteAccount = async e => {
    e.preventDefault();
    if (delConfirm !== 'DELETE') { notifyToast('Type DELETE to confirm account removal.', 'error'); return; }
    try {
      await api('/auth/delete-account', { method: 'DELETE', body: JSON.stringify(delPwd ? { password: delPwd } : {}) });
      notifyToast('Account and linked app records deleted.', 'info');
      logout();
    } catch (err) { notifyToast(err.message, 'error'); }
  };
  return (
    <>
      <Header eyebrow="STAKEHOLDER MANAGEMENT" title="Accounts & Privacy Controls" sub="Platform roles, password security, data export, and account deletion." />
      <div className="featuregrid">
        {roles.map(([role, description]) => (
          <div className="feature" key={role}><Users /><h3>{role}</h3><p>{description}</p></div>
        ))}
      </div>
      <div className="twocol">
        <div className="panel">
          <h3>Phone OTP Verification {profile?.phoneVerified && <span className="tag" style={{ background: '#e6f5ed', color: '#0d5f37' }}>✓ Verified</span>}</h3>
          <div className="formgrid">
            <label>Mobile Number (+91...)<input placeholder="+919876543210" value={phoneInput} onChange={e => setPhoneInput(e.target.value)} /></label>
            <label>6-digit OTP<input placeholder="123456" value={otpCode} onChange={e => setOtpCode(e.target.value)} /></label>
          </div>
          <div className="actions">
            <button type="button" className="btn outline" onClick={sendOtp}>Send OTP</button>
            <button type="button" className="btn" onClick={verifyOtp}>Verify OTP</button>
          </div>
        </div>
        <form className="panel" onSubmit={submitKyc}>
          <h3>KYC &amp; GSTIN {profile?.verifiedBadge && <span className="tag" style={{ background: '#e6f5ed', color: '#0d5f37' }}>✓ Verified Badge</span>}</h3>
          <p style={{ fontSize: '12px', marginTop: 0 }}>Status: <b>{profile?.kycStatus || 'unverified'}</b>{profile?.ratingCount > 0 ? ` · Rating: ${profile.ratingAvg}★ (${profile.ratingCount})` : ''}</p>
          <div className="formgrid">
            <label>Document Type<select value={kycForm.kycDocType} onChange={e => setKycForm({ ...kycForm, kycDocType: e.target.value })}><option>Aadhaar / Voter Ref</option><option>Mandi License</option><option>Trade License</option><option>PAN</option></select></label>
            <label>Document Reference<input value={kycForm.kycDocRef} onChange={e => setKycForm({ ...kycForm, kycDocRef: e.target.value })} /></label>
            <label>GSTIN (Optional, 15 chars)<input value={kycForm.gstin} onChange={e => setKycForm({ ...kycForm, gstin: e.target.value })} /></label>
          </div>
          <button className="btn">Submit KYC</button>
        </form>
      </div>
      <div className="twocol">
        <form className="panel" onSubmit={changePassword}>
          <h3>Change password</h3>
          <div className="formgrid">
            <label>Current password<input type="password" required value={pwForm.currentPassword} onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })} /></label>
            <label>New password (10+ chars)<input type="password" minLength={10} required value={pwForm.newPassword} onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })} /></label>
          </div>
          <button className="btn">Update password</button>
          {pwMsg && <p className="feedback">{pwMsg}</p>}
        </form>
        <div className="panel">
          <h3>Data portability &amp; retention</h3>
          <p>Download a JSON copy of your profile and linked FarmPulse records. Retention target: <b>{publicConfig?.dataRetentionDays || 365} days</b>.</p>
          <p style={{ fontSize: '12px' }}>Support: <b>{publicConfig?.supportEmail || 'Configure SUPPORT_EMAIL'}</b></p>
          <div className="actions">
            <button type="button" className="btn outline" onClick={exportData}><Download size={15} /> Export my data (JSON)</button>
            <a className="btn outline" href={publicConfig?.privacyUrl || '/privacy.html'}>Privacy notice</a>
          </div>
        </div>
      </div>
      <div className="panel">
        <h3>Account access</h3>
        <p>{demoMode ? 'Isolated review mode: demo roles are enabled for local evaluation only.' : 'Production mode: shared demo access is disabled. Provision private staff accounts via CLI.'}</p>
        {user?.role === 'admin' && <Link className="btn" to="/admin">Open account management</Link>}
      </div>
      <form className="panel deletionPanel" onSubmit={deleteAccount}>
        <h3>Delete your account and app data</h3>
        <p>This permanently deletes your account, farm/crop records, and uploaded photos. Encrypted backups follow the separate retention schedule.</p>
        <div className="formgrid">
          <label>Confirm password {demoMode ? '(optional in demo)' : '(required)'}<input type="password" required={!demoMode} value={delPwd} onChange={e => setDelPwd(e.target.value)} /></label>
          <label>Type DELETE to confirm<input required placeholder="DELETE" value={delConfirm} onChange={e => setDelConfirm(e.target.value)} /></label>
        </div>
        <button className="btn dangerAction" type="submit">Permanently delete my account</button>
      </form>
    </>
  );
}

function AdvancedPhasePage() {
  const [status] = useLoad('/advanced/status');
  const items = [
    ['22 Separate Crop Lifecycle Pages + Progress Bar', 'Completed', 'MongoDB API (/api/lifecycle) with owner-isolated CRUD'],
    ['Cold Storage & Transportation Pages', 'Completed', 'MongoDB API (/api/cold-storage, /api/transportation)'],
    ['Separate Orders & Tracking', 'Completed', '6-stage timeline, GPS link, demo-only alert log'],
    ['Database Connectivity Mode', status?.dbMode || 'Checking…', 'Production requires explicit MONGODB_URI (no silent local fallback)'],
    ['Crop Recommendation ML API (FastAPI)', status?.mlCropApi ? 'Connected' : 'Offline', 'ml/api.py (sample-trained RandomForest model)'],
    ['Live Weather & Irrigation API (Open-Meteo)', 'Active', 'GET /api/weather with Telangana district selector'],
    ['Live SMS Gateway (Twilio / MSG91)', status?.smsStatus || 'Checking', 'Provider-backed SMS/WhatsApp and FCM adapters; configure server credentials'],
    ['Online Payment Gateway', status?.paymentsStatus || 'Checking', 'Razorpay / UPI and Stripe Checkout with verified webhooks'],
    ['AI Disease Diagnosis', status?.diseaseStatus || 'Checking', 'Licensed vision provider, confidence threshold, and officer escalation'],
    ['Live Mandi Price API (data.gov.in)', status?.liveMandiApi ? 'Key configured' : 'Fallback data', 'GET /api/market/live-prices with MongoDB fallback'],
    ['Private Authenticated Chat', 'Completed', 'Server-enforced sender/role identity'],
    ['Leaf Image Upload & Moderation Queue', 'Completed', 'Magic-byte validation + auth-only serving + officer review']
  ];
  return (
    <>
      <Header eyebrow="ROADMAP & ARCHITECTURE" title="Advanced Phase" sub="Live backend, database, and ML integration status." />
      <div className="stats">
        <Stat label="Lifecycle DB records" value={status?.counts?.lifecycle ?? 0} />
        <Stat label="Cold-storage DB batches" value={status?.counts?.coldStorage ?? 0} />
        <Stat label="Shipments in DB" value={status?.counts?.shipments ?? 0} />
        <Stat label="SMS alerts logged" value={status?.counts?.smsAlerts ?? 0} />
        <Stat label="Leaf scans stored" value={status?.counts?.uploads ?? 0} />
      </div>
      <div className="panel">
        <DataTable
          heads={['Area', 'Status', 'Details']}
          rows={items.map(([a, s, d]) => [
            a,
            <span key={a} className="tag" style={{ background: ['Completed', 'Connected', 'Active', 'local', 'atlas'].includes(s) ? '#e6f5ed' : '#fef3c7', color: ['Completed', 'Connected', 'Active', 'local', 'atlas'].includes(s) ? '#0d5f37' : '#92400e' }}>{s}</span>,
            d
          ])}
        />
      </div>
    </>
  );
}

function EmergencyPage() {
  const [phone, setPhone] = useState('');
  const hospitals = [
    ['Govt. Area Hospital, Kodad', 'Kodad', '2 km', '08683-255108', 'https://www.google.com/maps/search/Government+Hospital+Kodad'],
    ['Suryapet District Hospital', 'Suryapet', '30 km', '08684-220108', 'https://www.google.com/maps/search/District+Hospital+Suryapet'],
    ['Nalgonda Govt. General Hospital', 'Nalgonda', '66 km', '08682-244108', 'https://www.google.com/maps/search/Government+General+Hospital+Nalgonda'],
    ['Miryalaguda Area Hospital', 'Miryalaguda', '44 km', '08689-244108', 'https://www.google.com/maps/search/Area+Hospital+Miryalaguda'],
    ['Osmania General Hospital', 'Hyderabad', '175 km', '040-24600146', 'https://www.google.com/maps/search/Osmania+General+Hospital+Hyderabad']
  ];
  const trigger = () => {
    notifyToast('FarmPulse does not send emergency alerts. Call the verified local emergency service directly.', 'error');
  };
  return (
    <>
      <Header eyebrow="FARMER SAFETY & EMERGENCY" title="Emergency information & nearby hospitals" sub="Reference information only. FarmPulse does not verify dispatch or send emergency calls or SMS alerts." />
      <div className="stats">
        <div className="stat"><span>Ambulance Emergency</span><strong style={{ color: '#dc2626' }}>108</strong><a className="smallbtn" href="tel:108">📞 Call 108 Now</a></div>
        <div className="stat"><span>Kisan Call Centre</span><strong>1800-180-1551</strong><a className="smallbtn" href="tel:18001801551">📞 Call Helpline</a></div>
        <div className="stat"><span>Police Emergency</span><strong>100</strong><a className="smallbtn" href="tel:100">📞 Call 100</a></div>
        <div className="stat"><span>Fire &amp; Rescue</span><strong>101</strong><a className="smallbtn" href="tel:101">📞 Call 101</a></div>
      </div>
      <div className="panel">
        <h3>Nearby Hospitals</h3>
        <DataTable heads={['Hospital', 'Location', 'Distance', 'Phone', 'Call', 'Directions']} rows={hospitals.map(([n, l, d, p, u]) => [n, l, d, p, <a key={'c-' + n} className="smallbtn" href={`tel:${p.replace(/[^0-9]/g, '')}`}>Call</a>, <a key={'m-' + n} className="smallbtn" href={u} target="_blank" rel="noreferrer">Google Maps ↗</a>])} />
      </div>
      <div className="panel">
        <h3>Emergency information. FarmPulse does not dispatch alerts.</h3>
        <div className="formgrid"><label>Family / Contact Mobile Number<input placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} /></label></div>
        <div className="actions">
          <button className="btn" onClick={trigger}>Show emergency notice</button>
          <a className="btn outline" href="https://www.google.com/maps/search/hospitals+near+me" target="_blank" rel="noreferrer">Find Hospitals Near Me ↗</a>
        </div>
      </div>
    </>
  );
}

function ReportsPage() {
  const [soilBookings] = usePersistedRecords('fp_soil_bookings');
  const [inputBookings] = usePersistedRecords('fp_input_bookings');
  const [coldBatches] = useLoad('/cold-storage');
  const [shipments] = useLoad('/transportation');

  const exportAllCsv = () => {
    const rows = [
      ...soilBookings.map(b => ['Soil Test', b.soil, b.date, '₹350', b.status]),
      ...inputBookings.map(b => [b.category, b.name, b.date, b.category === 'seeds' ? '₹450/kg' : '₹650/bag', b.status]),
      ...(coldBatches || []).map(c => ['Cold Storage', `${c.produce} (${c.batch})`, `${c.quantity} kg @ ${c.temperature}°C`, money((+c.quantity || 0) * 1.5) + '/mo', 'Stored']),
      ...(shipments || []).map(s => ['Transport', `${s.batch} (${s.from} → ${s.to})`, s.vehicle, '₹1,900+', s.status])
    ];
    exportCsv('farmpulse-bookings-report.csv', ['Type', 'Item', 'Date / Details', 'Price', 'Status'], rows);
    notifyToast('Exported bookings CSV!');
  };

  return (
    <>
      <Header
        eyebrow="REPORTS & ANALYTICS"
        title="Soil, Seeds, Cold Storage & Transport Reports"
        sub="Combined booking summary with PDF print and CSV export."
        action={<div className="actions"><button className="btn outline" onClick={exportAllCsv}><Download size={15} /> Export CSV</button><button className="btn" onClick={() => window.print()}>Print / PDF</button></div>}
      />
      <div className="stats">
        <Stat label="Soil Tests Booked" value={soilBookings.length} />
        <Stat label="Inputs Booked" value={inputBookings.length} />
        <Stat label="Cold-Storage Batches" value={(coldBatches || []).length} />
        <Stat label="Transport Shipments" value={(shipments || []).length} />
      </div>
      <div className="panel">
        <h3>Soil Test Bookings</h3>
        <DataTable heads={['Soil Type', 'Date', 'Price', 'Status', 'Report']} rows={soilBookings.map(b => [b.soil, b.date, '₹350', b.status, <button key={b.id} className="smallbtn" onClick={() => downloadText(`soil-${b.soil}.txt`, `FarmPulse Soil Test\nType: ${b.soil}\nDate: ${b.date}\nPrice: Rs. 350\nStatus: ${b.status}`)}>Download</button>])} />
      </div>
      <div className="panel">
        <h3>Seeds &amp; Fertilizers Bookings</h3>
        <DataTable heads={['Item', 'Category', 'Date', 'Price', 'Status']} rows={inputBookings.map(b => [b.name, b.category, b.date, b.category === 'seeds' ? '₹450 / kg' : '₹650 / bag', b.status])} />
      </div>
      <div className="panel">
        <h3>Cold Storage &amp; Transportation Summary (MongoDB)</h3>
        <DataTable
          heads={['Type', 'Item / Batch', 'Details', 'Est. Price', 'Status']}
          rows={[
            ...(coldBatches || []).map(c => ['Cold Storage', c.produce || c.batch, `${c.quantity} kg · ${c.temperature} °C`, money((+c.quantity || 0) * 1.5) + '/mo', 'Stored']),
            ...(shipments || []).map(s => ['Transport', s.batch, `${s.from} → ${s.to}`, '₹1,900+', s.status])
          ]}
        />
      </div>
    </>
  );
}

function CartPage() {
  const [cart, setCart] = useState(getCartItems);
  const [payMethod, setPayMethod] = useState('cod');
  const [upiId, setUpiId] = useState('farmer@upi');
  const [payeeName, setPayeeName] = useState('FarmPulse Farmer');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const persist = next => {
    setCart(next);
    localStorage.setItem('fp_cart', JSON.stringify(next));
    window.dispatchEvent(new Event('fp-cart-updated'));
  };

  const total = cart.reduce((s, x) => s + (x.price || 40) * (x.qty || 1), 0);
  const chgQty = (id, d) => persist(cart.map(x => x.id === id ? { ...x, qty: Math.max(1, (x.qty || 1) + d) } : x));
  const remove = id => persist(cart.filter(x => x.id !== id));

  const cleanUpi = upiId.trim();
  const upiUri = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(payeeName.trim() || 'FarmPulse Farmer')}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent('FarmPulse Order Settlement')}`;
  const upiQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`;

  const confirmOrder = async () => {
    if (!cart.length || busy) return;
    setBusy(true);
    setMsg('');
    try {
      const refId = 'FP-ORD-' + Date.now().toString().slice(-6);
      const methodLabel = payMethod === 'cod'
        ? 'Cash on Delivery / Pay-at-Mandi (₹0 fee)'
        : payMethod === 'upi_qr'
          ? `Direct UPI QR to ${cleanUpi} (₹0 gateway fee)`
          : 'Order Reservation Agreement (settle on pickup)';

      // Create real MongoDB orders for any marketplace listings in the cart
      let createdCount = 0;
      for (const item of cart) {
        if (item.listingId) {
          await api('/orders', {
            method: 'POST',
            body: JSON.stringify({
              listing: item.listingId,
              quantityKg: item.qty,
              message: `${methodLabel} · Ref ${refId}`
            })
          });
          createdCount += 1;
        }
      }

      const lines = cart.map(x => `${x.name} x${x.qty} = Rs.${x.price * x.qty}`).join('\n');
      downloadText(
        `agreement-${refId}.txt`,
        `FarmPulse Order Agreement & Settlement Receipt\nReference: ${refId}\nDate: ${new Date().toLocaleString('en-IN')}\nSettlement: ${methodLabel}\n\nItems:\n${lines}\n\nTotal Payable Directly to Farmer: Rs.${total}\nPlatform Gateway Fee: Rs.0 (Direct settlement)\n`
      );
      persist([]);
      const note = createdCount > 0
        ? `Confirmed! ${createdCount} order(s) saved in MongoDB & agreement ${refId} downloaded.`
        : `Order agreement ${refId} downloaded (${methodLabel}). Zero gateway fee.`;
      setMsg(note);
      notifyToast(note);
    } catch (error) {
      setMsg(error.message);
      notifyToast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header
        eyebrow="₹0 FEE DIRECT SETTLEMENT"
        title="Cart, Direct UPI QR & COD"
        sub="No paid payment gateway required — confirm orders with Cash on Delivery, Order Reservation Agreement, or a zero-fee Direct UPI QR code."
        action={<Link className="btn outline" to="/catalog">Continue Shopping</Link>}
      />
      {msg && <p className="feedback">{msg}</p>}
      <div className="panel">
        <DataTable
          heads={['Item', 'Category', 'Price', 'Quantity', 'Subtotal', 'Action']}
          rows={cart.map(x => [
            x.name, x.category, money(x.price),
            <div key={'q-' + x.id} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button className="smallbtn" onClick={() => chgQty(x.id, -1)}>-</button>
              <span>{x.qty}</span>
              <button className="smallbtn" onClick={() => chgQty(x.id, 1)}>+</button>
            </div>,
            money(x.price * x.qty),
            <button key={'r-' + x.id} className="smallbtn danger" onClick={() => remove(x.id)}>Remove</button>
          ])}
        />
        <div className="formgrid" style={{ marginTop: '16px' }}>
          <label>Free Settlement Method
            <select value={payMethod} onChange={e => setPayMethod(e.target.value)}>
              <option value="cod">Cash on Delivery / Pay-at-Mandi (₹0 fee)</option>
              <option value="upi_qr">Direct UPI QR Code (₹0 gateway fee)</option>
              <option value="agreement">Order Reservation &amp; PDF Agreement</option>
            </select>
          </label>
          {payMethod === 'upi_qr' && (
            <>
              <label>Farmer / Payee UPI ID<input placeholder="name@upi" value={upiId} onChange={e => setUpiId(e.target.value)} /></label>
              <label>Payee Name<input placeholder="FarmPulse Farmer" value={payeeName} onChange={e => setPayeeName(e.target.value)} /></label>
            </>
          )}
        </div>
        {payMethod === 'upi_qr' && total > 0 && cleanUpi && (
          <div className="notice" style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
            <img src={upiQrUrl} alt="Direct UPI QR Code" width="150" height="150" style={{ borderRadius: '10px', border: '1px solid #d1d5db', background: '#fff', padding: '6px' }} />
            <div>
              <b>Scan with GPay / PhonePe / Paytm (₹0 Gateway Fee)</b>
              <p style={{ margin: '6px 0' }}>Direct transfer to <b>{cleanUpi}</b> for <b>{money(total)}</b>.</p>
              <a className="smallbtn" href={upiUri}>Open UPI App ↗</a>
            </div>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ margin: 0 }}>Total: {money(total)} <small style={{ color: '#0d5f37', fontSize: '12px' }}>(₹0 gateway fee)</small></h3>
          <button className="btn" disabled={!cart.length || busy} onClick={confirmOrder}>
            {busy ? 'Confirming…' : 'Confirm Order & Download Agreement'}
          </button>
        </div>
      </div>
    </>
  );
}

export default function AppRoot() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
