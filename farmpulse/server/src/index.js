import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  User, Farm, Soil, Crop, Expense, Sale, Listing, Order, Advisory,
  MarketPrice, Upload, LifecycleRecord, ColdStorageBatch, Shipment,
  SmsAlert, ChatMessage
} from './models.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'local-development-only-change-me');
if (!JWT_SECRET || (process.env.NODE_ENV === 'production' && JWT_SECRET.length < 32)) {
  console.error('Set JWT_SECRET to a random value with at least 32 characters before production startup.');
  process.exit(1);
}
const DEMO_MODE = process.env.DEMO_MODE === 'true';
const ML_API_URL = process.env.ML_API_URL || 'http://127.0.0.1:8000';
const LOCAL_MONGODB_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/farmpulse';

let dbMode = 'connecting';

const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const defaultOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174'
];
const allowedOrigins = new Set([...defaultOrigins, ...configuredOrigins]);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.has(origin) || (process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
      return cb(null, true);
    }
    return cb(null, false);
  }
}));
app.use(express.json({ limit: '1mb' }));
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=(self)');
  next();
});
app.use('/data', express.static(path.resolve(__dirname, '../data')));

const uploadDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const normRole = r => String(r || 'farmer').trim().toLowerCase();

const sign = u => jwt.sign(
  { id: u._id, role: normRole(u.role), name: u.name },
  JWT_SECRET,
  { expiresIn: '7d' }
);

const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const loginAttempts = new Map();
function rateLimitAuth(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const attempts = (loginAttempts.get(key) || []).filter(time => now - time < 15 * 60 * 1000);
  if (attempts.length >= 20) return res.status(429).json({ message: 'Too many sign-in attempts. Wait 15 minutes and try again.' });
  attempts.push(now);
  loginAttempts.set(key, attempts);
  next();
}

async function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return res.status(401).json({ message: 'Please log in' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const activeUser = await User.findById(decoded.id).select('name role active');
    if (!activeUser?.active) return res.status(401).json({ message: 'Account is missing or disabled. Please sign in again.' });
    req.user = { id: String(activeUser._id), name: activeUser.name, role: normRole(activeUser.role) };
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

const roles = (...r) => {
  const allowed = r.map(normRole);
  return (req, res, next) =>
    allowed.includes(normRole(req.user?.role))
      ? next()
      : res.status(403).json({ message: 'You do not have permission for this action' });
};

const isValidId = id => mongoose.Types.ObjectId.isValid(id);

app.get('/uploads/:filename', auth, asyncHandler(async (req, res) => {
  const filename = path.basename(req.params.filename);
  if (!/^[0-9]+-[A-Za-z0-9._-]+$/.test(filename)) return res.sendStatus(404);
  const q = req.user.role === 'admin' ? { filename } : { filename, owner: req.user.id };
  if (!await Upload.exists(q)) return res.sendStatus(404);
  return res.sendFile(path.join(uploadDir, filename), err => { if (err && !res.headersSent) res.sendStatus(404); });
}));

app.get('/api/demo/status', (req, res) => res.json({ demoMode: DEMO_MODE, demoAccounts: DEMO_MODE, warning: 'Demo accounts and records are for evaluation only. Never use demo credentials in production.' }));

app.get('/api/health', async (req, res) => {
  let mlOnline = false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 800);
    const r = await fetch(`${ML_API_URL}/health`, { signal: ctrl.signal });
    clearTimeout(t);
    mlOnline = r.ok;
  } catch {}
  res.json({
    status: 'ok',
    service: 'FarmPulse API',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    dbMode,
    mlApi: mlOnline ? 'connected' : 'offline',
    demoMode: DEMO_MODE
  });
});

// Auth routes
app.post('/api/auth/register', rateLimitAuth, asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = 'farmer', district = 'Hyderabad', privacyConsent } = req.body || {};
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ message: 'Enter a name, email, and password of at least 10 characters.' });
  const cleanEmail = String(email || '').trim().toLowerCase();
  const allowedRoles = ['farmer', 'buyer', 'middleman', 'officer', 'cold_storage'];
  if (!name.trim() || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || password.length < 10 || !allowedRoles.includes(role)) {
    return res.status(400).json({ message: 'Enter a name, valid email, password of at least 10 characters, and a valid role.' });
  }
  if (privacyConsent !== true) return res.status(400).json({ message: 'Confirm that you have reviewed the privacy notice before creating an account.' });
  if (await User.findOne({ email: cleanEmail })) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  const u = await User.create({
    name: name.trim(),
    email: cleanEmail,
    phone: phone ? String(phone).trim().slice(0, 30) : '',
    district: district ? String(district).trim().slice(0, 80) : 'Hyderabad',
    role,
    passwordHash: await bcrypt.hash(password, 12),
    privacyNoticeVersion: 'review-draft-2026-12',
    privacyAcceptedAt: new Date()
  });
  res.status(201).json({
    token: sign(u),
    user: { id: u._id, name: u.name, email: u.email, role: u.role, district: u.district }
  });
}));

app.post('/api/auth/login', rateLimitAuth, asyncHandler(async (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  const u = await User.findOne({ email: cleanEmail });
  if (!DEMO_MODE && cleanEmail.endsWith('@farmpulse.in')) return res.status(401).json({ message: 'Shared review accounts are disabled outside isolated demo mode.' });
  if (!u || !u.active || !(await bcrypt.compare(String(req.body?.password || ''), u.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password, or account disabled' });
  }
  res.json({ token: sign(u), user: { id: u._id, name: u.name, email: u.email, role: normRole(u.role), district: u.district } });
}));

app.post('/api/demo/login', rateLimitAuth, asyncHandler(async (req, res) => {
  if (!DEMO_MODE) return res.status(404).json({ message: 'Demo sign-in is disabled.' });
  const demoUsers = { farmer: 'farmer@farmpulse.in', buyer: 'buyer@farmpulse.in', middleman: 'middleman@farmpulse.in', cold_storage: 'cold@farmpulse.in', officer: 'officer@farmpulse.in', admin: 'admin@farmpulse.in' };
  const email = demoUsers[String(req.body?.role || '').toLowerCase()];
  if (!email) return res.status(400).json({ message: 'Select a valid demo review role.' });
  const user = await User.findOne({ email, active: true });
  if (!user) return res.status(503).json({ message: 'Demo account is unavailable. Seed only an isolated review database.' });
  res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: normRole(user.role), district: user.district }, demoMode: true, warning: 'Isolated company-review account only. Do not use with real personal or farm data.' });
}));

app.get('/api/auth/me', auth, asyncHandler(async (req, res) => {
  const u = await User.findById(req.user.id).select('-passwordHash');
  if (!u) return res.status(404).json({ message: 'User not found' });
  res.json(u);
}));

app.delete('/api/auth/delete-account', auth, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const uploads = await Upload.find({ owner: userId }).select('filename');
  await Promise.all([
    Farm.deleteMany({ owner: userId }), Soil.deleteMany({ owner: userId }), Crop.deleteMany({ owner: userId }),
    Expense.deleteMany({ owner: userId }), Sale.deleteMany({ owner: userId }), Listing.deleteMany({ owner: userId }),
    Order.deleteMany({ $or: [{ farmer: userId }, { buyer: userId }] }), Advisory.deleteMany({ author: userId }),
    Upload.deleteMany({ owner: userId }), LifecycleRecord.deleteMany({ owner: userId }), ColdStorageBatch.deleteMany({ owner: userId }),
    Shipment.deleteMany({ owner: userId }), SmsAlert.deleteMany({ owner: userId }), ChatMessage.deleteMany({ owner: userId })
  ]);
  for (const item of uploads) await fs.promises.unlink(path.join(uploadDir, item.filename)).catch(() => {});
  await User.deleteOne({ _id: userId });
  res.json({ deleted: true, message: 'Your account and app records were deleted.' });
}));

// Dashboard aggregation
app.get('/api/dashboard', auth, asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const farmScope = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const orderFilter = req.user.role === 'admin' ? {} : req.user.role === 'farmer' ? { farmer: req.user.id } : req.user.role === 'buyer' ? { buyer: req.user.id } : {};
  const lifecycleScope = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const [farmCount, farmRecords, crops, expenses, sales, orders, myOrders, listings, advisories, coldStorageBatches, shipmentRecords, lifecycleCount, smsAlerts, uploads] = await Promise.all([
    Farm.countDocuments(farmScope),
    Farm.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    Crop.find(filter),
    Expense.find(filter),
    Sale.find(filter),
    Order.countDocuments(orderFilter),
    Order.countDocuments(req.user.role === 'admin' ? {} : { $or: [{ farmer: req.user.id }, { buyer: req.user.id }] }),
    Listing.countDocuments({ status: 'Open' }),
    Advisory.countDocuments(),
    ColdStorageBatch.find({}).populate('owner', 'role').sort({ createdAt: -1 }).limit(100).lean(),
    Shipment.find({}).populate('owner', 'role').sort({ createdAt: -1 }).limit(100).lean(),
    LifecycleRecord.countDocuments(lifecycleScope),
    SmsAlert.countDocuments({ owner: req.user.id }),
    Upload.countDocuments({ owner: req.user.id })
  ]);
  const activeOrders = await Order.countDocuments({ ...orderFilter, status: { $in: ['Pending', 'Accepted'] } });
  const platformOrders = await Order.countDocuments({ status: { $in: ['Pending', 'Accepted'] } });
  const coldStorage = coldStorageBatches.length;
  const shipments = shipmentRecords.length;
  const coldStorageQuantityKg = coldStorageBatches.reduce((sum, batch) => sum + (Number(batch.quantity) || 0), 0);
  const farmAreaAcres = farmRecords.reduce((sum, farm) => sum + (Number(farm.areaAcres) || 0), 0);
  const expenseTotal = expenses.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const revenue = sales.reduce((s, x) => s + (Number(x.quantityKg) || 0) * (Number(x.pricePerKg) || 0), 0);
  const cropSummary = crops.slice(0, 12).map(c => {
    const cost = expenses.filter(e => String(e.crop) === String(c._id)).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const income = sales.filter(x => String(x.crop) === String(c._id)).reduce((s, x) => s + (Number(x.quantityKg) || 0) * (Number(x.pricePerKg) || 0), 0);
    return { crop: c.name, expense: cost, revenue: income, profit: income - cost };
  }).filter(x => x.expense > 0 || x.revenue > 0);

  const now = new Date();
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const monthExpenses = expenses.filter(x => {
      if (!x.date) return false;
      const z = new Date(x.date);
      return z.getFullYear() === d.getFullYear() && z.getMonth() === d.getMonth();
    }).reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const monthRevenue = sales.filter(x => {
      if (!x.date) return false;
      const z = new Date(x.date);
      return z.getFullYear() === d.getFullYear() && z.getMonth() === d.getMonth();
    }).reduce((s, x) => s + (Number(x.quantityKg) || 0) * (Number(x.pricePerKg) || 0), 0);
    return { month: d.toLocaleString('en-US', { month: 'short' }), expense: monthExpenses, revenue: monthRevenue };
  });

  res.json({
    farms: farmCount, farmAreaAcres, farmRecords, crops: crops.length, cropsCount: crops.length, expenseTotal, expenses: expenses.map(item => ({ id: item._id, category: item.category, amount: Number(item.amount) || 0, date: item.date, crop: crops.find(crop => String(crop._id) === String(item.crop))?.name || 'Farm expense' })), revenue, sales: sales.map(item => ({ id: item._id, crop: crops.find(crop => String(crop._id) === String(item.crop))?.name || 'Farm sale', quantityKg: item.quantityKg, pricePerKg: item.pricePerKg, total: (Number(item.quantityKg) || 0) * (Number(item.pricePerKg) || 0), date: item.date })), profit: revenue - expenseTotal,
    orders: myOrders, platformOrders, activeOrders, listings, advisories, coldStorage, shipments, smsAlerts, lifecycleCount,
    coldStorageQuantityKg, coldStorageBatches, shipmentRecords,
    tracked: { farms: farmCount, farmAreaAcres, crops: crops.length, personalOrders: orders, platformOrders, activeOrders, openListings: listings, coldStorageBatches: coldStorage, coldStorageQuantityKg, shipments, smsAlerts, lifecycleRecords: lifecycleCount, uploads },
    cropSummary, monthly
  });
}));

// CRUD resources for farmers (admins can also view/manage)
const resources = { farms: Farm, soils: Soil, crops: Crop, expenses: Expense, sales: Sale };
for (const [key, Model] of Object.entries(resources)) {
  app.get('/api/' + key, auth, asyncHandler(async (req, res) => {
    const q = req.user.role === 'admin' ? {} : { owner: req.user.id };
    res.json(await Model.find(q).sort({ createdAt: -1 }).limit(500));
  }));

  app.post('/api/' + key, auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
    const allowedFields = {
      farms: ['name', 'location', 'district', 'areaAcres', 'irrigation'],
      soils: ['farm', 'ph', 'nitrogen', 'phosphorus', 'potassium', 'testedOn'],
      crops: ['farm', 'name', 'season', 'sowingDate', 'areaAcres', 'status'],
      expenses: ['crop', 'category', 'amount', 'date', 'note'],
      sales: ['crop', 'quantityKg', 'pricePerKg', 'buyerName', 'date']
    }[key];
    const payload = Object.fromEntries(Object.entries(req.body || {}).filter(([field]) => allowedFields.includes(field)));
    payload.owner = req.user.id;
    if (key === 'soils' && !payload.testedOn) payload.testedOn = new Date();
    if ((key === 'expenses' || key === 'sales') && !payload.date) payload.date = new Date();
    for (const [field, value] of Object.entries(payload)) if (typeof value === 'string' && value.length > 2000) return res.status(400).json({ message: 'Text fields must be 2,000 characters or fewer.' });
    const doc = await Model.create(payload);
    res.status(201).json(doc);
  }));

  app.put('/api/' + key + '/:id', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid record ID' });
    const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
    const fields = {
      farms: ['name', 'location', 'district', 'areaAcres', 'irrigation'],
      soils: ['farm', 'ph', 'nitrogen', 'phosphorus', 'potassium', 'testedOn'],
      crops: ['farm', 'name', 'season', 'sowingDate', 'areaAcres', 'status'],
      expenses: ['crop', 'category', 'amount', 'date', 'note'],
      sales: ['crop', 'quantityKg', 'pricePerKg', 'buyerName', 'date']
    }[key];
    const changes = Object.fromEntries(Object.entries(req.body || {}).filter(([field]) => fields.includes(field)));
    for (const [field, value] of Object.entries(changes)) if (typeof value === 'string' && value.length > 2000) return res.status(400).json({ message: 'Text fields must be 2,000 characters or fewer.' });
    const d = await Model.findOneAndUpdate(q, changes, { new: true, runValidators: true, strict: true });
    d ? res.json(d) : res.status(404).json({ message: 'Record not found' });
  }));

  app.delete('/api/' + key + '/:id', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid record ID' });
    const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
    const d = await Model.findOneAndDelete(q);
    d ? res.json({ ok: true }) : res.status(404).json({ message: 'Record not found' });
  }));
}

// Smart crop suggestion (Rule-based + optional FastAPI ML predictions)
app.post('/api/suggest', auth, asyncHandler(async (req, res) => {
  const { ph = 6.5, nitrogen = 40, phosphorus = 40, potassium = 35, rainfall = 100, season = 'Kharif', water = 'Medium' } = req.body || {};
  const phNum = Number(ph) || 6.5;
  const nNum = Number(nitrogen) || 40;
  const pNum = Number(phosphorus) || 40;
  const kNum = Number(potassium) || 35;
  const rNum = Number(rainfall) || 100;

  const rules = [
    ['Rice', 5.5, 7.0, 'Kharif', 'High'],
    ['Maize', 5.5, 7.5, 'Kharif', 'Medium'],
    ['Groundnut', 5.5, 7.0, 'Rabi', 'Low'],
    ['Cotton', 5.5, 8.0, 'Kharif', 'Medium'],
    ['Soybean', 6.0, 7.5, 'Kharif', 'Medium'],
    ['Chickpea', 6.0, 8.0, 'Rabi', 'Low'],
    ['Tomato', 5.5, 7.5, 'Rabi', 'Medium'],
    ['Millet', 5.0, 8.0, 'Kharif', 'Low']
  ];
  const suggestions = rules.map(([crop, min, max, s, w]) => {
    let score = 0;
    const reasons = [];
    if (phNum >= min && phNum <= max) { score += 40; reasons.push(`Soil pH ${phNum} fits ${min}-${max}`); }
    if (season === s) { score += 30; reasons.push(`Suitable for ${season}`); }
    if (water === w) { score += 20; reasons.push(`${water} water requirement matches`); }
    if (nNum >= 30) { score += 10; reasons.push('Nitrogen level is adequate for this indicative rule'); }
    return { crop, score, reasons };
  }).sort((a, b) => b.score - a.score).slice(0, 5);

  let mlRecommendations = null;
  let mlSource = 'offline';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1800);
    const mlRes = await fetch(`${ML_API_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ph: phNum, nitrogen: nNum, phosphorus: pNum, potassium: kNum, rainfall: rNum, season }),
      signal: ctrl.signal
    });
    clearTimeout(t);
    if (mlRes.ok) {
      const mlJson = await mlRes.json();
      mlRecommendations = mlJson.recommendations || null;
      mlSource = 'fastapi-random-forest';
    }
  } catch {}

  res.json({
    suggestions,
    mlRecommendations,
    mlSource,
    disclaimer: 'Indicative rule-based + optional sample ML recommendations only. Confirm with a local agriculture officer; this is not a yield guarantee.'
  });
}));

// Weather & Irrigation advisory (Open-Meteo live data with graceful fallback)
const districtCoords = {
  Hyderabad: [17.385, 78.4867],
  Rangareddy: [17.3064, 78.3812],
  Warangal: [17.9689, 79.5941],
  Nalgonda: [17.0575, 79.2684],
  Suryapet: [17.1415, 79.6236],
  Khammam: [17.2473, 80.1514],
  Nizamabad: [18.6725, 78.0941],
  Karimnagar: [18.4386, 79.1288],
  Adilabad: [19.6641, 78.532],
  Mahabubnagar: [16.7488, 78.0035],
  Medak: [18.0461, 78.2608],
  Siddipet: [18.1019, 78.8521],
  Sangareddy: [17.619, 78.0816]
};
const weatherCache = new Map();
app.get('/api/weather', asyncHandler(async (req, res) => {
  const district = String(req.query.district || 'Hyderabad');
  const [lat, lon] = districtCoords[district] || districtCoords.Hyderabad;
  const cached = weatherCache.get(district);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    return res.json(cached.data);
  }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3500);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=precipitation_probability_max,temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=Asia%2FKolkata`;
    const r = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('Weather API unavailable');
    const j = await r.json();
    const temp = j.current?.temperature_2m ?? 28;
    const humidity = j.current?.relative_humidity_2m ?? 58;
    const rainChance = j.daily?.precipitation_probability_max?.[0] ?? 15;
    const wind = j.current?.wind_speed_10m ?? 10;
    const advice = rainChance >= 60
      ? 'High chance of rain — pause irrigation and delay foliar spraying.'
      : temp >= 35
        ? 'High heat — prefer early-morning drip irrigation and mulching.'
        : humidity >= 80
          ? 'High humidity — inspect lower leaves for early fungal blight.'
          : 'Favorable field conditions for routine irrigation and monitoring.';
    const data = { source: 'open-meteo', district, temp, humidity, wind, rainChance, advice, daily: j.daily || null };
    weatherCache.set(district, { at: Date.now(), data });
    return res.json(data);
  } catch {
    return res.json({
      source: 'demo-fallback',
      district,
      temp: 29,
      humidity: 56,
      wind: 11,
      rainChance: 20,
      advice: 'Estimated Telangana advisory (offline fallback): moderate weather — drip irrigate in early morning.',
      daily: null
    });
  }
}));

// Market prices
app.get('/api/market/prices', asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.district && req.query.district !== 'All') q.district = String(req.query.district).slice(0, 100);
  if (req.query.crop && req.query.crop !== 'All') q.crop = String(req.query.crop).slice(0, 100);
  res.json(await MarketPrice.find(q).sort({ date: 1 }).limit(1000));
}));

// Listings & Orders
app.get('/api/listings', asyncHandler(async (req, res) => {
  res.json(await Listing.find({ status: 'Open' }).populate('owner', 'name district').sort({ createdAt: -1 }).limit(500));
}));

app.post('/api/listings', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
  const { cropName, quantityKg, pricePerKg, location, district, description } = req.body || {};
  if (typeof cropName !== 'string' || !cropName.trim() || !Number.isFinite(Number(quantityKg)) || Number(quantityKg) <= 0 || !Number.isFinite(Number(pricePerKg)) || Number(pricePerKg) <= 0) {
    return res.status(400).json({ message: 'Provide crop name, positive quantity (kg), and positive price per kg.' });
  }
  const doc = await Listing.create({
    owner: req.user.id,
    cropName: cropName.trim().slice(0, 100),
    quantityKg: Number(quantityKg),
    pricePerKg: Number(pricePerKg),
    location: String(location || '').slice(0, 150),
    district: String(district || 'Hyderabad').slice(0, 80),
    description: String(description || '').slice(0, 2000)
  });
  res.status(201).json(await doc.populate('owner', 'name district'));
}));

app.delete('/api/listings/:id', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid listing ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const doc = await Listing.findOneAndDelete(q);
  doc ? res.json({ ok: true }) : res.status(404).json({ message: 'Listing not found' });
}));

app.post('/api/orders', auth, roles('buyer', 'farmer', 'middleman', 'admin'), asyncHandler(async (req, res) => {
  const qty = Number(req.body?.quantityKg);
  if (!isValidId(req.body?.listing) || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Provide a valid listing and positive quantity.' });
  }
  const listing = await Listing.findById(req.body.listing);
  if (!listing || listing.status !== 'Open' || qty > listing.quantityKg) {
    return res.status(400).json({ message: 'Listing unavailable or requested quantity exceeds available quantity' });
  }
  const order = await Order.create({
    listing: listing._id,
    buyer: req.user.id,
    farmer: listing.owner,
    quantityKg: qty,
    message: String(req.body.message || 'Order from FarmPulse').slice(0, 1000)
  });
  res.status(201).json(order);
}));

app.get('/api/orders', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? {} : { $or: [{ farmer: req.user.id }, { buyer: req.user.id }] };
  res.json(await Order.find(q).populate('listing').populate('buyer', 'name').populate('farmer', 'name').sort({ createdAt: -1 }).limit(500));
}));

app.patch('/api/orders/:id', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid order ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, farmer: req.user.id };
  const order = await Order.findOne(q);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (!['Pending', 'Accepted', 'Rejected', 'Completed'].includes(req.body?.status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const prevStatus = order.status;
  order.status = req.body.status;
  await order.save();
  if (order.status === 'Completed' && prevStatus !== 'Completed') {
    const l = await Listing.findById(order.listing);
    if (l) {
      l.quantityKg = Math.max(0, l.quantityKg - order.quantityKg);
      if (!l.quantityKg) l.status = 'Sold';
      await l.save();
    }
  }
  res.json(order);
}));

// Advisories
app.get('/api/advisories', asyncHandler(async (req, res) => {
  const q = req.query.district && req.query.district !== 'All'
    ? { $or: [{ district: String(req.query.district).slice(0, 100) }, { district: 'All' }] }
    : {};
  res.json(await Advisory.find(q).populate('author', 'name').sort({ createdAt: -1 }).limit(500));
}));

app.post('/api/advisories', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  const { title, body, crop, district, language } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof body !== 'string' || !body.trim()) return res.status(400).json({ message: 'Advisory title and details are required.' });
  res.status(201).json(await Advisory.create({ title: title.trim().slice(0, 200), body: body.trim().slice(0, 5000), crop: String(crop || 'All crops').slice(0, 100), district: String(district || 'All').slice(0, 100), language: String(language || 'English').slice(0, 40), author: req.user.id }));
}));

app.delete('/api/advisories/:id', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid advisory ID' });
  const d = await Advisory.findByIdAndDelete(req.params.id);
  d ? res.json({ ok: true }) : res.status(404).json({ message: 'Advisory not found' });
}));

// Admin
app.get('/api/admin/users', auth, roles('admin'), asyncHandler(async (req, res) => {
  res.json(await User.find().select('-passwordHash').sort({ createdAt: -1 }).limit(1000));
}));

app.patch('/api/admin/users/:id/active', auth, roles('admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID' });
  const u = await User.findByIdAndUpdate(req.params.id, { active: !!req.body.active }, { new: true }).select('-passwordHash');
  u ? res.json(u) : res.status(404).json({ message: 'User not found' });
}));

app.get('/api/admin/stats', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  const ownerScope = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const orderScope = req.user.role === 'admin' ? {} : { $or: [{ farmer: req.user.id }, { buyer: req.user.id }] };
  res.json({
    farmers: await User.countDocuments({ role: 'farmer' }),
    buyers: await User.countDocuments({ role: 'buyer' }),
    farms: await Farm.countDocuments(ownerScope),
    advisories: await Advisory.countDocuments(req.user.role === 'admin' ? {} : { author: req.user.id }),
    orders: await Order.countDocuments(orderScope),
    districts: 33
  });
}));

// Disease image upload + history
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_'))
});
const uploader = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG or WEBP images are allowed'), ok);
  }
});

app.get('/api/disease/scans', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const docs = await Upload.find(q).sort({ createdAt: -1 }).limit(20);
  res.json(docs.map(d => ({ ...d.toObject(), imageUrl: '/uploads/' + d.filename })));
}));

app.post('/api/disease/scan', auth, roles('farmer', 'officer', 'admin'), uploader.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Upload a JPG, PNG or WEBP image under 8 MB' });
  const note = 'Image stored for your review only. FarmPulse did not run a validated disease-detection model and provides no diagnosis.';
  const record = await Upload.create({
    owner: req.user.id,
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    analysisStatus: 'pending-model',
    analysisNote: note
  });
  res.status(202).json({
    id: record._id,
    imageUrl: '/uploads/' + req.file.filename,
    status: 'model-not-configured',
    message: note,
    nextSteps: [
      'Photograph one leaf in natural light, including both healthy and affected areas.',
      'Record crop name, growth stage and visible symptoms.',
      'Consult a local agricultural extension officer before applying pesticides.'
    ]
  });
}));

// Catalogs & Districts
app.get('/api/catalog/:category', (req, res) => {
  const allowed = ['vegetables', 'fruits', 'soils', 'seeds', 'fertilizers'];
  if (!allowed.includes(req.params.category)) return res.status(404).json({ message: 'Unknown catalog' });
  res.sendFile(path.resolve(__dirname, '../data/' + req.params.category + '.json'));
});

app.get('/api/districts', (req, res) => {
  res.sendFile(path.resolve(__dirname, '../data/districts-telangana.json'));
});

// Advanced Phase: Lifecycle, Cold Storage, Transportation
app.get('/api/lifecycle', auth, asyncHandler(async (req, res) => {
  const q = { ...(req.user.role === 'admin' ? {} : { owner: req.user.id }), ...(req.query.stage ? { stage: String(req.query.stage).slice(0, 100) } : {}) };
  res.json(await LifecycleRecord.find(q).sort({ createdAt: -1 }).limit(500));
}));
app.post('/api/lifecycle', auth, asyncHandler(async (req, res) => {
  const { stage, crop, date, status, notes } = req.body || {};
  if (!stage?.trim() || !crop?.trim() || !date) return res.status(400).json({ message: 'Stage, crop, and date are required.' });
  res.status(201).json(await LifecycleRecord.create({ owner: req.user.id, stage: stage.trim().slice(0, 100), crop: crop.trim().slice(0, 100), date, status: status || 'Planned', notes: String(notes || '').slice(0, 2000) }));
}));
app.patch('/api/lifecycle/:id', auth, asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const changes = {};
  if (typeof req.body.status === 'string' && ['Planned', 'In progress', 'Completed', 'Delayed'].includes(req.body.status)) changes.status = req.body.status;
  if (typeof req.body.notes === 'string') changes.notes = req.body.notes.slice(0, 2000);
  const d = await LifecycleRecord.findOneAndUpdate(q, changes, { new: true, runValidators: true });
  d ? res.json(d) : res.status(404).json({ message: 'Record not found' });
}));
app.delete('/api/lifecycle/:id', auth, asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const deleted = await LifecycleRecord.findOneAndDelete(q);
  deleted ? res.json({ ok: true }) : res.status(404).json({ message: 'Record not found' });
}));

app.get('/api/cold-storage', auth, asyncHandler(async (req, res) => {
  res.json(await ColdStorageBatch.find({}).populate('owner', 'role').sort({ createdAt: -1 }).limit(500));
}));
app.post('/api/cold-storage', auth, roles('cold_storage', 'admin'), asyncHandler(async (req, res) => {
  const { produce, batch, quantity, temperature, chamber } = req.body || {};
  if (!String(produce || '').trim() || !String(batch || '').trim() || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0 || !Number.isFinite(Number(temperature))) return res.status(400).json({ message: 'Provide produce, batch, a positive quantity, and a valid temperature.' });
  res.status(201).json(await ColdStorageBatch.create({ owner: req.user.id, produce: String(produce).trim().slice(0, 100), batch: String(batch).trim().slice(0, 100), quantity: Number(quantity), temperature: Number(temperature), chamber: String(chamber || '').slice(0, 100) }));
}));
app.delete('/api/cold-storage/:id', auth, roles('farmer', 'cold_storage', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const deleted = await ColdStorageBatch.findOneAndDelete(q);
  deleted ? res.json({ ok: true }) : res.status(404).json({ message: 'Record not found' });
}));

app.get('/api/transportation', auth, asyncHandler(async (req, res) => {
  res.json(await Shipment.find({}).select('-driver').populate('owner', 'role').sort({ createdAt: -1 }).limit(500));
}));
app.post('/api/transportation', auth, roles('farmer', 'middleman', 'cold_storage', 'admin'), asyncHandler(async (req, res) => {
  const { batch, vehicle, from, to, driver, status } = req.body || {};
  if (![batch, vehicle, from, to].every(v => typeof v === 'string' && v.trim())) return res.status(400).json({ message: 'Batch, vehicle, origin, and destination are required.' });
  res.status(201).json(await Shipment.create({ owner: req.user.id, batch: batch.trim().slice(0, 100), vehicle: vehicle.trim().slice(0, 100), from: from.trim().slice(0, 150), to: to.trim().slice(0, 150), driver: String(driver || '').slice(0, 100), status: ['Scheduled', 'In transit', 'Delivered', 'Delayed'].includes(status) ? status : 'Scheduled' }));
}));
app.patch('/api/transportation/:id', auth, roles('farmer', 'middleman', 'cold_storage', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  if (!['Scheduled', 'In transit', 'Delivered', 'Delayed'].includes(req.body?.status)) return res.status(400).json({ message: 'Invalid shipment status.' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const d = await Shipment.findOneAndUpdate(q, { status: req.body.status }, { new: true, runValidators: true });
  d ? res.json(d) : res.status(404).json({ message: 'Shipment not found' });
}));
app.delete('/api/transportation/:id', auth, roles('farmer', 'middleman', 'cold_storage', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const deleted = await Shipment.findOneAndDelete(q);
  deleted ? res.json({ ok: true }) : res.status(404).json({ message: 'Shipment not found' });
}));

// SMS / Alert Gateway
app.get('/api/alerts/sms', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? {} : { owner: req.user.id };
  res.json(await SmsAlert.find(q).sort({ createdAt: -1 }).limit(50));
}));
app.post('/api/alerts/sms', auth, asyncHandler(async (req, res) => {
  const { order = 'DEMO', phone = 'Not provided', channels = 'sms', message = '' } = req.body || {};
  const providerConfigured = Boolean((process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) || process.env.MSG91_AUTH_KEY);
  const status = 'queued-demo';
  const doc = await SmsAlert.create({ owner: req.user.id, order: String(order).slice(0, 100), phone: String(phone).slice(0, 30), channels: String(channels).slice(0, 50), message: String(message).slice(0, 1000), status });
  res.status(201).json({ alert: doc, providerConfigured: false, note: providerConfigured ? 'Provider credentials exist, but a verified send adapter is not implemented. No SMS was sent.' : 'Saved to your MongoDB demo log. No SMS was sent.' });
}));

// Live Mandi Price API with fallback
app.get('/api/market/live-prices', asyncHandler(async (req, res) => {
  try {
    if (process.env.DATA_GOV_API_KEY) {
      const r = await fetch(`https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${process.env.DATA_GOV_API_KEY}&format=json&limit=50`);
      const j = await r.json();
      return res.json({ source: 'data.gov.in', records: j.records || [] });
    }
  } catch {}
  const fallback = await MarketPrice.find().sort({ date: -1 }).limit(100);
  res.json({
    source: 'mongodb-fallback',
    records: fallback,
    note: 'Add DATA_GOV_API_KEY in server/.env to enable live Agmarknet feed.'
  });
}));

// Multi-role Chat
app.get('/api/chat', auth, asyncHandler(async (req, res) => {
  const q = { ...(req.query.room ? { room: String(req.query.room).slice(0, 100) } : {}), ...(req.user.role === 'admin' ? {} : { owner: req.user.id }) };
  res.json(await ChatMessage.find(q).sort({ createdAt: 1 }).limit(100));
}));
app.post('/api/chat', auth, asyncHandler(async (req, res) => {
  const { text = '', room = 'general' } = req.body || {};
  if (!String(text).trim() || String(text).length > 2000) return res.status(400).json({ message: 'Message is required and must be under 2,000 characters.' });
  res.status(201).json(await ChatMessage.create({ owner: req.user.id, sender: req.user.name, role: req.user.role, text: String(text).trim(), room: String(room).slice(0, 100) }));
}));

app.get('/api/advanced/status', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  let mlOnline = false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 800);
    const r = await fetch(`${ML_API_URL}/health`, { signal: ctrl.signal });
    clearTimeout(t);
    mlOnline = r.ok;
  } catch {}
  res.json({
    mongoLifecycle: true,
    mongoColdStorage: true,
    mongoTransportation: true,
    smsGateway: Boolean(process.env.TWILIO_ACCOUNT_SID || process.env.MSG91_AUTH_KEY),
    liveMandiApi: Boolean(process.env.DATA_GOV_API_KEY),
    mlDiseaseApi: Boolean(process.env.PLANT_HEALTH_API_KEY),
    mlCropApi: mlOnline,
    dbMode,
    gpsMap: true,
    realtimeChat: true,
    counts: {
      lifecycle: await LifecycleRecord.countDocuments({ owner: req.user.id }),
      coldStorage: await ColdStorageBatch.countDocuments({ owner: req.user.id }),
      shipments: await Shipment.countDocuments({ owner: req.user.id }),
      smsAlerts: await SmsAlert.countDocuments({ owner: req.user.id }),
      chatMessages: await ChatMessage.countDocuments({ owner: req.user.id }),
      uploads: await Upload.countDocuments({ owner: req.user.id })
    }
  });
}));

// Error handler
app.use((err, req, res, next) => {
  console.error('API Error:', err.message || err);
  if (err.name === 'CastError' || err.name === 'ValidationError' || err.name === 'MulterError' || /Only JPG/.test(err.message || '')) {
    return res.status(400).json({ message: err.message || 'Invalid request' });
  }
  res.status(500).json({ message: 'Server error' });
});

process.on('unhandledRejection', e => console.error('Unhandled API warning:', e?.message || e));

async function connectDatabase() {
  const primaryUri = process.env.MONGODB_URI;
  if (primaryUri && primaryUri !== LOCAL_MONGODB_URI) {
    try {
      await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 4000 });
      dbMode = primaryUri.includes('mongodb+srv') ? 'atlas' : 'configured';
      console.log(`MongoDB connected (${dbMode})`);
      return;
    } catch (e) {
      console.warn(`Primary MongoDB unreachable (${e.message}). Falling back to local MongoDB...`);
    }
  }
  try {
    await mongoose.connect(LOCAL_MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    dbMode = 'local';
    console.log(`MongoDB connected (local: ${LOCAL_MONGODB_URI})`);
  } catch (e) {
    dbMode = 'offline';
    console.error('MongoDB connection warning (static images/catalogs still served):', e.message);
  }
}

const port = Number(process.env.PORT) || 5001;
app.listen(port, () => console.log(`FarmPulse API running at http://localhost:${port}`));
connectDatabase();
