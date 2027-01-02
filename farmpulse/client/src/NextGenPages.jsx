import React, { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const DISTRICTS = ['Hyderabad', 'Rangareddy', 'Warangal', 'Nalgonda', 'Suryapet', 'Khammam', 'Nizamabad', 'Karimnagar', 'Adilabad', 'Mahabubnagar', 'Medak', 'Siddipet', 'Sangareddy'];
const CROPS = ['Tomato', 'Rice', 'Maize', 'Cotton', 'Chilli', 'Onion', 'Groundnut'];

function SimpleTable({ heads, rows }) {
  return (
    <div className="tablewrap">
      <table>
        <thead><tr>{heads.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map((r, ri) => (
            <tr key={ri}>{r.map((c, ci) => <td key={ci}>{c}</td>)}</tr>
          )) : <tr><td colSpan={heads.length} className="empty">No records yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// 1. AI & Precision Farming (NDVI, Dosage Calc, Yield Forecast, Grounded RAG)
export function PrecisionFarmPage({ api, notifyToast }) {
  const [fields, setFields] = useState([]);
  const [fieldForm, setFieldForm] = useState({ name: '', district: 'Hyderabad', crop: 'Tomato', areaAcres: 2, coordsText: '17.385,78.486; 17.386,78.488; 17.384,78.489' });
  const [dosageForm, setDosageForm] = useState({ crop: 'Tomato', acreage: 2, n: 40, p: 25, k: 30, ph: 6.5 });
  const [dosage, setDosage] = useState(null);
  const [yieldForm, setYieldForm] = useState({ crop: 'Tomato', acreage: 2, district: 'Hyderabad', season: 'Kharif' });
  const [forecast, setForecast] = useState(null);
  const [ragQ, setRagQ] = useState('');
  const [ragAns, setRagAns] = useState(null);

  const loadFields = useCallback(() => api('/next/ndvi/fields').then(setFields).catch(() => {}), [api]);
  useEffect(() => { loadFields(); }, [loadFields]);

  const addField = async e => {
    e.preventDefault();
    const coordinates = fieldForm.coordsText.split(';').map(pair => pair.split(',').map(v => Number(v.trim()))).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
    try {
      await api('/next/ndvi/fields', { method: 'POST', body: JSON.stringify({ name: fieldForm.name, district: fieldForm.district, crop: fieldForm.crop, areaAcres: Number(fieldForm.areaAcres), coordinates }) });
      setFieldForm(f => ({ ...f, name: '' }));
      loadFields();
      notifyToast('Field polygon & NDVI summary saved!');
    } catch (err) { notifyToast(err.message, 'error'); }
  };

  const calcDosage = async e => {
    e.preventDefault();
    try { setDosage(await api('/next/calculators/dosage', { method: 'POST', body: JSON.stringify(dosageForm) })); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  const calcYield = async e => {
    e.preventDefault();
    try { setForecast(await api('/next/calculators/yield-forecast', { method: 'POST', body: JSON.stringify(yieldForm) })); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  const askRag = async e => {
    e.preventDefault();
    if (!ragQ.trim()) return;
    try { setRagAns(await api('/next/assistant/rag', { method: 'POST', body: JSON.stringify({ question: ragQ }) })); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <div className="pagehead"><div><div className="eyebrow">AI &amp; PRECISION FARMING</div><h1>Satellite NDVI, Dosage &amp; Yield Forecasting</h1><p>Field boundary mapping, soil-to-bag fertilizer calculator, profit forecast, and grounded advisory Q&amp;A.</p></div></div>
      <div className="twocol">
        <form className="panel" onSubmit={addField}>
          <h3>Field Polygon &amp; NDVI Health</h3>
          <div className="formgrid">
            <label>Field Name<input required value={fieldForm.name} onChange={e => setFieldForm({ ...fieldForm, name: e.target.value })} /></label>
            <label>District<select value={fieldForm.district} onChange={e => setFieldForm({ ...fieldForm, district: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>Crop<select value={fieldForm.crop} onChange={e => setFieldForm({ ...fieldForm, crop: e.target.value })}>{CROPS.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Fallback Area (acres)<input type="number" step="0.1" value={fieldForm.areaAcres} onChange={e => setFieldForm({ ...fieldForm, areaAcres: e.target.value })} /></label>
          </div>
          <label>Boundary Coordinates (lat,lng; lat,lng; ...)<input value={fieldForm.coordsText} onChange={e => setFieldForm({ ...fieldForm, coordsText: e.target.value })} /></label>
          <button className="btn" style={{ marginTop: '10px' }}>Save Field &amp; Assess NDVI</button>
          <div style={{ marginTop: '14px' }}>
            <SimpleTable heads={['Field', 'Crop', 'Acres', 'NDVI', 'Status', 'Source']} rows={fields.map(f => [f.name, f.crop, f.areaAcres, f.ndviScore, f.ndviStatus, f.ndviSource])} />
          </div>
        </form>

        <form className="panel" onSubmit={askRag}>
          <h3>Grounded AI Assistant (Advisories + Mandi DB)</h3>
          <p style={{ fontSize: '12px', color: '#586b5e', marginTop: 0 }}>Uses Gemini LLM when <code>GEMINI_API_KEY</code> is configured, else grounded local retrieval from MongoDB.</p>
          <div className="actions">
            <input style={{ flex: 1 }} placeholder="Ask about Tomato price, blight advisory, Rice..." value={ragQ} onChange={e => setRagQ(e.target.value)} />
            <button className="btn">Ask</button>
          </div>
          {ragAns && (
            <div className="notice">
              <b>Engine: {ragAns.engine}</b>
              <p style={{ whiteSpace: 'pre-wrap' }}>{ragAns.answer}</p>
            </div>
          )}
        </form>
      </div>

      <div className="twocol">
        <form className="panel" onSubmit={calcDosage}>
          <h3>Fertilizer Dosage Calculator</h3>
          <div className="formgrid">
            <label>Crop<select value={dosageForm.crop} onChange={e => setDosageForm({ ...dosageForm, crop: e.target.value })}>{CROPS.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Acreage<input type="number" step="0.1" value={dosageForm.acreage} onChange={e => setDosageForm({ ...dosageForm, acreage: e.target.value })} /></label>
            <label>Soil N<input type="number" value={dosageForm.n} onChange={e => setDosageForm({ ...dosageForm, n: e.target.value })} /></label>
            <label>Soil P<input type="number" value={dosageForm.p} onChange={e => setDosageForm({ ...dosageForm, p: e.target.value })} /></label>
            <label>Soil K<input type="number" value={dosageForm.k} onChange={e => setDosageForm({ ...dosageForm, k: e.target.value })} /></label>
            <label>Soil pH<input type="number" step="0.1" value={dosageForm.ph} onChange={e => setDosageForm({ ...dosageForm, ph: e.target.value })} /></label>
          </div>
          <button className="btn">Calculate Bags &amp; Cost</button>
          {dosage && (
            <div className="notice">
              <b>Urea:</b> {dosage.ureaKg} kg ({dosage.ureaBags45kg} bags) · <b>DAP:</b> {dosage.dapKg} kg ({dosage.dapBags50kg} bags) · <b>MOP:</b> {dosage.mopKg} kg ({dosage.mopBags50kg} bags)<br />
              <b>Amendment:</b> {dosage.soilAmendment} · <b>Est. Cost: {money(dosage.estimatedCostInr)}</b>
            </div>
          )}
        </form>

        <form className="panel" onSubmit={calcYield}>
          <h3>Yield &amp; Profit Forecast</h3>
          <div className="formgrid">
            <label>Crop<select value={yieldForm.crop} onChange={e => setYieldForm({ ...yieldForm, crop: e.target.value })}>{CROPS.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>District<select value={yieldForm.district} onChange={e => setYieldForm({ ...yieldForm, district: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>Season<select value={yieldForm.season} onChange={e => setYieldForm({ ...yieldForm, season: e.target.value })}><option>Kharif</option><option>Rabi</option><option>Summer</option></select></label>
            <label>Acreage<input type="number" step="0.1" value={yieldForm.acreage} onChange={e => setYieldForm({ ...yieldForm, acreage: e.target.value })} /></label>
          </div>
          <button className="btn">Forecast Profit</button>
          {forecast && (
            <div className="notice">
              <b>Expected Yield:</b> {forecast.expectedYieldQuintals} q · <b>Avg Mandi:</b> {money(forecast.avgPricePerQuintal)}/q<br />
              <b>Est. Cost:</b> {money(forecast.estimatedCostInr)} · <b>Revenue:</b> {money(forecast.estimatedRevenueInr)} · <b>Profit: {money(forecast.estimatedProfitInr)}</b><br />
              <b>Break-even:</b> {money(forecast.breakEvenPerQuintal)}/q — {forecast.bestSellAdvice}
            </div>
          )}
        </form>
      </div>
    </>
  );
}

// 2. Government Schemes, Loan Pack PDF & TDS Ledger CSV
export function SchemesFinancePage({ api, downloadAuthorizedFile, notifyToast }) {
  const [acres, setAcres] = useState(2);
  const [schemes, setSchemes] = useState([]);
  useEffect(() => {
    api(`/next/schemes?acres=${encodeURIComponent(acres)}`).then(setSchemes).catch(() => {});
  }, [api, acres]);

  const dlLoanPack = async () => {
    try { await downloadAuthorizedFile('/next/finance/loan-pack.pdf', 'farmpulse-loan-insurance-pack.pdf'); notifyToast('Loan & insurance PDF downloaded!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const dlTdsCsv = async () => {
    try { await downloadAuthorizedFile('/next/finance/tds-ledger.csv', 'farmpulse-tds-commission-ledger.csv'); notifyToast('TDS/Commission ledger CSV downloaded!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <div className="pagehead"><div><div className="eyebrow">FINANCE &amp; GOVERNMENT</div><h1>Schemes, Insurance Pack &amp; TDS Ledger</h1><p>Check Telangana &amp; GoI subsidies, generate lender-ready PDFs, and export commission/TDS CSVs.</p></div></div>
      <div className="twocol">
        <div className="panel">
          <h3>Crop Insurance &amp; Loan Readiness Pack</h3>
          <p>Downloads a single PDF summarizing your profile, KYC status, farms, soil tests, expenses, and sales revenue.</p>
          <button className="btn" onClick={dlLoanPack}>Download Loan Pack (PDF)</button>
        </div>
        <div className="panel">
          <h3>Split-Payment Escrow &amp; TDS Ledger</h3>
          <p>Exports your platform commission and 1% TDS ledger as a CA-ready CSV file.</p>
          <button className="btn outline" onClick={dlTdsCsv}>Export TDS / Commission CSV</button>
        </div>
      </div>
      <div className="panel">
        <div className="toolbar">
          <h3 style={{ margin: 0 }}>Government Schemes Eligibility Finder</h3>
          <label className="inlinefilter" style={{ margin: 0 }}>Land Holding (acres)
            <input type="number" step="0.5" min="0.5" value={acres} onChange={e => setAcres(e.target.value)} style={{ width: '90px' }} />
          </label>
        </div>
        <div className="featuregrid">
          {schemes.map(s => (
            <div key={s.id} className="feature">
              <span className="tag" style={{ background: s.eligible ? '#e6f5ed' : '#fef3c7', color: s.eligible ? '#0d5f37' : '#92400e' }}>{s.matchNote}</span>
              <h3>{s.name}</h3>
              <p><b>{s.authority}</b><br />{s.benefit}</p>
              <ul style={{ fontSize: '11px', paddingLeft: '16px', color: '#476052' }}>
                {s.checklist.map(c => <li key={c}>{c}</li>)}
              </ul>
              <a href={s.url} target="_blank" rel="noreferrer" className="smallbtn">Official Portal ↗</a>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// 3. Bulk Auctions, Quality Grading & Empty-Return Truck Matching
export function SupplyChainProPage({ api, notifyToast }) {
  const [auctions, setAuctions] = useState([]);
  const [grades, setGrades] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [auctionForm, setAuctionForm] = useState({ cropName: 'Tomato', type: 'auction', district: 'Hyderabad', quantityKg: 5000, basePricePerKg: 22, harvestOrEndDate: '' });
  const [bidMap, setBidMap] = useState({});
  const [gradeForm, setGradeForm] = useState({ lotRef: '', cropName: 'Tomato', grade: 'A', moisturePct: 12, foreignMatterPct: 0.5, labName: '' });
  const [truckForm, setTruckForm] = useState({ vehicle: '10T Lorry', fromDistrict: 'Hyderabad', toDistrict: 'Khammam', capacityTons: 8, ratePerKm: 18, availableDate: '' });

  const loadAll = useCallback(() => {
    api('/next/auctions').then(setAuctions).catch(() => {});
    api('/next/quality-grades').then(setGrades).catch(() => {});
    api('/next/return-trucks').then(setTrucks).catch(() => {});
  }, [api]);
  useEffect(() => { loadAll(); }, [loadAll]);

  const createAuction = async e => {
    e.preventDefault();
    try { await api('/next/auctions', { method: 'POST', body: JSON.stringify(auctionForm) }); loadAll(); notifyToast('Auction / contract created!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const placeBid = async id => {
    try { await api(`/next/auctions/${id}/bid`, { method: 'POST', body: JSON.stringify({ pricePerKg: Number(bidMap[id]) }) }); loadAll(); notifyToast('Bid placed!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const createGrade = async e => {
    e.preventDefault();
    try { await api('/next/quality-grades', { method: 'POST', body: JSON.stringify(gradeForm) }); setGradeForm(g => ({ ...g, lotRef: '' })); loadAll(); notifyToast('Quality certificate issued!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const addTruck = async e => {
    e.preventDefault();
    try { await api('/next/return-trucks', { method: 'POST', body: JSON.stringify(truckForm) }); loadAll(); notifyToast('Return truck listed!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };
  const bookTruck = async id => {
    try { await api(`/next/return-trucks/${id}/book`, { method: 'PATCH' }); loadAll(); notifyToast('Return truck booked!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <div className="pagehead"><div><div className="eyebrow">ADVANCED MARKETPLACE</div><h1>Bulk Auctions, Quality Grading &amp; Return Trucks</h1><p>Live bulk lot bidding, digital assaying certificates, and empty-return freight matching.</p></div></div>
      <div className="panel">
        <h3>Bulk Auctions &amp; Forward Contracts</h3>
        <form className="formgrid" onSubmit={createAuction} style={{ marginBottom: '12px' }}>
          <label>Crop<select value={auctionForm.cropName} onChange={e => setAuctionForm({ ...auctionForm, cropName: e.target.value })}>{CROPS.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Type<select value={auctionForm.type} onChange={e => setAuctionForm({ ...auctionForm, type: e.target.value })}><option value="auction">Live Bulk Auction</option><option value="forward_contract">Forward Contract</option></select></label>
          <label>Quantity (kg)<input type="number" required value={auctionForm.quantityKg} onChange={e => setAuctionForm({ ...auctionForm, quantityKg: e.target.value })} /></label>
          <label>Base ₹/kg<input type="number" required value={auctionForm.basePricePerKg} onChange={e => setAuctionForm({ ...auctionForm, basePricePerKg: e.target.value })} /></label>
          <label>End / Harvest Date<input type="date" required value={auctionForm.harvestOrEndDate} onChange={e => setAuctionForm({ ...auctionForm, harvestOrEndDate: e.target.value })} /></label>
          <div style={{ display: 'flex', alignItems: 'end' }}><button className="btn">Post Lot</button></div>
        </form>
        <SimpleTable heads={['Crop', 'Type', 'Qty', 'High Bid', 'Bids', 'Place Bid']} rows={auctions.map(a => [
          a.cropName, a.type, `${a.quantityKg} kg`, `${money(a.currentHighBid)}/kg`, a.bids?.length || 0,
          <div key={a._id} style={{ display: 'flex', gap: '4px' }}>
            <input type="number" placeholder="₹/kg" style={{ width: '72px' }} value={bidMap[a._id] || ''} onChange={e => setBidMap({ ...bidMap, [a._id]: e.target.value })} />
            <button className="smallbtn" onClick={() => placeBid(a._id)}>Bid</button>
          </div>
        ])} />
      </div>
      <div className="twocol">
        <div className="panel">
          <h3>Quality Grading Certificates</h3>
          <form className="formgrid" onSubmit={createGrade} style={{ marginBottom: '12px' }}>
            <label>Lot Ref<input required value={gradeForm.lotRef} onChange={e => setGradeForm({ ...gradeForm, lotRef: e.target.value })} /></label>
            <label>Crop<input required value={gradeForm.cropName} onChange={e => setGradeForm({ ...gradeForm, cropName: e.target.value })} /></label>
            <label>Grade<select value={gradeForm.grade} onChange={e => setGradeForm({ ...gradeForm, grade: e.target.value })}><option>A</option><option>B</option><option>C</option></select></label>
            <label>Moisture %<input type="number" step="0.1" value={gradeForm.moisturePct} onChange={e => setGradeForm({ ...gradeForm, moisturePct: e.target.value })} /></label>
            <label>Lab / Assay<input value={gradeForm.labName} onChange={e => setGradeForm({ ...gradeForm, labName: e.target.value })} /></label>
            <div style={{ display: 'flex', alignItems: 'end' }}><button className="btn">Issue Cert</button></div>
          </form>
          <SimpleTable heads={['Cert Code', 'Lot', 'Crop', 'Grade', 'Moisture']} rows={grades.map(g => [g.certificateCode, g.lotRef, g.cropName, g.grade, `${g.moisturePct}%`])} />
        </div>
        <div className="panel">
          <h3>Empty-Return Truck Matching</h3>
          <form className="formgrid" onSubmit={addTruck} style={{ marginBottom: '12px' }}>
            <label>Vehicle<input required value={truckForm.vehicle} onChange={e => setTruckForm({ ...truckForm, vehicle: e.target.value })} /></label>
            <label>From<select value={truckForm.fromDistrict} onChange={e => setTruckForm({ ...truckForm, fromDistrict: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>To<select value={truckForm.toDistrict} onChange={e => setTruckForm({ ...truckForm, toDistrict: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>Rate ₹/km<input type="number" value={truckForm.ratePerKm} onChange={e => setTruckForm({ ...truckForm, ratePerKm: e.target.value })} /></label>
            <div style={{ display: 'flex', alignItems: 'end' }}><button className="btn">Post Return Trip</button></div>
          </form>
          <SimpleTable heads={['Vehicle', 'Route', '₹/km', 'Status', 'Action']} rows={trucks.map(t => [
            t.vehicle, `${t.fromDistrict} → ${t.toDistrict}`, money(t.ratePerKm), t.status,
            t.status === 'available' ? <button key={t._id} className="smallbtn" onClick={() => bookTruck(t._id)}>Book</button> : 'Booked'
          ])} />
        </div>
      </div>
    </>
  );
}

// 4. Public QR Code Farm-to-Fork Traceability
export function TraceabilityPage({ api, notifyToast }) {
  const [lots, setLots] = useState([]);
  const [lookupCode, setLookupCode] = useState('');
  const [found, setFound] = useState(null);
  const [form, setForm] = useState({ cropName: 'Tomato', farmName: '', district: 'Hyderabad', grade: 'A', coldStorageSummary: '4°C Chamber 2', organicVerified: false });

  const loadLots = useCallback(() => api('/next/traceability').then(setLots).catch(() => {}), [api]);
  useEffect(() => { loadLots(); }, [loadLots]);

  const createLot = async e => {
    e.preventDefault();
    try { await api('/next/traceability', { method: 'POST', body: JSON.stringify(form) }); loadLots(); notifyToast('QR traceability lot created!'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  const verify = async e => {
    e.preventDefault();
    try { setFound(await api(`/next/traceability/${encodeURIComponent(lookupCode.trim())}`)); }
    catch (err) { setFound(null); notifyToast(err.message, 'error'); }
  };

  return (
    <>
      <div className="pagehead"><div><div className="eyebrow">FARM-TO-FORK VERIFICATION</div><h1>QR Code Traceability</h1><p>Generate scannable lot QR codes and verify farm origin, cold-storage history, and quality grade.</p></div></div>
      <div className="twocol">
        <form className="panel" onSubmit={createLot}>
          <h3>Generate Lot QR Code</h3>
          <div className="formgrid">
            <label>Crop<input required value={form.cropName} onChange={e => setForm({ ...form, cropName: e.target.value })} /></label>
            <label>Farm Name<input value={form.farmName} onChange={e => setForm({ ...form, farmName: e.target.value })} /></label>
            <label>District<select value={form.district} onChange={e => setForm({ ...form, district: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>Grade<select value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })}><option>A</option><option>B</option><option>C</option></select></label>
            <label>Cold Storage<input value={form.coldStorageSummary} onChange={e => setForm({ ...form, coldStorageSummary: e.target.value })} /></label>
          </div>
          <label className="privacyConsent"><input type="checkbox" checked={form.organicVerified} onChange={e => setForm({ ...form, organicVerified: e.target.checked })} /> Organic / Chemical-free declaration</label>
          <button className="btn" style={{ marginTop: '10px' }}>Create Traceability Lot</button>
        </form>
        <form className="panel" onSubmit={verify}>
          <h3>Verify Lot Code (Public Lookup)</h3>
          <div className="actions">
            <input style={{ flex: 1 }} placeholder="Enter lot code (e.g. FP-LOT-...)" value={lookupCode} onChange={e => setLookupCode(e.target.value)} />
            <button className="btn">Verify</button>
          </div>
          {found && (
            <div className="notice">
              <b>{found.code} · {found.cropName}</b><br />
              Farm: {found.farmName || '—'} ({found.district}) · Grade: {found.grade}<br />
              Harvest: {found.harvestDate} · Storage: {found.coldStorageSummary}<br />
              Organic: {found.organicVerified ? 'Yes' : 'No'} · Lab Verified: {found.labVerified ? 'Yes' : 'Pending'}
            </div>
          )}
        </form>
      </div>
      <div className="panel">
        <h3>My Traceable Lots</h3>
        <SimpleTable heads={['Code', 'Crop', 'District', 'Grade', 'Cold Storage', 'QR']} rows={lots.map(l => [
          l.code, l.cropName, l.district, l.grade, l.coldStorageSummary,
          <img key={l._id} alt={l.code} width="56" height="56" src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(l.code)}`} />
        ])} />
      </div>
    </>
  );
}

// 5. Equipment/Drone Rental, Labour Booking & FPO Cooperative Mode
export function ServicesHubPage({ api, notifyToast }) {
  const [equipment, setEquipment] = useState([]);
  const [labour, setLabour] = useState([]);
  const [fpos, setFpos] = useState([]);
  const [eqForm, setEqForm] = useState({ name: '', category: 'drone', district: 'Hyderabad', ratePerHour: 600 });
  const [jobForm, setJobForm] = useState({ title: '', taskType: 'harvesting', district: 'Hyderabad', workersNeeded: 5, dailyWageInr: 450 });
  const [fpoForm, setFpoForm] = useState({ name: '', registrationNo: '', district: 'Hyderabad' });

  const loadAll = useCallback(() => {
    api('/next/equipment').then(setEquipment).catch(() => {});
    api('/next/labour').then(setLabour).catch(() => {});
    api('/next/fpo').then(setFpos).catch(() => {});
  }, [api]);
  useEffect(() => { loadAll(); }, [loadAll]);

  return (
    <>
      <div className="pagehead"><div><div className="eyebrow">ECOSYSTEM SERVICES</div><h1>Equipment/Drone Rentals, Labour &amp; FPO Mode</h1><p>Rent machinery by hour, book seasonal farm crews, and collaborate via Farmer Producer Organizations.</p></div></div>
      <div className="twocol">
        <div className="panel">
          <h3>Equipment &amp; Drone Rental</h3>
          <form className="formgrid" onSubmit={async e => { e.preventDefault(); try { await api('/next/equipment', { method: 'POST', body: JSON.stringify(eqForm) }); setEqForm(f => ({ ...f, name: '' })); loadAll(); notifyToast('Equipment listed!'); } catch (err) { notifyToast(err.message, 'error'); } }}>
            <label>Name<input required value={eqForm.name} onChange={e => setEqForm({ ...eqForm, name: e.target.value })} /></label>
            <label>Category<select value={eqForm.category} onChange={e => setEqForm({ ...eqForm, category: e.target.value })}><option value="drone">Spraying Drone</option><option value="tractor">Tractor</option><option value="harvester">Harvester</option><option value="sprayer">Sprayer</option></select></label>
            <label>Rate (₹/hr)<input type="number" required value={eqForm.ratePerHour} onChange={e => setEqForm({ ...eqForm, ratePerHour: e.target.value })} /></label>
            <div style={{ display: 'flex', alignItems: 'end' }}><button className="btn">List</button></div>
          </form>
          <SimpleTable heads={['Equipment', 'Type', '₹/hr', 'Book']} rows={equipment.map(eq => [
            eq.name, eq.category, money(eq.ratePerHour),
            <button key={eq._id} className="smallbtn" onClick={async () => { await api(`/next/equipment/${eq._id}/book`, { method: 'POST', body: JSON.stringify({ hours: 2 }) }); loadAll(); notifyToast('Booked 2 hrs!'); }}>Book 2h</button>
          ])} />
        </div>
        <div className="panel">
          <h3>Labour &amp; Crew Booking</h3>
          <form className="formgrid" onSubmit={async e => { e.preventDefault(); try { await api('/next/labour', { method: 'POST', body: JSON.stringify(jobForm) }); setJobForm(f => ({ ...f, title: '' })); loadAll(); notifyToast('Crew job posted!'); } catch (err) { notifyToast(err.message, 'error'); } }}>
            <label>Job Title<input required value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} /></label>
            <label>Task<select value={jobForm.taskType} onChange={e => setJobForm({ ...jobForm, taskType: e.target.value })}><option value="harvesting">Harvesting</option><option value="sowing">Sowing</option><option value="weeding">Weeding</option><option value="packing">Packing</option></select></label>
            <label>Daily Wage ₹<input type="number" required value={jobForm.dailyWageInr} onChange={e => setJobForm({ ...jobForm, dailyWageInr: e.target.value })} /></label>
            <div style={{ display: 'flex', alignItems: 'end' }}><button className="btn">Post</button></div>
          </form>
          <SimpleTable heads={['Job', 'Task', 'Wage/day', 'Joined', 'Apply']} rows={labour.map(j => [
            j.title, j.taskType, money(j.dailyWageInr), `${j.workers?.length || 0}/${j.workersNeeded}`,
            <button key={j._id} className="smallbtn" onClick={async () => { await api(`/next/labour/${j._id}/apply`, { method: 'POST' }); loadAll(); notifyToast('Joined crew!'); }}>Apply</button>
          ])} />
        </div>
      </div>
      <div className="panel">
        <h3>FPO / Cooperative Multi-Farm Organizations</h3>
        <form className="formgrid" onSubmit={async e => { e.preventDefault(); try { await api('/next/fpo', { method: 'POST', body: JSON.stringify(fpoForm) }); setFpoForm(f => ({ ...f, name: '' })); loadAll(); notifyToast('FPO created!'); } catch (err) { notifyToast(err.message, 'error'); } }} style={{ marginBottom: '12px' }}>
          <label>FPO Name<input required value={fpoForm.name} onChange={e => setFpoForm({ ...fpoForm, name: e.target.value })} /></label>
          <label>Reg. No.<input value={fpoForm.registrationNo} onChange={e => setFpoForm({ ...fpoForm, registrationNo: e.target.value })} /></label>
          <label>District<select value={fpoForm.district} onChange={e => setFpoForm({ ...fpoForm, district: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
          <div style={{ display: 'flex', alignItems: 'end' }}><button className="btn">Create FPO</button></div>
        </form>
        <SimpleTable heads={['Organization', 'District', 'Members', 'Action']} rows={fpos.map(f => [
          f.name, f.district, f.members?.length || 0,
          <button key={f._id} className="smallbtn" onClick={async () => { await api(`/next/fpo/${f._id}/join`, { method: 'POST' }); loadAll(); notifyToast('Joined FPO!'); }}>Join</button>
        ])} />
      </div>
    </>
  );
}

// 6. Full Admin Analytics Funnel & Dispute Resolution Queue
export function AdminAnalyticsProPage({ user, api, notifyToast }) {
  const [data, setData] = useState(null);
  const [disputeForm, setDisputeForm] = useState({ subject: '', category: 'payment', description: '' });

  const load = useCallback(() => {
    if (['admin', 'officer'].includes(user?.role)) {
      api('/next/admin/analytics').then(setData).catch(() => {});
    }
  }, [api, user?.role]);
  useEffect(() => { load(); }, [load]);

  const submitDispute = async e => {
    e.preventDefault();
    try { await api('/next/disputes', { method: 'POST', body: JSON.stringify(disputeForm) }); setDisputeForm({ subject: '', category: 'payment', description: '' }); load(); notifyToast('Dispute ticket filed.'); }
    catch (err) { notifyToast(err.message, 'error'); }
  };

  if (!['admin', 'officer'].includes(user?.role)) {
    return (
      <form className="panel" onSubmit={submitDispute}>
        <h3>File a Dispute / Support Ticket</h3>
        <div className="formgrid">
          <label>Subject<input required value={disputeForm.subject} onChange={e => setDisputeForm({ ...disputeForm, subject: e.target.value })} /></label>
          <label>Category<select value={disputeForm.category} onChange={e => setDisputeForm({ ...disputeForm, category: e.target.value })}><option value="payment">Payment</option><option value="quality">Quality</option><option value="delivery">Delivery</option><option value="fraud">Fraud</option></select></label>
        </div>
        <label>Details<textarea value={disputeForm.description} onChange={e => setDisputeForm({ ...disputeForm, description: e.target.value })} /></label>
        <button className="btn" style={{ marginTop: '10px' }}>Submit Ticket</button>
      </form>
    );
  }

  return (
    <>
      <div className="pagehead"><div><div className="eyebrow">ADMIN ANALYTICS</div><h1>Platform Funnel, Districts &amp; Disputes</h1><p>Sign-up → KYC → Listing → Order → Payout conversion funnel, district reach, and dispute resolution.</p></div></div>
      <div className="twocol">
        <div className="panel">
          <h3>Marketplace Conversion Funnel</h3>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.funnel || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="stage" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#0f3822" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel">
          <h3>Users by District</h3>
          <SimpleTable heads={['District', 'Users']} rows={(data?.byDistrict || []).map(d => [d.district, d.users])} />
        </div>
      </div>
      <div className="panel">
        <h3>Dispute Resolution Queue</h3>
        <SimpleTable heads={['Subject', 'Category', 'Reporter', 'Status', 'Action']} rows={(data?.disputes || []).map(d => [
          d.subject, d.category, d.reporter?.name || '—', d.status,
          <select key={d._id} value={d.status} onChange={async e => {
            await api(`/next/disputes/${d._id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
            load(); notifyToast('Dispute status updated');
          }}>
            <option value="open">open</option><option value="investigating">investigating</option><option value="resolved">resolved</option><option value="dismissed">dismissed</option>
          </select>
        ])} />
      </div>
    </>
  );
}
