import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';

const DISTRICTS = ['Hyderabad', 'Rangareddy', 'Warangal', 'Nalgonda', 'Suryapet', 'Khammam', 'Nizamabad', 'Karimnagar', 'Adilabad', 'Mahabubnagar', 'Medak', 'Siddipet', 'Sangareddy'];

// 1. Live IoT Telemetry Simulator + Real-Time Breach Chart
export function IoTSimulatorPage({ api, notifyToast }) {
  const [batches, setBatches] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [readings, setReadings] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [lastBreach, setLastBreach] = useState(null);
  const timerRef = useRef(null);

  const loadBatches = useCallback(() => {
    api('/cold-storage').then(rows => {
      setBatches(rows || []);
      if (rows?.length && !selectedId) setSelectedId(rows[0]._id);
    }).catch(() => {});
  }, [api, selectedId]);

  const loadReadings = useCallback(id => {
    api('/next/iot/readings-latest' + (id ? `?batchId=${id}` : '')).then(setReadings).catch(() => {});
  }, [api]);

  useEffect(() => { loadBatches(); }, [loadBatches]);
  useEffect(() => { loadReadings(selectedId); }, [loadReadings, selectedId]);

  const emitReading = useCallback(async (forceBreach = false) => {
    try {
      const res = await api('/next/iot/simulate', {
        method: 'POST',
        body: JSON.stringify({ batchId: selectedId || undefined, forceBreach })
      });
      if (res.breached) {
        setLastBreach(`BREACH: ${res.batch.batch} hit ${res.reading.temperature}°C (safe ${res.batch.minTemp}–${res.batch.maxTemp}°C)`);
        notifyToast(`Cold-storage breach alert: ${res.batch.batch} (${res.reading.temperature}°C)!`, 'error');
      } else {
        setLastBreach(null);
        if (!streaming) notifyToast(`Normal reading logged: ${res.reading.temperature}°C, ${res.reading.humidity}%`);
      }
      loadReadings(selectedId || res.batch._id);
      loadBatches();
    } catch (err) {
      notifyToast(err.message, 'error');
      setStreaming(false);
    }
  }, [api, selectedId, streaming, notifyToast, loadReadings, loadBatches]);

  useEffect(() => {
    if (streaming) {
      emitReading(false);
      timerRef.current = setInterval(() => emitReading(false), 5000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [streaming, emitReading]);

  const chartData = readings.map(r => ({
    time: new Date(r.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    temperature: r.temperature,
    humidity: r.humidity
  }));

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">HARDWARE BRIDGE · ESP32 / ESP8266 READY</div>
          <h1>Live IoT Telemetry Simulator</h1>
          <p>Stream simulated readings into MongoDB (`sensorreadings`) using the exact same pipeline your ESP8266/ESP32 hardware will use on Wednesday.</p>
        </div>
        <div className="actions">
          <button className={streaming ? 'btn dangerAction' : 'btn'} onClick={() => setStreaming(s => !s)}>
            {streaming ? 'Stop Auto-Stream' : 'Start Auto-Stream (5s)'}
          </button>
          <button className="btn outline" onClick={() => emitReading(false)}>Send Normal Reading</button>
          <button className="btn dangerAction" onClick={() => emitReading(true)}>Simulate Breach Spike (&gt;10°C)</button>
        </div>
      </div>

      {lastBreach && (
        <div className="offline-banner" style={{ borderRadius: '10px', marginBottom: '14px' }} role="alert">
          🚨 {lastBreach} — Alert logged in MongoDB &amp; broadcast via Socket.IO
        </div>
      )}

      <div className="panel">
        <div className="toolbar">
          <label className="inlinefilter" style={{ margin: 0 }}>
            Target Cold-Storage Batch
            <select value={selectedId} onChange={e => setSelectedId(e.target.value)}>
              {batches.map(b => <option key={b._id} value={b._id}>{b.produce} ({b.batch}) — {b.chamber}</option>)}
            </select>
          </label>
          <span className="tag">{readings.length} readings logged in MongoDB</span>
        </div>
        <div className="chart tall">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="temperature" stroke="#dc2626" strokeWidth={2.5} name="Temp (°C)" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="humidity" stroke="#087443" strokeWidth={2} name="Humidity (%)" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <h3>Sample Leaf Disease Demo (Offline Judge Preview)</h3>
        <p style={{ fontSize: '12px', color: '#586b5e', marginTop: 0 }}>Click a sample leaf card to walk judges through confidence scoring &amp; automatic agriculture officer escalation without needing a paid API key.</p>
        <div className="featuregrid">
          {[
            ['Healthy Tomato Leaf', 94, 'No action needed', false],
            ['Early Blight (Target Spot)', 82, 'Prune lower leaves + officer confirmation', false],
            ['Late Blight (Suspected)', 54, 'Below 70% threshold → Auto-escalated to Officer', true],
            ['Leaf Rust / Ambiguous', 41, 'Below 70% threshold → Auto-escalated to Officer', true]
          ].map(([label, conf, note, escalated]) => (
            <button
              key={label}
              type="button"
              className="feature"
              style={{ textAlign: 'left', cursor: 'pointer', border: escalated ? '1px solid #fecaca' : undefined }}
              onClick={() => notifyToast(`${label}: ${conf}% confidence — ${note}`, escalated ? 'error' : 'success')}
            >
              <span className="tag" style={{ background: escalated ? '#fef2f2' : '#e6f5ed', color: escalated ? '#b91c1c' : '#0d5f37' }}>
                {escalated ? 'Escalated' : 'Preliminary'}
              </span>
              <h3>{label}</h3>
              <div className="ml-bar-wrap"><div className="ml-bar" style={{ width: `${conf}%`, background: escalated ? '#dc2626' : '#087443' }} /></div>
              <small>{conf}% confidence · {note}</small>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// 2. Interactive Click-to-Draw Field Map (works 100% offline!)
export function FieldMapDrawer({ api, notifyToast }) {
  const [points, setPoints] = useState([]);
  const [name, setName] = useState('Demo Plot A');
  const [crop, setCrop] = useState('Tomato');
  const [district, setDistrict] = useState('Hyderabad');

  const handleClick = e => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const lat = Number((17.39 - y * 0.015).toFixed(5));
    const lng = Number((78.48 + x * 0.015).toFixed(5));
    setPoints(p => [...p, { x: x * 400, y: y * 220, lat, lng }]);
  };

  const estAcres = points.length >= 3 ? Number((Math.abs(points.reduce((acc, p, i) => {
    const n = points[(i + 1) % points.length];
    return acc + (p.x * n.y - n.x * p.y);
  }, 0)) / 2 / 4200).toFixed(2)) : 0;

  const savePolygon = async () => {
    if (points.length < 3) { notifyToast('Click at least 3 corners on the map first.', 'error'); return; }
    try {
      await api('/next/ndvi/fields', {
        method: 'POST',
        body: JSON.stringify({ name, crop, district, coordinates: points.map(p => [p.lat, p.lng]), areaAcres: estAcres })
      });
      notifyToast(`Saved "${name}" (${estAcres} acres) to MongoDB!`);
      setPoints([]);
    } catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <div className="panel">
      <h3>Click-to-Draw Field Boundary (Offline Interactive Canvas)</h3>
      <div className="formgrid" style={{ marginBottom: '10px' }}>
        <label>Field Name<input value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Crop<select value={crop} onChange={e => setCrop(e.target.value)}><option>Tomato</option><option>Rice</option><option>Maize</option><option>Cotton</option><option>Chilli</option></select></label>
        <label>District<select value={district} onChange={e => setDistrict(e.target.value)}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
        <div style={{ display: 'flex', alignItems: 'end', gap: '8px' }}>
          <button type="button" className="btn" onClick={savePolygon}>Save ({estAcres} ac)</button>
          <button type="button" className="btn outline" onClick={() => setPoints([])}>Clear</button>
        </div>
      </div>
      <svg
        viewBox="0 0 400 220"
        onClick={handleClick}
        style={{ width: '100%', height: '220px', background: 'linear-gradient(135deg,#dcefdc,#eaf6e4)', border: '1px solid #b7d7bc', borderRadius: '10px', cursor: 'crosshair' }}
      >
        {[40, 80, 120, 160, 200, 240, 280, 320, 360].map(x => <line key={'vx' + x} x1={x} y1={0} x2={x} y2={220} stroke="#cde5d0" strokeWidth="1" />)}
        {[44, 88, 132, 176].map(y => <line key={'hy' + y} x1={0} y1={y} x2={400} y2={y} stroke="#cde5d0" strokeWidth="1" />)}
        {points.length >= 2 && (
          <polygon
            points={points.map(p => `${p.x},${p.y}`).join(' ')}
            fill="rgba(18, 131, 77, 0.28)"
            stroke="#0f3822"
            strokeWidth="2.5"
          />
        )}
        {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="5" fill="#0f3822" stroke="#fff" strokeWidth="1.5" />)}
        <text x="12" y="20" fontSize="11" fill="#17452d" fontWeight="700">Click corners to draw your farm boundary ({points.length} pts)</text>
      </svg>
    </div>
  );
}

// 3. 90-Second Judge Tour + Printable Executive Impact Summary
export function JudgeTourPage({ api, notifyToast }) {
  const [impact, setImpact] = useState(null);
  useEffect(() => {
    api('/next/impact-summary').then(setImpact).catch(() => {});
  }, [api]);

  const tour = [
    ['1. Smart Farm & Field Map', '/precision', 'Draw a polygon, run NPK dosage calculator, yield forecast & grounded RAG Q&A.'],
    ['2. Live IoT & Breach Alert', '/iot-simulator', 'Trigger a >10°C cold-storage spike and watch MongoDB + Socket.IO fire a live breach alert.'],
    ['3. Bulk Auctions & Deals', '/supply-pro', 'Bid on bulk lots, issue quality certificates & book empty-return trucks.'],
    ['4. QR Farm-to-Fork Trace', '/trace', 'Create & publicly verify a traceable harvest lot with scannable QR code.'],
    ['5. Admin Funnel & Ops', '/admin-analytics', 'Show conversion funnel, district heatmap & dispute resolution queue.']
  ];

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">SIH · HACKATHON · TEJAS DEMO MODE</div>
          <h1>90-Second Judge Tour &amp; Impact Report</h1>
          <p>One-click guided walkthrough of FarmPulse with live MongoDB metrics and printable 1-page summary.</p>
        </div>
        <button className="btn" onClick={() => window.print()}>Print 1-Page Impact PDF</button>
      </div>

      <div className="stats">
        <div className="stat"><span>Water Saved (est.)</span><strong>{impact?.estimatedWaterSavedPct ?? 30}%</strong><small>Soil moisture + rain lock</small></div>
        <div className="stat"><span>Spoilage Reduced</span><strong>{impact?.estimatedSpoilageReducedPct ?? 24}%</strong><small>&lt;1 min IoT breach alerts</small></div>
        <div className="stat"><span>Margin Lift (est.)</span><strong>{impact?.estimatedFarmerMarginLiftPct ?? 18}%</strong><small>Direct buyer auctions</small></div>
        <div className="stat"><span>Hardware Prototype</span><strong>₹{impact?.prototypeCostInr ?? 3800}</strong><small>Scale target: ₹{impact?.scaleUnitCostInr ?? 1450}</small></div>
        <div className="stat"><span>Telangana Coverage</span><strong>{impact?.districtsCovered ?? 33}</strong><small>{impact?.readings ?? 0} IoT readings · {impact?.lots ?? 0} QR lots</small></div>
      </div>

      <div className="panel">
        <h3>5-Step Guided Judge Walkthrough</h3>
        <div className="featuregrid">
          {tour.map(([title, to, desc]) => (
            <Link key={to} to={to} className="feature">
              <h3>{title}</h3>
              <p>{desc}</p>
              <span>Launch step →</span>
            </Link>
          ))}
        </div>
      </div>

      <FieldMapDrawer api={api} notifyToast={notifyToast} />

      <div className="panel">
        <h3>Business Model &amp; Sustainability (Judge Q&amp;A Cheat Sheet)</h3>
        <ul style={{ lineHeight: 1.9, fontSize: '13px', color: '#365844' }}>
          <li><b>2.5% Escrow Commission:</b> Captured only after buyer confirms delivery &amp; farmer payout releases.</li>
          <li><b>Cold-Storage &amp; Logistics Fee:</b> Small booking fee on cold-chamber reservations &amp; empty-return trucks.</li>
          <li><b>FPO / Bulk Buyer SaaS:</b> Monthly dashboard subscription for cooperatives and wholesale traders.</li>
          <li><b>Hardware Kit Add-On:</b> Optional ESP32/ESP8266 field &amp; cold-chain probe (₹3,800 prototype / &lt;₹1,500 mass-produced).</li>
        </ul>
      </div>
    </>
  );
}

// 4. Full App Settings Page
export function SettingsPage({ lang, setLang, langs, user, notifyToast, api }) {
  const [lite, setLite] = useState(() => document.body.classList.contains('lite-mode'));
  const [darkTheme, setDarkTheme] = useState(() => document.body.classList.contains('high-contrast-theme'));
  const [chime, setChime] = useState(() => localStorage.getItem('fp_chime') !== '0');
  const [unit, setUnit] = useState(() => localStorage.getItem('fp_temp_unit') || 'C');
  const [district, setDistrict] = useState(() => localStorage.getItem('fp_default_district') || user?.district || 'Hyderabad');
  const [pendingCount, setPendingCount] = useState(0);

  const checkQueue = useCallback(async () => {
    try {
      const req = indexedDB.open('farmpulse-offline', 1);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('mutations')) { setPendingCount(0); db.close(); return; }
        const g = db.transaction('mutations', 'readonly').objectStore('mutations').count();
        g.onsuccess = () => { setPendingCount(g.result || 0); db.close(); };
      };
    } catch { setPendingCount(0); }
  }, []);

  useEffect(() => { checkQueue(); }, [checkQueue]);

  const toggleLite = () => {
    const next = !lite;
    setLite(next);
    document.body.classList.toggle('lite-mode', next);
    localStorage.setItem('fp_lite_mode', next ? '1' : '0');
    notifyToast(next ? 'Lite Mode enabled (2G friendly)' : 'Standard Mode restored', 'info');
  };

  const toggleDark = () => {
    const next = !darkTheme;
    setDarkTheme(next);
    document.body.classList.toggle('high-contrast-theme', next);
    localStorage.setItem('fp_theme', next ? 'dark' : 'light');
  };

  const toggleChime = () => {
    const next = !chime;
    setChime(next);
    localStorage.setItem('fp_chime', next ? '1' : '0');
    notifyToast(next ? 'Alert sound enabled' : 'Alert sound muted', 'info');
  };

  const saveDistrict = d => {
    setDistrict(d);
    localStorage.setItem('fp_default_district', d);
    notifyToast(`Default district set to ${d}`);
  };

  const saveUnit = u => {
    setUnit(u);
    localStorage.setItem('fp_temp_unit', u);
    notifyToast(`Temperature unit set to °${u}`);
  };

  const clearOfflineCache = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      notifyToast('Offline shell cache cleared.');
    } catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">PREFERENCES &amp; ACCESSIBILITY</div>
          <h1>App Settings</h1>
          <p>Customize language, visual theme, 2G low-bandwidth mode, alerts, temperature units, and offline cache.</p>
        </div>
      </div>

      <div className="twocol">
        <div className="panel">
          <h3>Language &amp; Regional Defaults</h3>
          <div className="formgrid">
            <label>App Language
              <select value={lang} onChange={e => { setLang(e.target.value); localStorage.setItem('fp_lang', e.target.value); notifyToast(`Language switched to ${e.target.value}`); }}>
                {Object.keys(langs).map(l => <option key={l}>{l}</option>)}
              </select>
            </label>
            <label>Default Telangana District
              <select value={district} onChange={e => saveDistrict(e.target.value)}>
                {DISTRICTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </label>
            <label>Temperature Unit
              <select value={unit} onChange={e => saveUnit(e.target.value)}>
                <option value="C">Celsius (°C)</option>
                <option value="F">Fahrenheit (°F)</option>
              </select>
            </label>
          </div>
        </div>

        <div className="panel">
          <h3>Display &amp; Accessibility</h3>
          <div style={{ display: 'grid', gap: '12px' }}>
            <label className="privacyConsent"><input type="checkbox" checked={lite} onChange={toggleLite} /> <b>Low-Bandwidth 2G Lite Mode</b> — hides images &amp; animations for fast rural loading.</label>
            <label className="privacyConsent"><input type="checkbox" checked={darkTheme} onChange={toggleDark} /> <b>High-Contrast Dark Theme</b> — better outdoor sunlight / night contrast.</label>
            <label className="privacyConsent"><input type="checkbox" checked={chime} onChange={toggleChime} /> <b>Live Alert Chime</b> — play toast notification alert on breaches &amp; new bids.</label>
          </div>
        </div>
      </div>

      <div className="twocol">
        <div className="panel">
          <h3>Offline Storage &amp; Sync Queue</h3>
          <p style={{ fontSize: '13px' }}>Pending offline changes waiting to sync to MongoDB: <b>{pendingCount}</b></p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => { window.dispatchEvent(new Event('online')); checkQueue(); notifyToast('Sync triggered!'); }}>Sync Now</button>
            <button type="button" className="btn outline" onClick={clearOfflineCache}>Clear Shell Cache</button>
          </div>
        </div>
        <div className="panel">
          <h3>Account, Security &amp; Legal</h3>
          <div className="actions" style={{ flexWrap: 'wrap' }}>
            <Link className="btn outline" to="/accounts">Password, KYC &amp; Data Export</Link>
            <Link className="btn outline" to="/operations">Ops Health</Link>
            <Link className="btn outline" to="/release-readiness">Release Checklist</Link>
            <a className="btn outline" href="/privacy.html">Privacy Notice</a>
          </div>
        </div>
      </div>
    </>
  );
}
