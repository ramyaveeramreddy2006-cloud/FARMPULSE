import React, { useEffect, useState } from 'react';
import { Download, Printer, Wifi, WifiOff, RefreshCw, Smartphone, CheckCircle2, CloudOff } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts';
import { pendingMutations, flushMutations } from './offlineQueue.js';

const currency = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

export function ProfitCalculatorPage({ notifyToast }) {
  const [crop, setCrop] = useState('Tomato');
  const [acres, setAcres] = useState('2');
  const [costs, setCosts] = useState({
    seeds: '3600',
    fertilizer: '11000',
    labour: '9500',
    irrigation: '4200',
    harvesting: '6800'
  });
  const [revenue, setRevenue] = useState('78000');

  const items = [
    { name: 'Seeds', value: Number(costs.seeds) || 0, color: '#12834d' },
    { name: 'Fertilizer', value: Number(costs.fertilizer) || 0, color: '#0ea5e9' },
    { name: 'Labour', value: Number(costs.labour) || 0, color: '#e5a13b' },
    { name: 'Irrigation', value: Number(costs.irrigation) || 0, color: '#6366f1' },
    { name: 'Harvesting', value: Number(costs.harvesting) || 0, color: '#ef4444' }
  ];
  const totalCost = items.reduce((s, x) => s + x.value, 0);
  const rev = Number(revenue) || 0;
  const profit = rev - totalCost;
  const roi = totalCost > 0 ? ((profit / totalCost) * 100).toFixed(1) : '0.0';
  const perAcre = (Number(acres) || 1) > 0 ? profit / (Number(acres) || 1) : 0;

  const downloadCsv = () => {
    const rows = [
      ['Crop', crop], ['Area (acres)', acres], [],
      ['Category', 'Amount (INR)'],
      ...items.map(i => [i.name, i.value]),
      ['Total Expense', totalCost],
      ['Expected Revenue', rev],
      ['Estimated Profit', profit],
      ['ROI (%)', roi]
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `farmpulse-profit-${crop.toLowerCase()}.csv`;
    a.click();
    notifyToast('Profit & Expense CSV downloaded!');
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">FINANCIAL PLANNING · FEATURE 11</div>
          <h1>Farm Profit &amp; Expense Calculator</h1>
          <p>Calculate seeds, fertilizer, labour, irrigation, and harvesting costs against revenue — with downloadable CSV &amp; PDF reports.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn outline" onClick={downloadCsv}><Download size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} /> Export CSV</button>
          <button className="btn" onClick={() => { window.print(); notifyToast('Print / Save PDF opened'); }}><Printer size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} /> Print / PDF</button>
        </div>
      </div>

      <div className="twocol">
        <div className="panel">
          <h3>Enter Crop Costs &amp; Revenue</h3>
          <div className="formgrid">
            <label>Crop<input value={crop} onChange={e => setCrop(e.target.value)} /></label>
            <label>Area (acres)<input type="number" min="0.25" step="0.25" value={acres} onChange={e => setAcres(e.target.value)} /></label>
            <label>Seeds Expenditure (₹)<input type="number" min="0" value={costs.seeds} onChange={e => setCosts({ ...costs, seeds: e.target.value })} /></label>
            <label>Fertilizer Expenditure (₹)<input type="number" min="0" value={costs.fertilizer} onChange={e => setCosts({ ...costs, fertilizer: e.target.value })} /></label>
            <label>Labour Cost (₹)<input type="number" min="0" value={costs.labour} onChange={e => setCosts({ ...costs, labour: e.target.value })} /></label>
            <label>Irrigation Expenses (₹)<input type="number" min="0" value={costs.irrigation} onChange={e => setCosts({ ...costs, irrigation: e.target.value })} /></label>
            <label>Harvesting Costs (₹)<input type="number" min="0" value={costs.harvesting} onChange={e => setCosts({ ...costs, harvesting: e.target.value })} /></label>
            <label>Expected Revenue (₹)<input type="number" min="0" value={revenue} onChange={e => setRevenue(e.target.value)} /></label>
          </div>
        </div>

        <div className="panel">
          <h3>Cost Breakdown (Pie Chart)</h3>
          <div className="chart" style={{ height: '250px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={items.filter(x => x.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={82} label>
                  {items.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span>Total Expenses</span><b>{currency(totalCost)}</b><small>All 5 input categories</small></div>
        <div className="stat"><span>Expected Revenue</span><b>{currency(rev)}</b><small>{crop} · {acres} acres</small></div>
        <div className="stat"><span>Estimated Profit</span><b style={{ color: profit >= 0 ? '#12834d' : '#dc2626' }}>{currency(profit)}</b><small>{currency(perAcre)} / acre</small></div>
        <div className="stat"><span>Return on Investment</span><b>{roi}%</b><small>{profit >= 0 ? 'Profitable plan' : 'Loss warning'}</small></div>
      </div>

      <div className="panel">
        <h3>Expense vs Revenue Comparison</h3>
        <div className="chart" style={{ height: '240px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[{ name: crop || 'Crop', Expenses: totalCost, Revenue: rev, Profit: Math.max(0, profit) }]}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip /><Legend />
              <Bar dataKey="Expenses" fill="#e5a13b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Revenue" fill="#12834d" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Profit" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}

export function OfflineFirstPage({ api, notifyToast }) {
  const [online, setOnline] = useState(navigator.onLine);
  const [queued, setQueued] = useState([]);
  const [syncing, setSyncing] = useState(false);

  const loadQueue = async () => {
    try {
      const list = await pendingMutations();
      setQueued(Array.isArray(list) ? list : []);
    } catch { setQueued([]); }
  };

  useEffect(() => {
    loadQueue();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const syncNow = async () => {
    if (!online) { notifyToast('Still offline — reconnect to sync queued forms.', 'error'); return; }
    setSyncing(true);
    try {
      await flushMutations(api);
      await loadQueue();
      notifyToast('Offline queue synced with MongoDB Atlas!');
    } catch (e) {
      notifyToast(e.message || 'Sync failed', 'error');
    } finally { setSyncing(false); }
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">RURAL CONNECTIVITY · FEATURE 12</div>
          <h1>Offline-First Farmer Application</h1>
          <p>Install FarmPulse on mobile, cache key farming data, record forms offline in IndexedDB, and sync automatically when internet returns.</p>
        </div>
        <button className="btn" onClick={syncNow} disabled={syncing}>
          <RefreshCw size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} /> {syncing ? 'Syncing…' : 'Sync Now'}
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span>Connection Status</span>
          <b style={{ color: online ? '#12834d' : '#dc2626', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {online ? <><Wifi size={20} /> Online</> : <><WifiOff size={20} /> Offline</>}
          </b>
          <small>{online ? 'Ready to sync with cloud' : 'Forms saved locally in IndexedDB'}</small>
        </div>
        <div className="stat"><span>Queued Offline Records</span><b>{queued.length}</b><small>Waiting for next sync</small></div>
        <div className="stat"><span>Local Storage</span><b>IndexedDB</b><small>Persists across refreshes</small></div>
        <div className="stat"><span>Mobile App</span><b>PWA + Android</b><small>Capacitor Android build ready</small></div>
      </div>

      <div className="twocol">
        <div className="panel">
          <h3><Smartphone size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Install FarmPulse on Your Phone</h3>
          <ol style={{ paddingLeft: '18px', fontSize: '13.5px', lineHeight: 1.8 }}>
            <li>Open <b>https://farmpulse-web.onrender.com</b> in Chrome on Android (or Safari on iOS).</li>
            <li>Tap the browser menu (<b>⋮</b>) → <b>Add to Home screen</b> / <b>Install app</b>.</li>
            <li>Launch FarmPulse full-screen like a native app — even on weak 2G/3G rural networks (toggle <b>Lite</b> mode in the top bar).</li>
          </ol>
        </div>

        <div className="panel">
          <h3><CloudOff size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> Synchronization Queue</h3>
          {queued.length ? (
            <div className="tablewrap">
              <table>
                <thead><tr><th>Action</th><th>Endpoint</th><th>Status</th></tr></thead>
                <tbody>
                  {queued.map((q, i) => (
                    <tr key={q.id || i}><td>{q.method || 'POST'}</td><td>{q.path || q.url || '—'}</td><td>Pending sync</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#12834d', fontSize: '13.5px' }}>
              <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              All records are synchronized! Zero pending offline changes.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
