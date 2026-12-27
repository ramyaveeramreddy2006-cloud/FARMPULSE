import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Sprout, Home, Leaf, Store, MessageCircle, ClipboardList, Bell, Users,
  LogOut, Menu, Mic, Send, Globe, Camera, Search, CloudRain, Trash2, Download
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line, CartesianGrid
} from 'recharts';
import districtsData from './districts.json';

const districtOptions = districtsData.map(x => x.name);
const API = '/api';

const pages = [
  ['Home', '/', 'home'],
  ['Dashboard', '/dashboard', 'dashboard'],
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

async function api(path, opts = {}) {
  const token = localStorage.getItem('fp_token');
  const headers = {
    ...(opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...opts.headers
  };
  const r = await fetch(API + path, { ...opts, headers });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function getCartItems() {
  try {
    return JSON.parse(localStorage.getItem('fp_cart') || '[]');
  } catch {
    return [];
  }
}

function addToCartGlobal(name, category, price = 40) {
  try {
    const c = getCartItems();
    const idx = c.findIndex(x => x.name === name);
    if (idx >= 0) c[idx].qty = (c[idx].qty || 1) + 1;
    else c.unshift({ id: Date.now() + Math.random(), name, category, price, qty: 1 });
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
  const [items, setItems] = useState([
    { id: 1, title: 'Order Update', text: 'Order #FP-1042 moved to Cold Storage Hub (Kodad).', time: '5 min ago', read: false },
    { id: 2, title: 'Cold Storage Alert', text: 'Batch Tomato-B4 holding steady at 4°C in Chamber 2.', time: '1 hr ago', read: false },
    { id: 3, title: 'Weather Advisory', text: 'Check Weather card on Dashboard for live irrigation advice.', time: '3 hrs ago', read: false }
  ]);
  const unread = items.filter(x => !x.read).length;
  return (
    <div style={{ position: 'relative' }}>
      <button className="iconbtn" onClick={() => setOpen(!open)} title="Notifications" style={{ position: 'relative' }}>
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
            <b>Notifications</b>
            <button className="smallbtn" onClick={() => setItems(x => x.map(i => ({ ...i, read: true })))}>Mark all read</button>
          </div>
          {items.map(n => (
            <div key={n.id} style={{ padding: '8px', borderRadius: '8px', marginBottom: '6px', background: n.read ? '#f9fafb' : '#e6f5ed' }}>
              <b style={{ fontSize: '12px' }}>{n.title}</b> <small style={{ opacity: 0.7 }}>· {n.time}</small>
              <div style={{ fontSize: '12px', marginTop: '2px' }}>{n.text}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WeatherBanner({ defaultDistrict = 'Hyderabad' }) {
  const [district, setDistrict] = useState(defaultDistrict);
  const [w, setW] = useState(null);
  useEffect(() => {
    let live = true;
    api('/weather?district=' + encodeURIComponent(district))
      .then(d => live && setW(d))
      .catch(() => {});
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
    try { return JSON.parse(localStorage.getItem('fp_user') || 'null'); } catch { return null; }
  });
  const [lang, setLang] = useState(() => localStorage.getItem('fp_lang') || 'English');
  const [toggle, setToggle] = useState(false);
  const [health, setHealth] = useState(null);
  const [authMode, setAuthMode] = useState(() => (loc.pathname === '/register' ? 'register' : 'login'));
  const t = langs[lang] || langs.English;

  useEffect(() => {
    if (loc.pathname === '/register') setAuthMode('register');
    else if (loc.pathname === '/login') setAuthMode('login');
  }, [loc.pathname]);

  useEffect(() => {
    api('/health').then(setHealth).catch(() => setHealth({ status: 'offline', database: 'disconnected', mlApi: 'offline' }));
  }, []);

  const logout = () => {
    localStorage.removeItem('fp_token');
    localStorage.removeItem('fp_user');
    setUser(null);
    notifyToast('Logged out successfully', 'info');
    nav('/');
  };

  const login = async (data, demoLogin = false) => {
    const x = await api(demoLogin ? '/demo/login' : '/auth/login', { method: 'POST', body: JSON.stringify(data) });
    localStorage.setItem('fp_token', x.token);
    localStorage.setItem('fp_user', JSON.stringify(x.user));
    setUser(x.user);
    notifyToast(`Welcome back, ${x.user.name}!`);
    nav('/dashboard');
  };

  if (!user && !['/review', '/release-readiness'].includes(loc.pathname)) {
    return (
      <div className="app">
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
        <main className="main">
          <AuthPage mode={authMode} setMode={setAuthMode} login={login} demoMode={health?.demoMode === true} />
        </main>
        <footer><a href="/privacy.html">Privacy</a> · <a href="/support.html">Support</a> · <a href="/delete-account.html">Delete account</a> · <Link to="/review">Company demo</Link></footer>
      </div>
    );
  }

  return (
    <div className="app">
      <ToastContainer />
      {health?.demoMode && <div className="demoBanner" role="status">DEMO INSTANCE · Sample accounts/data only · No real payments, SMS, or disease diagnosis</div>}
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
          <Globe size={17} />
          <select
            aria-label="Select language"
            value={lang}
            onChange={e => {
              setLang(e.target.value);
              localStorage.setItem('fp_lang', e.target.value);
              window.setAppLanguage && window.setAppLanguage(e.target.value);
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
          <span className="userpill">{user.name} · {user.role}</span>
          <button className="btn outline" onClick={logout} title="Logout"><LogOut size={16} /> Logout</button>
          <button className="iconbtn mobile" onClick={() => setToggle(!toggle)} aria-label="Toggle menu"><Menu /></button>
        </div>
      </header>
      <div className="shell">
        <aside className={toggle ? 'sidebar show' : 'sidebar'}>
          <div className="sidecap">{t.pagesCap}</div>
          {pages.map(([name, path], i) => (
            <Link
              key={path}
              onClick={() => setToggle(false)}
              className={loc.pathname === path ? 'navitem active' : 'navitem'}
              to={path}
            >
              <span className="num">{String(i + 1).padStart(2, '0')}</span>{name}
            </Link>
          ))}
          <div className="sidefoot">FarmPulse · WDMS / EWP<br />SDG 9 &amp; SDG 12</div>
        </aside>
        <main className="main">
          <RoutesView user={user} login={login} logout={logout} setAuthMode={setAuthMode} lang={lang} t={t} demoMode={health?.demoMode === true} />
        </main>
      </div>
      <Assistant lang={lang} t={t} />
      <nav className="bottomnav">
        <Link to="/"><Home size={20} /><span>Home</span></Link>
        <Link to="/catalog"><Leaf size={20} /><span>Categories</span></Link>
        <Link to="/orders"><ClipboardList size={20} /><span>Orders</span></Link>
        <Link to="/accounts"><Users size={20} /><span>Account</span></Link>
        <Link to="/cart"><Store size={20} /><span>Cart{cartCount > 0 ? ` (${cartCount})` : ''}</span></Link>
      </nav>
      <footer><a href="/privacy.html">Privacy</a> · <a href="/support.html">Support</a> · <a href="/delete-account.html">Delete account</a> · <Link to="/review">Company demo</Link> · Agriculture advice is indicative; verify locally.</footer>
    </div>
  );
}

function CompanyReviewPage({ user, login, demoMode }) {
  const [health, setHealth] = useState(null);
  useEffect(() => { api('/health').then(setHealth).catch(() => setHealth({ status: 'offline', database: 'disconnected', mlApi: 'offline' })); }, []);
  const steps = [
    ['Start with honest status', '/release-readiness', 'Check integrations and release blockers before judging demo screens.'],
    ['Compare stakeholder roles', '/login', 'Use isolated demo accounts only; create role-specific review accounts outside production.'],
    ['Walk through farm workflows', '/dashboard', 'Review farm, crop, soil, finance and indicative suggestions.'],
    ['Review marketplace and operations', '/marketplace', 'Inspect listings, orders, logistics, support and checkout disclosures.'],
    ['Finish privacy and release review', '/release-readiness', 'Check privacy, deletion, support and Play Store readiness items.']
  ];
  const jump = path => { if (path === '/login' && !user) window.location.assign('/login'); else window.location.assign(path); };
  return <>
    <Header eyebrow="STAKEHOLDER WALKTHROUGH" title="Company review demo" sub="A guided walkthrough with seeded sample data, visible service status, and clear demo-only limitations." action={<Link className="btn outline" to="/release-readiness">Release readiness</Link>} />
    <div className="notice demoNotice"><b>Evaluation environment only.</b> Demo role access is for isolated review. Never enter customer, payment, health or sensitive farm data here.</div>
    <div className="stats">
      <Stat label="Environment" value={health?.demoMode ? 'Demo' : 'Unknown'} sub="Seeded accounts must stay isolated" />
      <Stat label="Database" value={health?.database || 'Checking'} sub={health?.dbMode || 'Connection mode'} />
      <Stat label="Crop model API" value={health?.mlApi || 'Checking'} sub="Predictions are indicative sample output" />
      <Stat label="Payment, SMS, diagnosis" value="Not live" sub="No payment captured, message sent or disease diagnosis" />
    </div>
    <div className="panel"><h2>Five-step review path</h2><ol className="reviewsteps">{steps.map(([title, path, detail], index) => <li key={path}><b>{index + 1}. {title}</b><p>{detail}</p><button className="btn outline" onClick={() => jump(path)}>Open {path === '/login' ? 'role selection' : title.toLowerCase()} →</button></li>)}</ol></div>
    {demoMode && !user && <div className="panel"><h2>Role-based review access</h2><p>One-click role access is enabled only on the isolated local review instance. Never expose this demo instance to the public internet.</p><div className="demo-roles">{demoAccounts.map(role => <button className="demo-role-btn" key={role} onClick={() => login({ role }, true)}>Review as {role}</button>)}</div></div>}
    <div className="panel"><h2>Integration boundaries</h2><ul><li>Checkout creates a local demo receipt; no payment provider charges a payment.</li><li>SMS is logged as a demo record; no message is transmitted.</li><li>Leaf uploads are stored; no disease diagnosis is generated.</li><li>Crop model predictions are trained on sample data and are not agronomic guarantees.</li></ul><p>Use the release-readiness page for unresolved company, privacy, provider, device and store checks.</p></div>
  </>;
}

function ReleaseReadinessPage() {
  const checks = [
    ['Company identity and contact', 'Privacy, deletion and support templates still have organization and contact placeholders.'],
    ['Production access', 'Remove shared demo login, disable seeded demo identities and set unique strong secrets.'],
    ['API and transport security', 'Configure public HTTPS, secure deployment, data retention, backups and role-by-role authorization review.'],
    ['Provider integrations', 'Payment, SMS and disease-analysis adapters are not implemented; demo placeholders are labeled.'],
    ['Data safety and privacy', 'Verify actual analytics, storage, location, image, microphone and vendor data handling. Complete applicable store disclosures.'],
    ['Android release', 'Build and sign the reviewed application bundle; test upgrades and accessibility on real Android devices.'],
    ['Store listing', 'Company must verify audience, content rating, app details, assets, policy links and current Play Console requirements.'],
    ['Agriculture and emergency claims', 'Validate advice, district information, phone numbers and local regulatory requirements with responsible experts.']
  ];
  return <><Header eyebrow="PRE-RELEASE REVIEW" title="Release readiness" sub="A practical review checklist. Checklist completion is not Play Store approval or a security certification." /><div className="notice"><b>Not production approved.</b> Public company contact, final privacy policy, deletion handling, deployed HTTPS backend, policy review, real-device tests and Play Console submission remain company responsibilities.</div><div className="panel"><h2>Release blockers and evidence</h2><div className="releaseChecks">{checks.map(([title, detail]) => <article key={title}><span className="releaseStatus">Company action</span><h3>{title}</h3><p>{detail}</p></article>)}</div><p><a href="/privacy.html">Privacy notice template</a> · <a href="/delete-account.html">Account deletion instructions template</a> · <a href="/support.html">Support template</a></p><p>Full review materials: <code>resources/company-review-flow.json</code> and <code>resources/play-release-checklist.csv</code>.</p></div></>;
}

function RoutesView({ user, login, logout, setAuthMode, lang, t, demoMode }) {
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
    case '/review': return <CompanyReviewPage user={user} login={login} demoMode={demoMode} />;
    case '/release-readiness': return <ReleaseReadinessPage />;
    case '/register': return <AuthPage mode="register" setMode={setAuthMode} login={login} demoMode={demoMode} />;
    case '/login': return <AuthPage mode="login" setMode={setAuthMode} login={login} demoMode={demoMode} />;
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
    case '/accounts': return <AccountsPage user={user} logout={logout} />;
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
      <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '12px 14px', background: '#0f3822', borderRadius: '14px', marginBottom: '16px', alignItems: 'center' }}>
        {[
          ['🏠 Home', '/'], ['🥦 Vegetables', '/catalog?tab=vegetables'], ['🍎 Fruits', '/catalog?tab=fruits'],
          ['🌱 Seeds', '/inputs'], ['🧪 Soil Test', '/soil-library'], ['❄️ Cold Storage', '/cold-storage'],
          ['🚚 Transport', '/transportation'], ['📦 Track', '/tracking'], ['🛒 Cart', '/cart'], ['🚨 108 Help', '/emergency']
        ].map(([label, to]) => (
          <Link key={label} to={to} style={{ background: '#ffffff', color: '#0f3822', padding: '8px 14px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            {label}
          </Link>
        ))}
      </div>
      <section className="hero">
        <div className="heroText">
          <span className="tag">FARM SMARTER · GROW BETTER</span>
          <h1>{t.welcome}.<br /><em>Better farming starts here.</em></h1>
          <p>Manage your farm, understand your soil, explore crop guidance and connect directly with buyers — all in one place.</p>
          <div className="actions">
            <Link className="btn" to="/dashboard">Open dashboard</Link>
            <Link className="btn outline" to="/marketplace">Explore marketplace</Link>
          </div>
          <div className="heroStats">
            <span><b>6</b> User roles</span>
            <span><b>48</b> App views &amp; stages</span>
            <span><b>33</b> Telangana districts</span>
          </div>
        </div>
        <div className="heroVisual">
          <img src="/data/images/vegetables-real/tomato.jpg" alt="Fresh tomatoes" />
          <div className="floatcard">
            <Sprout />
            <span><b>Farm insights</b><small>Records, crops &amp; market</small></span>
          </div>
        </div>
      </section>
      <div className="sectionTitle">
        <div>
          <div className="eyebrow">ONE CONNECTED ECOSYSTEM</div>
          <h2>Everything your farm needs</h2>
        </div>
      </div>
      <div className="featuregrid">
        {[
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

function AuthPage({ mode, setMode, login, demoMode }) {
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'farmer', district: 'Hyderabad', privacyConsent: false });
  const [msg, setMsg] = useState('');
  const [isErr, setIsErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setIsErr(false);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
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
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        {mode === 'register' && (
          <>
            <label>Full name<input name="name" required value={form.name} onChange={change} /></label>
            <label>Mobile number<input name="phone" inputMode="tel" value={form.phone} onChange={change} /></label>
            <label>Account type
              <select name="role" value={form.role} onChange={change}>
                <option value="farmer">Farmer</option>
                <option value="buyer">Buyer</option>
                <option value="middleman">Middleman</option>
                <option value="cold_storage">Cold Storage Operator</option>
              </select>
            </label>
            <label>District
              <select name="district" value={form.district} onChange={change}>
                {districtOptions.map(d => <option key={d}>{d}</option>)}
              </select>
            </label>
          </>
        )}
        <label>Email address<input name="email" type="email" required value={form.email} onChange={change} /></label>
        <label>Password<input name="password" type="password" minLength={10} required value={form.password} onChange={change} /></label>
        {mode === 'register' && <label className="privacyConsent"><input name="privacyConsent" type="checkbox" required checked={form.privacyConsent} onChange={e => setForm({ ...form, privacyConsent: e.target.checked })} /> I have reviewed the <a href="/privacy.html" target="_blank" rel="noreferrer">privacy notice draft</a>. This acknowledgement is for local review only; obtain and publish the approved policy before production.</label>}
        <button className="btn full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}</button>
        {msg && <p className="feedback" style={{ color: isErr ? '#dc2626' : '#16834d' }}>{msg}</p>}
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
        <p className="authLegal">By using FarmPulse, review the <a href="/privacy.html">Privacy Notice</a> and <a href="/support.html">Support information</a>. Do not enter sensitive information in demo mode.</p>
        <div className="auth-switch">
          {mode === 'login' ? (
            <>New here? <button type="button" onClick={() => { setMode && setMode('register'); nav('/register'); }}>Create an account</button></>
          ) : (
            <>Already have an account? <button type="button" onClick={() => { setMode && setMode('login'); nav('/login'); }}>Sign in</button></>
          )}
        </div>
      </form>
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
    api('/catalog/vegetables').then(x => setVegs((x || []).slice(0, 8))).catch(() => {});
    api('/catalog/fruits').then(x => setFruits((x || []).slice(0, 8))).catch(() => {});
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
              <img src={'/data/' + x.image} alt={x.name} style={{ objectFit: 'cover' }} loading="lazy" />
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
              <img src={'/data/' + x.image} alt={x.name} style={{ objectFit: 'cover' }} loading="lazy" />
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
                  <Bar dataKey="expense" fill="#e5a13b" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="revenue" fill="#12834d" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="notice">No expense or sale activity is recorded for your account yet.</div>}
        </div>
        <div className="panel">
          <h3>Crop-wise profit and loss</h3>
          <DataTable
            heads={['Crop', 'Expense', 'Revenue', 'Profit / Loss']}
            rows={(data?.cropSummary || []).map(x => [x.crop, money(x.expense), money(x.revenue), money(x.profit)])}
          />
        </div>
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
            <img src={'/data/' + x.image} alt={x.name} loading="lazy" />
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
    }
  }, [dist, crop, liveMode]);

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
        sub="Browse all 33 Telangana districts, filter by crop, or try live Agmarknet feed."
        action={
          <button className={liveMode ? 'btn' : 'btn outline'} onClick={() => setLiveMode(!liveMode)}>
            {liveMode ? 'Showing Live Feed (Switch to Local)' : 'Try Live Agmarknet API'}
          </button>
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
            <img src="/data/images/vegetables-real/tomato.jpg" alt={x.cropName} style={{ objectFit: 'cover' }} />
            <div style={{ flex: 1 }}>
              <h3>{x.cropName}</h3>
              <b>{money(x.pricePerKg)} / kg</b>
              <p>{x.quantityKg} kg available · {x.district}</p>
              <small>Farmer: {x.owner?.name || 'Farm owner'}</small>
              <div className="orderrow" style={{ flexWrap: 'wrap' }}>
                <input type="number" min="1" max={x.quantityKg} value={qty[x._id] || 1} onChange={e => setQty({ ...qty, [x._id]: e.target.value })} />
                <button className="btn" onClick={() => order(x)}>Place order</button>
                <button className="btn outline" onClick={() => { addToCartGlobal(x.cropName, 'Marketplace', x.pricePerKg); notifyToast(`Added ${x.cropName} to cart!`); }}>+ Cart</button>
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

  const loadChat = useCallback(() => api('/chat?room=general').then(setMsgs).catch(() => {}), []);
  const loadScans = useCallback(() => api('/disease/scans').then(setScans).catch(() => {}), []);

  useEffect(() => {
    loadChat();
    loadScans();
    const id = setInterval(loadChat, 3000);
    return () => clearInterval(id);
  }, [loadChat, loadScans]);

  const sendChat = async e => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api('/chat', { method: 'POST', body: JSON.stringify({ sender, role, text, room: 'general' }) });
      setText('');
      loadChat();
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
      <Header title="Farmer–buyer interaction & live chat" sub="Private authenticated chat and image storage. Uploaded photos are not diagnosed; no disease result is produced." />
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
            <button className="btn" disabled={busy}>{busy ? 'Uploading…' : 'Upload image for analysis'}</button>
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
              <b style={{ fontSize: '12px' }}>Recent Uploaded Scans ({scans.length})</b>
              <div className="scan-grid">
                {scans.slice(0, 6).map(s => (
                  <div key={s._id} className="scan-card">
                    <img src={s.imageUrl} alt={s.originalName} loading="lazy" />
                    <div><b>{s.originalName}</b><br /><span>{new Date(s.createdAt).toLocaleDateString()}</span></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
        <div className="panel">
          <MessageCircle />
          <h3>Live Multi-Role Chat (Farmer · Buyer · Middleman)</h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <input placeholder="Your name" value={sender} onChange={e => setSender(e.target.value)} style={{ flex: 1 }} />
            <select value={role} onChange={e => setRole(e.target.value)}>
              <option>Farmer</option><option>Buyer</option><option>Middleman</option><option>Officer</option>
            </select>
          </div>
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
  const update = async (id, status) => {
    try {
      await api('/orders/' + id, { method: 'PATCH', body: JSON.stringify({ status }) });
      reload();
      notifyToast(`Order marked ${status}`);
    } catch (e) {
      notifyToast(e.message, 'error');
    }
  };
  return (
    <>
      <Header
        title="Orders"
        sub="Review orders and update fulfillment status. Use Order Tracking for live delivery progress."
        action={<div className="actions"><Link className="btn" to="/marketplace">+ New Order</Link><Link className="btn outline" to="/tracking">Live Tracking →</Link></div>}
      />
      <div className="panel">
        <DataTable
          heads={['Order', 'Produce', 'Quantity', 'Buyer', 'Farmer', 'Status', 'Action', 'Track']}
          rows={(data || []).map(x => [
            String(x._id).slice(-6).toUpperCase(),
            x.listing?.cropName || 'Produce',
            x.quantityKg + ' kg',
            x.buyer?.name || '—',
            x.farmer?.name || '—',
            x.status,
            <select key={x._id} value={x.status} onChange={e => update(x._id, e.target.value)}>
              <option>Pending</option><option>Accepted</option><option>Rejected</option><option>Completed</option>
            </select>,
            <Link key={'t-' + x._id} className="smallbtn" to="/tracking">Track →</Link>
          ])}
        />
      </div>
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
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [district, setDistrict] = useState('All');
  const [crop, setCrop] = useState('All crops');
  const [msg, setMsg] = useState('');

  useEffect(() => { api('/admin/stats').then(setStats).catch(e => setMsg(e.message)); }, []);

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
      <Header title="Agricultural officer dashboard" sub="Monitor platform reach and publish district-level advisories." />
      <div className="stats">
        <Stat label="Farmers" value={stats?.farmers} />
        <Stat label="Buyers" value={stats?.buyers} />
        <Stat label="Farms" value={stats?.farms} />
        <Stat label="Advisories" value={stats?.advisories} />
        <Stat label="Orders" value={stats?.orders} />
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
    </>
  );
}

function AdminPage() {
  const [data, , reload] = useLoad('/admin/users');
  const [msg, setMsg] = useState('');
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
          heads={['Name', 'Email', 'Role', 'District', 'Status', 'Action']}
          rows={(data || []).map(x => [
            x.name, x.email, x.role, x.district, x.active ? 'Active' : 'Disabled',
            <button key={x._id} className="smallbtn" onClick={() => toggle(x)}>{x.active ? 'Disable' : 'Enable'}</button>
          ])}
        />
        {msg && <p className="feedback">{msg}</p>}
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
                <img src={'/data/' + x.image} alt={x.name} style={{ objectFit: 'cover' }} loading="lazy" />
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
              {x.image && <img src={'/data/' + x.image} alt={x.name} style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', marginBottom: '8px' }} loading="lazy" />}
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
              <img src={'/data/images/soils-real/' + file} alt={name} style={{ objectFit: 'cover' }} loading="lazy" />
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
          heads={['Batch', 'Vehicle', 'Route', 'Driver', 'Status', 'Action']}
          rows={records.map(x => [
            x.batch, x.vehicle, `${x.from} → ${x.to}`, x.driver || '—',
            <select key={x._id} value={x.status} onChange={e => updateStatus(x._id, e.target.value)}>
              <option>Scheduled</option><option>In transit</option><option>Delivered</option><option>Delayed</option>
            </select>,
            <button key={'d-' + x._id} className="smallbtn danger" onClick={() => del(x._id)}>Delete</button>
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
  const [smsPhone, setSmsPhone] = useState('');
  const [channels, setChannels] = useState({ sms: true, push: true, whatsapp: false });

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
      const res = await api('/alerts/sms', { method: 'POST', body: JSON.stringify({ order: orderId, phone: smsPhone || 'Registered mobile', channels: ch, message }) });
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
          <div className="formgrid">
            <label>Mobile Number<input placeholder="+91 98765 43210" value={smsPhone} onChange={e => setSmsPhone(e.target.value)} /></label>
          </div>
          <div style={{ display: 'flex', gap: '1rem', margin: '0.75rem 0', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" checked={channels.sms} onChange={e => setChannels({ ...channels, sms: e.target.checked })} /> SMS</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" checked={channels.push} onChange={e => setChannels({ ...channels, push: e.target.checked })} /> Push</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" checked={channels.whatsapp} onChange={e => setChannels({ ...channels, whatsapp: e.target.checked })} /> WhatsApp</label>
          </div>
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

function AccountsPage({ logout }) {
  const roles = [
    ['Farmer', 'Creates farms/crops, manages production and fulfils orders'],
    ['Buyer', 'Browses marketplace, places orders and tracks delivery'],
    ['Middleman', 'Coordinates aggregation, transport and buyer connections'],
    ['Agriculture Officer', 'Publishes advisories and monitors districts'],
    ['Cold-Storage Operator', 'Receives, stores and releases produce batches'],
    ['Administrator', 'Manages users, roles and platform access']
  ];
  return (
    <>
      <Header eyebrow="STAKEHOLDER MANAGEMENT" title="Accounts" sub="Platform roles and account responsibilities." />
      <div className="featuregrid">
        {roles.map(([role, description]) => (
          <div className="feature" key={role}><Users /><h3>{role}</h3><p>{description}</p></div>
        ))}
      </div>
      <div className="panel">
        <h3>Account access</h3>
        <p>Demo accounts are seeded for all 6 stakeholder roles. Admins can enable or disable user accounts in Admin Dashboard.</p>
        <Link className="btn" to="/admin">Open account management</Link>
      </div>
      <div className="panel deletionPanel">
        <h3>Delete your account and app data</h3>
        <p>This permanently removes your account and linked FarmPulse records. Backup retention is controlled separately by the service owner.</p>
        <button className="btn dangerAction" onClick={async () => {
          if (!window.confirm('Permanently delete your FarmPulse account and linked records? This cannot be undone.')) return;
          try { await api('/auth/delete-account', { method: 'DELETE' }); notifyToast('Account and linked app records deleted.', 'info'); logout(); }
          catch (e) { notifyToast(e.message, 'error'); }
        }}>Permanently delete my account</button>
      </div>
    </>
  );
}

function AdvancedPhasePage() {
  const [status] = useLoad('/advanced/status');
  const items = [
    ['22 Separate Crop Lifecycle Pages + Progress Bar', 'Completed', 'MongoDB API (/api/lifecycle) with status updates'],
    ['Cold Storage & Transportation Pages', 'Completed', 'MongoDB API (/api/cold-storage, /api/transportation)'],
    ['Separate Orders & Tracking + SMS Alert Log', 'Completed', '6-stage timeline, GPS map, and /api/alerts/sms'],
    ['Database Connectivity Mode', status?.dbMode || 'Checking…', 'Auto-fallback: Atlas → Local MongoDB (127.0.0.1:27017)'],
    ['Crop Recommendation ML API (FastAPI)', status?.mlCropApi ? 'Connected' : 'Offline', 'ml/api.py (RandomForest) integrated into /api/suggest'],
    ['Live Weather & Irrigation API (Open-Meteo)', 'Active', 'GET /api/weather with Telangana district selector'],
    ['Live SMS Gateway (Twilio / MSG91)', status?.smsGateway ? 'Connected' : 'API Ready', 'Add TWILIO_* or MSG91_AUTH_KEY in server/.env'],
    ['Live Mandi Price API (data.gov.in)', status?.liveMandiApi ? 'Connected' : 'API Ready', 'GET /api/market/live-prices with MongoDB fallback'],
    ['Multi-role Live Chat', 'Completed', 'MongoDB chat (Farmer, Buyer, Middleman, Officer)'],
    ['Leaf Image Upload & Scan History', 'Completed', 'Multer upload + GET /api/disease/scans history gallery']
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
  const [payMethod, setPayMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('');
  const [msg, setMsg] = useState('');

  const persist = next => {
    setCart(next);
    localStorage.setItem('fp_cart', JSON.stringify(next));
    window.dispatchEvent(new Event('fp-cart-updated'));
  };

  const total = cart.reduce((s, x) => s + (x.price || 40) * (x.qty || 1), 0);
  const chgQty = (id, d) => persist(cart.map(x => x.id === id ? { ...x, qty: Math.max(1, (x.qty || 1) + d) } : x));
  const remove = id => persist(cart.filter(x => x.id !== id));

  const checkout = () => {
    if (!cart.length) return;
    const orderId = 'DEMO-' + Date.now().toString().slice(-6);
    const text = cart.map(x => `${x.name} x${x.qty} = Rs.${x.price * x.qty}`).join('\n');
    downloadText(`demo-order-${orderId}.txt`, `FarmPulse Demo Order\nOrder ID: ${orderId}\nSelected option: ${payMethod}${payMethod === 'UPI' ? ` (${upiId})` : ''}\n\n${text}\n\nDisplayed total: Rs.${total}\nDEMO ONLY — no payment was processed and no order was placed.`);
    setMsg(`Demo receipt ${orderId} downloaded. No payment was processed and no order was placed.`);
    notifyToast('Demo receipt downloaded; no payment was processed.', 'info');
  };

  return (
    <>
      <Header
        eyebrow="SHOPPING CART & PAYMENTS"
        title="Cart · Demo receipt only"
        sub="Review your cart. Checkout downloads a demo receipt only; no payment is processed and no order is placed."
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
          <label>Payment Method
            <select value={payMethod} onChange={e => setPayMethod(e.target.value)}>
              <option>UPI (display only)</option><option>Razorpay (not connected)</option><option>Cash on delivery (display only)</option>
            </select>
          </label>
          {payMethod === 'UPI (display only)' && <p className="notice">UPI checkout is not connected. Do not enter a real payment address; the demo receipt does not collect or process money.</p>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ margin: 0 }}>Total: {money(total)}</h3>
          <button className="btn" disabled={!cart.length} onClick={checkout}>Download demo receipt · no charge</button>
        </div>
      </div>
    </>
  );
}

export default App;
