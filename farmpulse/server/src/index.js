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
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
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
    if (!origin || allowedOrigins.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return cb(null, true);
    }
    return cb(null, false);
  }
}));
app.use(express.json({ limit: '8mb' }));
app.use('/data', express.static(path.resolve(__dirname, '../data')));

const uploadDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

const normRole = r => String(r || 'farmer').trim().toLowerCase();

const sign = u => jwt.sign(
  { id: u._id, role: normRole(u.role), name: u.name },
  JWT_SECRET,
  { expiresIn: '7d' }
);

const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return res.status(401).json({ message: 'Please log in' });
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { ...decoded, role: normRole(decoded.role) };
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
    mlApi: mlOnline ? 'connected' : 'offline'
  });
});

// Auth routes
app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = 'farmer', district = 'Hyderabad' } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const allowedRoles = ['farmer', 'buyer', 'middleman', 'officer', 'cold_storage'];
  if (!name?.trim() || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !password || String(password).length < 8 || !allowedRoles.includes(role)) {
    return res.status(400).json({ message: 'Enter name, valid email and password (at least 8 characters). Choose a valid role.' });
  }
  if (await User.findOne({ email: cleanEmail })) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  const u = await User.create({
    name: name.trim(),
    email: cleanEmail,
    phone: phone ? String(phone).trim() : '',
    district: district ? String(district).trim() : 'Hyderabad',
    role,
    passwordHash: await bcrypt.hash(String(password), 12)
  });
  res.status(201).json({
    token: sign(u),
    user: { id: u._id, name: u.name, email: u.email, role: u.role, district: u.district }
  });
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  const u = await User.findOne({ email: cleanEmail });
  if (!u || !u.active || !(await bcrypt.compare(String(req.body?.password || ''), u.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password, or account disabled' });
  }
  res.json({
    token: sign(u),
    user: { id: u._id, name: u.name, email: u.email, role: normRole(u.role), district: u.district }
  });
}));

app.get('/api/auth/me', auth, asyncHandler(async (req, res) => {
  const u = await User.findById(req.user.id).select('-passwordHash');
  if (!u) return res.status(404).json({ message: 'User not found' });
  res.json(u);
}));

// Dashboard aggregation
app.get('/api/dashboard', auth, asyncHandler(async (req, res) => {
  const filter = req.user.role === 'farmer' ? { owner: req.user.id } : {};
  const orderFilter = req.user.role === 'farmer' ? { farmer: req.user.id } : req.user.role === 'buyer' ? { buyer: req.user.id } : {};
  const [farms, crops, expenses, sales, users, orders, listings, advisories, coldStorage, shipments, smsAlerts, lifecycleCount] = await Promise.all([
    Farm.countDocuments(filter),
    Crop.find(filter),
    Expense.find(filter),
    Sale.find(filter),
    User.countDocuments(),
    Order.countDocuments(orderFilter),
    Listing.countDocuments({ status: 'Open' }),
    Advisory.countDocuments(),
    ColdStorageBatch.countDocuments(),
    Shipment.countDocuments(),
    SmsAlert.countDocuments(),
    LifecycleRecord.countDocuments()
  ]);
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
    farms, crops: crops.length, expenseTotal, revenue, profit: revenue - expenseTotal,
    users, orders, listings, advisories, coldStorage, shipments, smsAlerts, lifecycleCount,
    cropSummary, monthly
  });
}));

// CRUD resources for farmers (admins can also view/manage)
const resources = { farms: Farm, soils: Soil, crops: Crop, expenses: Expense, sales: Sale };
for (const [key, Model] of Object.entries(resources)) {
  app.get('/api/' + key, auth, asyncHandler(async (req, res) => {
    const q = req.user.role === 'farmer' ? { owner: req.user.id } : {};
    res.json(await Model.find(q).sort({ createdAt: -1 }));
  }));

  app.post('/api/' + key, auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
    const payload = { ...req.body, owner: req.user.id };
    if (key === 'soils' && !payload.testedOn) payload.testedOn = new Date();
    if ((key === 'expenses' || key === 'sales') && !payload.date) payload.date = new Date();
    const doc = await Model.create(payload);
    res.status(201).json(doc);
  }));

  app.put('/api/' + key + '/:id', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid record ID' });
    const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
    const d = await Model.findOneAndUpdate(q, req.body, { new: true, runValidators: true });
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
  if (req.query.district && req.query.district !== 'All') q.district = req.query.district;
  if (req.query.crop && req.query.crop !== 'All') q.crop = req.query.crop;
  res.json(await MarketPrice.find(q).sort({ date: 1 }).limit(5000));
}));

// Listings & Orders
app.get('/api/listings', asyncHandler(async (req, res) => {
  res.json(await Listing.find({ status: 'Open' }).populate('owner', 'name district').sort({ createdAt: -1 }));
}));

app.post('/api/listings', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
  const { cropName, quantityKg, pricePerKg, location, district, description } = req.body || {};
  if (!cropName?.trim() || Number(quantityKg) <= 0 || Number(pricePerKg) <= 0) {
    return res.status(400).json({ message: 'Provide crop name, positive quantity (kg), and positive price per kg.' });
  }
  const doc = await Listing.create({
    owner: req.user.id,
    cropName: cropName.trim(),
    quantityKg: Number(quantityKg),
    pricePerKg: Number(pricePerKg),
    location: location || '',
    district: district || 'Hyderabad',
    description: description || ''
  });
  res.status(201).json(await doc.populate('owner', 'name district'));
}));

app.delete('/api/listings/:id', auth, roles('farmer', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid listing ID' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const doc = await Listing.findOneAndDelete(q);
  doc ? res.json({ ok: true }) : res.status(404).json({ message: 'Listing not found' });
}));

app.post('/api/orders', auth, roles('buyer', 'farmer', 'middleman', 'officer', 'cold_storage', 'admin'), asyncHandler(async (req, res) => {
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
    message: req.body.message || 'Order from FarmPulse'
  });
  res.status(201).json(order);
}));

app.get('/api/orders', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'farmer' ? { farmer: req.user.id } : req.user.role === 'buyer' ? { buyer: req.user.id } : {};
  res.json(await Order.find(q).populate('listing').populate('buyer', 'name').populate('farmer', 'name').sort({ createdAt: -1 }));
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
    ? { $or: [{ district: req.query.district }, { district: 'All' }] }
    : {};
  res.json(await Advisory.find(q).populate('author', 'name').sort({ createdAt: -1 }));
}));

app.post('/api/advisories', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  res.status(201).json(await Advisory.create({ ...req.body, author: req.user.id }));
}));

app.delete('/api/advisories/:id', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid advisory ID' });
  const d = await Advisory.findByIdAndDelete(req.params.id);
  d ? res.json({ ok: true }) : res.status(404).json({ message: 'Advisory not found' });
}));

// Admin
app.get('/api/admin/users', auth, roles('admin'), asyncHandler(async (req, res) => {
  res.json(await User.find().select('-passwordHash').sort({ createdAt: -1 }));
}));

app.patch('/api/admin/users/:id/active', auth, roles('admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID' });
  const u = await User.findByIdAndUpdate(req.params.id, { active: !!req.body.active }, { new: true }).select('-passwordHash');
  u ? res.json(u) : res.status(404).json({ message: 'User not found' });
}));

app.get('/api/admin/stats', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  res.json({
    farmers: await User.countDocuments({ role: 'farmer' }),
    buyers: await User.countDocuments({ role: 'buyer' }),
    farms: await Farm.countDocuments(),
    advisories: await Advisory.countDocuments(),
    orders: await Order.countDocuments(),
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
  const q = req.user.role === 'farmer' ? { owner: req.user.id } : {};
  const docs = await Upload.find(q).sort({ createdAt: -1 }).limit(20);
  res.json(docs.map(d => ({ ...d.toObject(), imageUrl: '/uploads/' + d.filename })));
}));

app.post('/api/disease/scan', auth, roles('farmer', 'officer', 'admin'), uploader.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Upload a JPG, PNG or WEBP image under 8 MB' });
  const note = process.env.PLANT_HEALTH_API_KEY
    ? 'Provider key detected, but provider adapter must be configured and validated before clinical-style results are enabled.'
    : 'Image uploaded successfully. A verified plant-disease model/API is not configured yet, so no disease label is being guessed.';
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
app.get('/api/lifecycle', asyncHandler(async (req, res) => {
  const q = req.query.stage ? { stage: req.query.stage } : {};
  res.json(await LifecycleRecord.find(q).sort({ createdAt: -1 }));
}));
app.post('/api/lifecycle', asyncHandler(async (req, res) => {
  res.status(201).json(await LifecycleRecord.create(req.body));
}));
app.patch('/api/lifecycle/:id', asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const d = await LifecycleRecord.findByIdAndUpdate(req.params.id, { status: req.body.status, notes: req.body.notes }, { new: true });
  d ? res.json(d) : res.status(404).json({ message: 'Record not found' });
}));
app.delete('/api/lifecycle/:id', asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  await LifecycleRecord.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

app.get('/api/cold-storage', asyncHandler(async (req, res) => {
  res.json(await ColdStorageBatch.find().sort({ createdAt: -1 }));
}));
app.post('/api/cold-storage', asyncHandler(async (req, res) => {
  res.status(201).json(await ColdStorageBatch.create(req.body));
}));
app.delete('/api/cold-storage/:id', asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  await ColdStorageBatch.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

app.get('/api/transportation', asyncHandler(async (req, res) => {
  res.json(await Shipment.find().sort({ createdAt: -1 }));
}));
app.post('/api/transportation', asyncHandler(async (req, res) => {
  res.status(201).json(await Shipment.create(req.body));
}));
app.patch('/api/transportation/:id', asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const d = await Shipment.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  d ? res.json(d) : res.status(404).json({ message: 'Shipment not found' });
}));
app.delete('/api/transportation/:id', asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  await Shipment.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

// SMS / Alert Gateway
app.get('/api/alerts/sms', asyncHandler(async (req, res) => {
  res.json(await SmsAlert.find().sort({ createdAt: -1 }).limit(50));
}));
app.post('/api/alerts/sms', asyncHandler(async (req, res) => {
  const { order = 'DEMO', phone = 'Not provided', channels = 'sms', message = '' } = req.body || {};
  const configured = Boolean((process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) || process.env.MSG91_AUTH_KEY);
  const status = configured ? 'provider-configured' : 'queued-demo';
  const doc = await SmsAlert.create({ order, phone, channels, message, status });
  res.status(201).json({
    alert: doc,
    providerConfigured: configured,
    note: configured
      ? 'Ready to dispatch via configured SMS provider.'
      : 'Saved to MongoDB alert log (demo mode). Add TWILIO_* or MSG91_AUTH_KEY in server/.env for live SMS.'
  });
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
app.get('/api/chat', asyncHandler(async (req, res) => {
  const q = req.query.room ? { room: req.query.room } : {};
  res.json(await ChatMessage.find(q).sort({ createdAt: 1 }).limit(100));
}));
app.post('/api/chat', asyncHandler(async (req, res) => {
  const { sender = 'User', role = 'Farmer', text = '', room = 'general' } = req.body || {};
  if (!String(text).trim()) return res.status(400).json({ message: 'Message required' });
  res.status(201).json(await ChatMessage.create({ sender, role, text: String(text).trim(), room }));
}));

app.get('/api/advanced/status', asyncHandler(async (req, res) => {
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
      lifecycle: await LifecycleRecord.countDocuments(),
      coldStorage: await ColdStorageBatch.countDocuments(),
      shipments: await Shipment.countDocuments(),
      smsAlerts: await SmsAlert.countDocuments(),
      chatMessages: await ChatMessage.countDocuments(),
      uploads: await Upload.countDocuments()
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
