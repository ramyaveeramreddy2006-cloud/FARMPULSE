import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomBytes, randomInt, createHash, randomUUID } from 'crypto';
import nodemailer from 'nodemailer';
import { fileTypeFromFile } from 'file-type';
import {
  User, Farm, Soil, Crop, Expense, Sale, Listing, Order, Advisory,
  MarketPrice, Upload, LifecycleRecord, ColdStorageBatch, Shipment,
  SmsAlert, ChatMessage, AuditEvent, PaymentTransaction, Invoice, Offer, Review,
  PriceAlert, SensorReading, DeviceToken, OtpChallenge, DealRoom
} from './models.js';
import { getPaymentsConfig, computeSplit, createRazorpayOrder, createStripeCheckoutSession, verifyRazorpayPaymentSignature, verifyRazorpayWebhookSignature, verifyStripeWebhookSignature, refundRazorpayPayment, refundStripePayment } from './services/payments.js';
import { dispatchNotification, getNotificationsConfig } from './services/notifications.js';
import { getDiseaseAiConfig, analyzePlantImage } from './services/diseaseAi.js';
import { scanFileForMalware, isMalwareScanConfigured } from './services/malwareScan.js';
import { streamGstInvoicePdf, streamWaybillPdf } from './services/pdfDocs.js';
import { startMandiScheduler, syncAgmarknetPrices } from './services/mandiSync.js';
import { createNextGenRouter } from './routes/nextGen.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'local-development-only-change-me');
if (!JWT_SECRET || (process.env.NODE_ENV === 'production' && JWT_SECRET.length < 32)) {
  console.error('Set JWT_SECRET to a random value with at least 32 characters before production startup.');
  process.exit(1);
}
const DEMO_MODE = process.env.DEMO_MODE === 'true';
const MAIL_CONFIGURED = Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
const SMTP_CONFIGURED = MAIL_CONFIGURED;
const resetUrlBase = String(process.env.PASSWORD_RESET_URL || process.env.CLIENT_ORIGIN || '').split(',')[0].trim().replace(/\/$/, '');
const publicFrontendUrl = String(process.env.PUBLIC_FRONTEND_URL || resetUrlBase).trim().replace(/\/$/, '');
const productionConfigured = process.env.NODE_ENV === 'production' && process.env.DEMO_MODE === 'false' && Boolean(process.env.SITE_ADDRESS && !process.env.SITE_ADDRESS.includes('example.com') && process.env.CLIENT_ORIGIN?.startsWith('https://') && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM && process.env.PASSWORD_RESET_URL?.startsWith('https://') && MAIL_CONFIGURED);
const mailer = SMTP_CONFIGURED ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true',
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || '' } : undefined
}) : null;
const sendPasswordReset = async ({ email, token }) => {
  if (DEMO_MODE) {
    if (process.env.DEMO_RESET_TOKEN === 'true') return { previewToken: token };
    return {};
  }
  const resetUrl = new URL(`${resetUrlBase}/reset-password`);
  if (resetUrl.search || resetUrl.hash || resetUrl.username || resetUrl.password) throw new Error('Invalid password reset URL configuration.');
  if (!mailer || !resetUrlBase || !MAIL_CONFIGURED) throw new Error('Password recovery email is not configured.');
  const resetOrigin = new URL(resetUrlBase);
  if (!['https:', ...(DEMO_MODE ? ['http:'] : [])].includes(resetOrigin.protocol)) throw new Error('Password reset URL must use HTTPS outside isolated review mode.');
  if (process.env.NODE_ENV === 'production' && resetOrigin.origin !== new URL(process.env.CLIENT_ORIGIN).origin) throw new Error('Password reset URL origin must match the configured frontend origin.');
  await mailer.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'Reset your FarmPulse password',
    text: `Use this one-time link to reset your FarmPulse password. It expires in 30 minutes.\n\n${resetUrlBase}/reset-password#reset=${encodeURIComponent(token)}\n\nIf you did not request this, ignore this message.`
  });
  return {};
};
let mailServiceHealthy = !SMTP_CONFIGURED;
const FORCE_HTTPS = process.env.FORCE_HTTPS === 'true';
const alertWebhook = process.env.ALERT_WEBHOOK_URL ? new URL(process.env.ALERT_WEBHOOK_URL) : null;
if (alertWebhook && alertWebhook.protocol !== 'https:' && !(['127.0.0.1', 'localhost', '::1'].includes(alertWebhook.hostname) && process.env.NODE_ENV !== 'production')) {
  console.error('ALERT_WEBHOOK_URL must use HTTPS except for isolated local review.');
  process.exit(1);
}
const IS_PROD = process.env.NODE_ENV === 'production';
const COMPANY_NAME = String(process.env.COMPANY_NAME || '[Insert Legal Company Name]').trim();
const SUPPORT_EMAIL = String(process.env.SUPPORT_EMAIL || '[Insert Monitored Support Email]').trim();
const SUPPORT_PHONE = String(process.env.SUPPORT_PHONE || '').trim();
const PRIVACY_POLICY_URL = String(process.env.PRIVACY_POLICY_URL || '/privacy.html').trim();
const DELETE_ACCOUNT_URL = String(process.env.DELETE_ACCOUNT_URL || '/delete-account.html').trim();
const SUPPORT_URL = String(process.env.SUPPORT_URL || '/support.html').trim();
const DATA_RETENTION_DAYS = Number(process.env.DATA_RETENTION_DAYS) || 365;
const PRIVACY_NOTICE_VERSION = String(process.env.PRIVACY_NOTICE_VERSION || 'review-draft-2026-12').trim();
const HAS_LEGAL_PLACEHOLDERS = /\[|example\.|placeholder|replace/i.test(`${COMPANY_NAME} ${SUPPORT_EMAIL} ${PRIVACY_POLICY_URL} ${DELETE_ACCOUNT_URL}`);

const opsMetrics = {
  startedAt: new Date().toISOString(),
  requestsTotal: 0,
  errors5xx: 0,
  clientErrors: 0,
  dbDisconnects: 0,
  recentErrors: []
};
function recordOpsError(source, code, message, meta = {}) {
  const entry = {
    id: randomUUID().slice(0, 8),
    at: new Date().toISOString(),
    source,
    code,
    message: String(message || '').slice(0, 240),
    ...meta
  };
  opsMetrics.recentErrors.unshift(entry);
  if (opsMetrics.recentErrors.length > 50) opsMetrics.recentErrors.length = 50;
}
function logJson(level, event, fields = {}) {
  const line = JSON.stringify({ level, event, at: new Date().toISOString(), ...fields });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}
async function recordAudit(action, actorRole, targetType, outcome = 'ok', note = '') {
  try {
    await AuditEvent.create({ action, actorRole: normRole(actorRole), targetType, outcome, note: String(note || '').slice(0, 240) });
  } catch (err) {
    logJson('warn', 'audit-write-failed', { action, error: err.message });
  }
}
async function notifyOrderParticipants(orderId, eventType, statusText) {
  const order = await Order.findById(orderId).populate('buyer', 'phone').populate('farmer', 'phone');
  if (!order) return;
  const message = `FarmPulse order ${String(order._id).slice(-8)} update: ${statusText}.`;
  await Promise.all([order.buyer, order.farmer].filter(Boolean).map(user => dispatchNotification({ owner: user._id, order: order._id, phone: user.phone || '', channels: 'sms, whatsapp, push', eventType, title: 'FarmPulse order update', message }).catch(error => logJson('warn', 'order-notification-failed', { orderId: String(order._id), error: error.message }))));
}

let alertCooldownAt = 0;
async function notifyOperations(event, details) {
  if (!alertWebhook || Date.now() - alertCooldownAt < 5 * 60 * 1000) return;
  if (alertWebhook.protocol !== 'https:' && !(['127.0.0.1', 'localhost', '::1'].includes(alertWebhook.hostname) && process.env.NODE_ENV !== 'production')) return;
  alertCooldownAt = Date.now();
  try {
    await fetch(alertWebhook, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(process.env.ALERT_WEBHOOK_TOKEN ? { Authorization: `Bearer ${process.env.ALERT_WEBHOOK_TOKEN}` } : {}) }, body: JSON.stringify({ service: 'FarmPulse API', event, details, at: new Date().toISOString() }), signal: AbortSignal.timeout(3000) });
  } catch (error) { console.error('Operations webhook delivery failed:', error.message); }
}
const ML_API_URL = process.env.ML_API_URL || 'http://127.0.0.1:8000';
const LOCAL_MONGODB_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/farmpulse';

let dbMode = 'connecting';

const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const defaultOrigins = process.env.NODE_ENV === 'production' ? [] : [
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
app.use((req, res, next) => {
  const reqId = randomUUID().slice(0, 12);
  req.id = reqId;
  res.setHeader('X-Request-Id', reqId);
  const started = Date.now();
  opsMetrics.requestsTotal += 1;
  res.on('finish', () => {
    if (res.statusCode >= 500) {
      opsMetrics.errors5xx += 1;
      recordOpsError('server', res.statusCode, `${req.method} ${req.path}`, { reqId });
    }
    if (req.path !== '/api/health' && (res.statusCode >= 400 || IS_PROD)) {
      logJson(res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info', 'http', {
        reqId, method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - started
      });
    }
  });
  next();
});
app.use((req, res, next) => {
  const forwardedProto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const remote = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  if (FORCE_HTTPS && process.env.NODE_ENV === 'production' && forwardedProto !== 'https' && !['127.0.0.1', '::1'].includes(remote)) {
    return res.status(426).json({ message: 'Use HTTPS to connect to this service.' });
  }
  next();
});
// Keep the provider's exact bytes for HMAC verification. This must precede JSON parsing.
app.post('/api/payments/webhooks/razorpay', express.raw({ type: 'application/json', limit: '1mb' }), asyncHandler(async (req, res) => {
  if (!verifyRazorpayWebhookSignature(req.body, req.get('x-razorpay-signature'))) return res.status(400).json({ message: 'Invalid webhook signature.' });
  const event = JSON.parse(req.body.toString('utf8'));
  const entity = event.payload?.payment?.entity;
  if (entity && ['payment.captured', 'order.paid'].includes(event.event)) {
    const tx = await PaymentTransaction.findOne({ provider: 'razorpay', providerOrderId: entity.order_id });
    if (tx && tx.status !== 'refunded') {
      tx.providerPaymentId = entity.id;
      tx.status = 'escrow_held';
      tx.webhookVerified = true;
      await tx.save();
      await Order.findByIdAndUpdate(tx.order, { paymentStatus: 'escrow_held', paymentProvider: 'razorpay' });
      await notifyOrderParticipants(tx.order, 'payment_held', 'payment confirmed and held pending fulfillment');
    }
  }
  res.json({ received: true });
}));
app.post('/api/payments/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }), asyncHandler(async (req, res) => {
  if (!verifyStripeWebhookSignature(req.body, req.get('stripe-signature'))) return res.status(400).json({ message: 'Invalid webhook signature.' });
  const event = JSON.parse(req.body.toString('utf8'));
  if (event.type === 'checkout.session.completed') {
    const session = event.data?.object;
    const tx = await PaymentTransaction.findOne({ provider: 'stripe', providerOrderId: session?.id });
    if (tx && tx.status !== 'refunded' && session.payment_status === 'paid') {
      tx.providerPaymentId = String(session.payment_intent || '');
      tx.status = 'escrow_held';
      tx.webhookVerified = true;
      await tx.save();
      await Order.findByIdAndUpdate(tx.order, { paymentStatus: 'escrow_held', paymentProvider: 'stripe' });
      await notifyOrderParticipants(tx.order, 'payment_held', 'payment confirmed and held pending fulfillment');
    }
  }
  res.json({ received: true });
}));
app.use(express.json({ limit: '1mb' }));
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=(self)');
  if (IS_PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
app.use('/data', express.static(path.resolve(__dirname, '../data')));

const uploadDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const normRole = r => String(r || 'farmer').trim().toLowerCase();

const sign = u => jwt.sign(
  { id: u._id, role: normRole(u.role), name: u.name, ver: Number(u.tokenVersion || 0) },
  JWT_SECRET,
  { expiresIn: '30m' }
);

const loginAttempts = new Map();
function rateLimitAuth(req, res, next) {
  const now = Date.now();
  const key = `${req.ip || req.socket.remoteAddress || 'unknown'}:${req.path}`;
  const attempts = (loginAttempts.get(key) || []).filter(time => now - time < 15 * 60 * 1000);
  if (attempts.length >= 20) return res.status(429).json({ message: 'Too many sign-in attempts. Wait 15 minutes and try again.' });
  attempts.push(now);
  loginAttempts.set(key, attempts);
  next();
}

const publicReadAttempts = new Map();
function rateLimitPublicRead(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const attempts = (publicReadAttempts.get(key) || []).filter(time => now - time < 60_000);
  if (attempts.length >= 120) return res.status(429).json({ message: 'Too many public information requests. Retry shortly.' });
  attempts.push(now);
  publicReadAttempts.set(key, attempts);
  next();
}

async function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return res.status(401).json({ message: 'Please log in' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const activeUser = await User.findById(decoded.id).select('name role active').select('+tokenVersion');
    if (!activeUser?.active || Number(decoded.ver || 0) !== Number(activeUser.tokenVersion || 0)) return res.status(401).json({ message: 'Session expired or account access changed. Please sign in again.' });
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
  const q = ['admin', 'officer'].includes(req.user.role) ? { filename } : { filename, owner: req.user.id };
  if (!await Upload.exists(q)) return res.sendStatus(404);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.sendFile(path.join(uploadDir, filename), err => { if (err && !res.headersSent) res.sendStatus(404); });
}));

app.get('/api/demo/status', (req, res) => res.json({ demoMode: DEMO_MODE, demoAccounts: DEMO_MODE, warning: 'Demo accounts and records are for evaluation only. Never use demo credentials in production.' }));

app.get('/api/config/public', (req, res) => res.json({
  companyName: COMPANY_NAME,
  supportEmail: SUPPORT_EMAIL,
  supportPhone: SUPPORT_PHONE || null,
  privacyUrl: PRIVACY_POLICY_URL,
  supportUrl: SUPPORT_URL,
  deletionUrl: DELETE_ACCOUNT_URL,
  privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
  dataRetentionDays: DATA_RETENTION_DAYS,
  legalPlaceholdersPresent: HAS_LEGAL_PLACEHOLDERS,
  demoMode: DEMO_MODE,
  paymentsMode: getPaymentsConfig().mode,
  smsMode: getNotificationsConfig().smsLive ? 'configured' : 'unconfigured',
  diseaseAiMode: getDiseaseAiConfig().provider,
  emailRecovery: DEMO_MODE ? 'demo-only' : SMTP_CONFIGURED ? (mailServiceHealthy ? 'configured' : 'unavailable') : 'unconfigured',
  registrationOpen: DEMO_MODE || (!IS_PROD && MAIL_CONFIGURED) || (IS_PROD && MAIL_CONFIGURED && !HAS_LEGAL_PLACEHOLDERS)
}));

app.get('/api/health/ready', async (req, res) => {
  let dbOk = false;
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.admin().ping();
      dbOk = true;
    }
  } catch {}
  res.status(dbOk ? 200 : 503).json({
    ready: dbOk,
    database: dbOk ? 'connected' : 'disconnected',
    dbMode
  });
});

app.post('/api/client-errors', rateLimitPublicRead, (req, res) => {
  const { message = '', source = 'client', component = '' } = req.body || {};
  if (!String(message).trim()) return res.status(400).json({ message: 'Error message required' });
  opsMetrics.clientErrors += 1;
  recordOpsError('client', 'UI', String(message).slice(0, 240), { component: String(component).slice(0, 80), clientSource: String(source).slice(0, 40) });
  logJson('warn', 'client-error', { component: String(component).slice(0, 80), message: String(message).slice(0, 200) });
  res.status(202).json({ logged: true });
});

app.get('/api/metrics/health', auth, roles('officer', 'admin'), async (req, res) => {
  const started = Date.now();
  let database = false;
  let mail = !SMTP_CONFIGURED;
  try {
    await mongoose.connection.db.admin().ping();
    database = true;
  } catch {}
  if (mailer) {
    try { await mailer.verify(); mailServiceHealthy = true; mail = true; }
    catch { mailServiceHealthy = false; mail = false; }
  }
  const ml = await fetch(`${ML_API_URL}/health`, { signal: AbortSignal.timeout(1200) }).then(r => r.ok).catch(() => false);
  const memory = process.memoryUsage();
  const checks = {
    database: { healthy: database, readyState: mongoose.connection.readyState, mode: dbMode, disconnects: opsMetrics.dbDisconnects },
    modelService: { healthy: ml },
    emailRecovery: { configured: SMTP_CONFIGURED, healthy: mail },
    payments: { configured: getPaymentsConfig().razorpayConfigured || getPaymentsConfig().stripeConfigured, status: getPaymentsConfig().mode },
    smsDelivery: { configured: getNotificationsConfig().smsLive, status: getNotificationsConfig().smsLive ? 'configured' : 'unconfigured' },
    diseaseDiagnosis: { configured: getDiseaseAiConfig().configured, status: getDiseaseAiConfig().provider }
  };
  const recentAudit = req.user.role === 'admin'
    ? await AuditEvent.find({}).sort({ createdAt: -1 }).limit(15).lean().catch(() => [])
    : [];
  const overallOk = database && (!SMTP_CONFIGURED || mail);
  res.status(overallOk ? 200 : 503).json({
    status: overallOk ? (ml ? 'healthy' : 'degraded-ml-offline') : 'degraded',
    checkedAt: new Date().toISOString(),
    responseTimeMs: Date.now() - started,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryBytes: { rss: memory.rss, heapUsed: memory.heapUsed },
    checks,
    counters: {
      requestsTotal: opsMetrics.requestsTotal,
      errors5xx: opsMetrics.errors5xx,
      clientErrors: opsMetrics.clientErrors,
      dbDisconnects: opsMetrics.dbDisconnects
    },
    recentErrors: req.user.role === 'admin' ? opsMetrics.recentErrors.slice(0, 20) : [],
    recentAudit,
    errorRate: opsMetrics.requestsTotal > 0
      ? `${((opsMetrics.errors5xx / opsMetrics.requestsTotal) * 100).toFixed(2)}% (process-memory; attach external APM for durable history)`
      : '0.00%'
  });
});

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
    demoMode: DEMO_MODE,
    emailRecovery: DEMO_MODE ? 'demo-only' : SMTP_CONFIGURED ? mailServiceHealthy ? 'configured' : 'unavailable' : 'unconfigured',
    productionReadiness: DEMO_MODE ? 'isolated-review-only' : productionConfigured ? 'configuration-present-independent-review-required' : 'blocked-company-domain-https-and-smtp-required',
    paymentIntegration: getPaymentsConfig().mode,
    smsDelivery: getNotificationsConfig().smsLive ? 'configured' : 'unconfigured',
    diseaseDiagnosis: getDiseaseAiConfig().provider
  });
});

// Auth routes
app.post('/api/auth/register', rateLimitAuth, asyncHandler(async (req, res) => {
  if (!MAIL_CONFIGURED && process.env.NODE_ENV === 'production' && !DEMO_MODE) return res.status(503).json({ message: 'Account registration is not available until production email support is configured.' });
  const { name, email, phone, password, role = 'farmer', district = 'Hyderabad', privacyConsent } = req.body || {};
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ message: 'Enter a name, email, and password of at least 10 characters.' });
  const cleanEmail = String(email || '').trim().toLowerCase();
  const allowedRoles = ['farmer', 'buyer'];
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
    tokenVersion: 0,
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
  const u = await User.findOne({ email: cleanEmail }).select('+tokenVersion');
  if (!DEMO_MODE && cleanEmail.endsWith('@farmpulse.in')) return res.status(401).json({ message: 'Shared review accounts are disabled outside isolated demo mode.' });
  if (!u || !u.active || !(await bcrypt.compare(String(req.body?.password || ''), u.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password, or account disabled' });
  }
  res.json({ token: sign(u), user: { id: u._id, name: u.name, email: u.email, role: normRole(u.role), district: u.district } });
}));

app.post('/api/auth/forgot-password', rateLimitAuth, asyncHandler(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const genericMessage = 'If the address belongs to an active account, password recovery instructions will be sent.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(202).json({ message: genericMessage });
  const user = await User.findOne({ email, active: true }).select('+tokenVersion');
  if (!user || user.email.endsWith('@farmpulse.in')) return res.status(202).json({ message: genericMessage });
  if (!DEMO_MODE && (!mailer || !resetUrlBase || !MAIL_CONFIGURED)) return res.status(503).json({ message: 'Password recovery is unavailable; contact the service support team.' });
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  try {
    const preview = await sendPasswordReset({ email: user.email, token });
    res.status(202).json({ message: genericMessage, ...preview });
  } catch (err) {
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    mailServiceHealthy = false;
    console.error('Password recovery mail failed:', err.message);
    res.status(503).json({ message: 'Password recovery is temporarily unavailable; contact the service support team.' });
  }
}));

app.post('/api/auth/reset-password', rateLimitAuth, asyncHandler(async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const password = req.body?.password;
  if (token.length < 32 || typeof password !== 'string' || password.length < 12) return res.status(400).json({ message: 'Provide a valid reset link and a new password of at least 12 characters.' });
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({ passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() }, active: true }).select('+passwordResetTokenHash +passwordResetExpiresAt +tokenVersion');
  if (!user) return res.status(400).json({ message: 'This reset link is invalid or expired. Request a new link.' });
  user.passwordHash = await bcrypt.hash(password, 12);
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  res.json({ reset: true, message: 'Password updated. Sign in using your new password.' });
}));

app.post('/api/demo/login', rateLimitAuth, asyncHandler(async (req, res) => {
  if (!DEMO_MODE) return res.status(404).json({ message: 'Demo sign-in is disabled.' });
  const demoUsers = { farmer: 'farmer@farmpulse.in', buyer: 'buyer@farmpulse.in', middleman: 'middleman@farmpulse.in', cold_storage: 'cold@farmpulse.in', officer: 'officer@farmpulse.in', admin: 'admin@farmpulse.in' };
  const email = demoUsers[String(req.body?.role || '').toLowerCase()];
  if (!email) return res.status(400).json({ message: 'Select a valid demo review role.' });
  const user = await User.findOne({ email, active: true }).select('+tokenVersion');
  if (!user) return res.status(503).json({ message: 'Demo account is unavailable. Seed only an isolated review database.' });
  res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: normRole(user.role), district: user.district }, demoMode: true, warning: 'Isolated company-review account only. Do not use with real personal or farm data.' });
}));

app.get('/api/auth/me', auth, asyncHandler(async (req, res) => {
  const u = await User.findById(req.user.id).select('-passwordHash -passwordResetTokenHash -passwordResetExpiresAt -tokenVersion');
  if (!u) return res.status(404).json({ message: 'User not found' });
  res.json({ ...u.toObject(), id: String(u._id), role: normRole(u.role) });
}));
app.patch('/api/auth/profile', auth, asyncHandler(async (req, res) => {
  const { phone, gstin, kycDocType, kycDocRef } = req.body || {};
  const update = {};
  if (phone !== undefined) update.phone = String(phone).trim().slice(0, 30);
  if (gstin !== undefined) update.gstin = String(gstin).trim().toUpperCase().slice(0, 20);
  if (kycDocType !== undefined) update.kycDocType = String(kycDocType).trim().slice(0, 60);
  if (kycDocRef !== undefined) update.kycDocRef = String(kycDocRef).trim().slice(0, 100);
  if (update.kycDocType || update.kycDocRef || update.gstin) update.kycStatus = 'pending';
  const user = await User.findByIdAndUpdate(req.user.id, { $set: update }, { new: true, runValidators: true }).select('-passwordHash -passwordResetTokenHash -phoneOtpHash -phoneOtpExpiresAt -tokenVersion');
  res.json(user);
}));
app.post('/api/auth/phone/send-otp', auth, asyncHandler(async (req, res) => {
  const phone = String(req.body?.phone || '').trim();
  if (!/^\+?[1-9]\d{7,14}$/.test(phone.replace(/[\s()-]/g, ''))) return res.status(400).json({ message: 'Enter a valid phone number in international format.' });
  const normalized = phone.replace(/[\s()-]/g, '');
  const code = String(randomInt(100000, 1000000));
  await OtpChallenge.deleteMany({ owner: req.user.id, consumedAt: { $exists: false } });
  const challenge = await OtpChallenge.create({ owner: req.user.id, phone: normalized, codeHash: createHash('sha256').update(`${req.user.id}:${code}:${JWT_SECRET}`).digest('hex'), expiresAt: new Date(Date.now() + 5 * 60_000) });
  const sent = await dispatchNotification({ owner: req.user.id, phone: normalized, channels: 'sms', eventType: 'phone_verification', message: `Your FarmPulse verification code is ${code}. It expires in 5 minutes.` });
  if (sent.alert.status !== 'sent') { await OtpChallenge.deleteOne({ _id: challenge._id }); return res.status(503).json({ message: 'Phone verification SMS provider is not available.', providerNote: sent.note }); }
  res.json({ sent: true, expiresInSeconds: 300 });
}));
app.post('/api/auth/phone/verify-otp', auth, asyncHandler(async (req, res) => {
  const code = String(req.body?.code || '').trim();
  const challenge = await OtpChallenge.findOne({ owner: req.user.id, consumedAt: { $exists: false }, expiresAt: { $gt: new Date() } }).select('+codeHash');
  if (!challenge || challenge.attempts >= 5) return res.status(400).json({ message: 'Verification code expired or unavailable.' });
  const expected = createHash('sha256').update(`${req.user.id}:${code}:${JWT_SECRET}`).digest('hex');
  challenge.attempts += 1;
  if (expected !== challenge.codeHash) { await challenge.save(); return res.status(400).json({ message: 'Incorrect verification code.' }); }
  challenge.consumedAt = new Date(); await challenge.save();
  const user = await User.findByIdAndUpdate(req.user.id, { phone: challenge.phone, phoneVerified: true }, { new: true }).select('-passwordHash -passwordResetTokenHash -phoneOtpHash -phoneOtpExpiresAt -tokenVersion');
  res.json({ verified: true, user });
}));
app.patch('/api/admin/users/:id/kyc', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body || {};
  if (!['verified', 'rejected', 'pending'].includes(status)) return res.status(400).json({ message: 'Invalid KYC status.' });
  const target = await User.findById(req.params.id).select('phoneVerified kycDocRef gstin');
  if (status === 'verified' && (!target?.phoneVerified || !(target?.kycDocRef || target?.gstin))) return res.status(409).json({ message: 'Phone OTP verification and a submitted document reference or GSTIN are required before approval.' });
  const user = await User.findByIdAndUpdate(req.params.id, { kycStatus: status, verifiedBadge: status === 'verified', kycNote: String(note).slice(0, 500), kycReviewedAt: new Date(), kycReviewedBy: req.user.id }, { new: true }).select('-passwordHash -passwordResetTokenHash -phoneOtpHash -phoneOtpExpiresAt -tokenVersion');
  user ? res.json(user) : res.status(404).json({ message: 'User not found.' });
}));

app.post('/api/auth/change-password', auth, rateLimitAuth, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 10) {
    return res.status(400).json({ message: 'Provide your current password and a new password of at least 10 characters.' });
  }
  const user = await User.findById(req.user.id).select('+tokenVersion');
  if (!user || !user.active || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(401).json({ message: 'Current password is incorrect.' });
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await recordAudit('password-changed', user.role, 'user', 'ok');
  res.json({ token: sign(user), message: 'Password updated. All previous sessions were revoked.' });
}));

app.get('/api/auth/me/export', auth, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const [profile, farms, soils, crops, expenses, sales, listings, orders, uploads, lifecycle, coldStorage, shipments, alerts, messages] = await Promise.all([
    User.findById(userId).select('-passwordHash -passwordResetTokenHash -passwordResetExpiresAt -tokenVersion').lean(),
    Farm.find({ owner: userId }).lean(),
    Soil.find({ owner: userId }).lean(),
    Crop.find({ owner: userId }).lean(),
    Expense.find({ owner: userId }).lean(),
    Sale.find({ owner: userId }).lean(),
    Listing.find({ owner: userId }).lean(),
    Order.find({ $or: [{ farmer: userId }, { buyer: userId }] }).lean(),
    Upload.find({ owner: userId }).select('-filename').lean(),
    LifecycleRecord.find({ owner: userId }).lean(),
    ColdStorageBatch.find({ owner: userId }).lean(),
    Shipment.find({ owner: userId }).lean(),
    SmsAlert.find({ owner: userId }).lean(),
    ChatMessage.find({ owner: userId }).lean()
  ]);
  res.setHeader('Content-Disposition', 'attachment; filename="farmpulse-my-data-export.json"');
  res.json({
    exportedAt: new Date().toISOString(),
    dataRetentionDays: DATA_RETENTION_DAYS,
    profile, farms, soils, crops, expenses, sales, listings, orders,
    uploads, lifecycle, coldStorage, shipments, alerts, messages
  });
}));

app.delete('/api/auth/delete-account', auth, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const suppliedPassword = req.body?.password;
  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ message: 'Account not found.' });
  if (IS_PROD && !DEMO_MODE && (typeof suppliedPassword !== 'string' || suppliedPassword.length === 0)) {
    return res.status(400).json({ message: 'Confirm your password to permanently delete your account.' });
  }
  if (typeof suppliedPassword === 'string' && suppliedPassword.length > 0 && !(await bcrypt.compare(suppliedPassword, user.passwordHash))) {
    return res.status(401).json({ message: 'Password confirmation did not match.' });
  }
  const actorRole = user.role;
  const uploads = await Upload.find({ owner: userId }).select('filename');
  await Promise.all([
    Farm.deleteMany({ owner: userId }), Soil.deleteMany({ owner: userId }), Crop.deleteMany({ owner: userId }),
    Expense.deleteMany({ owner: userId }), Sale.deleteMany({ owner: userId }), Listing.deleteMany({ owner: userId }),
    Order.deleteMany({ $or: [{ farmer: userId }, { buyer: userId }] }), Advisory.deleteMany({ author: userId }),
    Upload.deleteMany({ owner: userId }), LifecycleRecord.deleteMany({ owner: userId }), ColdStorageBatch.deleteMany({ owner: userId }),
    Shipment.deleteMany({ owner: userId }), SmsAlert.deleteMany({ owner: userId }), ChatMessage.deleteMany({ owner: userId })
  ]);
  for (const item of uploads) await fs.promises.unlink(path.join(uploadDir, path.basename(item.filename))).catch(() => {});
  await User.deleteOne({ _id: userId });
  await recordAudit('account-deleted', actorRole, 'user', 'ok', `removed_uploads=${uploads.length}`);
  res.setHeader('Clear-Site-Data', '"cache", "cookies", "storage"');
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
app.get('/api/weather', rateLimitPublicRead, asyncHandler(async (req, res) => {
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
app.get('/api/market/prices', rateLimitPublicRead, asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.district && req.query.district !== 'All') q.district = String(req.query.district).slice(0, 100);
  if (req.query.crop && req.query.crop !== 'All') q.crop = String(req.query.crop).slice(0, 100);
  res.json(await MarketPrice.find(q).sort({ date: 1 }).limit(1000));
}));

// Listings & Orders
app.get('/api/listings', rateLimitPublicRead, asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  res.json(await Listing.find({ status: 'Open' }).populate('owner', 'name district verifiedBadge ratingAvg ratingCount').sort({ createdAt: -1 }).limit(500));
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
    unitPrice: Number(listing.pricePerKg || 0),
    totalAmount: Math.round(Number(listing.pricePerKg || 0) * qty * 100) / 100,
    message: String(req.body.message || 'Order from FarmPulse').slice(0, 1000)
  });
  res.status(201).json(order);
}));

app.get('/api/orders/:id/invoice.pdf', auth, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('listing').populate('buyer', 'name district gstin').populate('farmer', 'name district gstin');
  if (!order || !['admin'].includes(req.user.role) && String(order.buyer?._id || order.buyer) !== req.user.id && String(order.farmer?._id || order.farmer) !== req.user.id) return res.sendStatus(404);
  if (order.status !== 'Completed') return res.status(409).json({ message: 'Invoice is available after order completion.' });
  let invoice = await Invoice.findOne({ order: order._id });
  if (!invoice) {
    const taxableValue = Number(order.totalAmount || order.quantityKg * order.unitPrice || 0);
    const rate = Number(order.listing?.gstRatePct || 0);
    const interstate = order.buyer?.district && order.farmer?.district && order.buyer.district !== order.farmer.district;
    invoice = await Invoice.create({ invoiceNumber: `FP-${new Date().getFullYear()}-${String(randomInt(100000, 1000000))}`, order: order._id, seller: order.farmer._id, buyer: order.buyer._id, cropName: order.listing?.cropName || 'Produce', quantityKg: order.quantityKg, unitPrice: order.unitPrice, taxableValue, gstRatePct: rate, cgst: interstate ? 0 : taxableValue * rate / 200, sgst: interstate ? 0 : taxableValue * rate / 200, igst: interstate ? taxableValue * rate / 100 : 0, grandTotal: taxableValue * (1 + rate / 100), hsnCode: order.listing?.hsnCode || '0709', sellerGstin: order.farmer?.gstin || '', buyerGstin: order.buyer?.gstin || '' });
  }
  return streamGstInvoicePdf(res, { invoice, seller: order.farmer, buyer: order.buyer, companyName: COMPANY_NAME });
}));

app.get('/api/payments/config', auth, (req, res) => res.json(getPaymentsConfig()));
app.post('/api/orders/:id/payments', auth, roles('buyer', 'middleman'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid order ID.' });
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user.id }).populate('listing', 'cropName');
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.paymentStatus !== 'unpaid' || !(order.totalAmount > 0)) return res.status(409).json({ message: 'Order is not payable.' });
  const provider = req.body?.provider;
  if (!['razorpay', 'stripe'].includes(provider)) return res.status(400).json({ message: 'Choose razorpay or stripe.' });
  const cfg = getPaymentsConfig();
  if (provider === 'razorpay' && !cfg.razorpayConfigured) return res.status(503).json({ message: 'Razorpay is not configured.' });
  if (provider === 'stripe' && !cfg.stripeConfigured) return res.status(503).json({ message: 'Stripe is not configured.' });
  if (provider === 'razorpay' && !cfg.razorpayWebhookConfigured) return res.status(503).json({ message: 'Razorpay webhook secret is required before accepting checkout.' });
  if (provider === 'stripe' && !cfg.stripeWebhookConfigured) return res.status(503).json({ message: 'Stripe webhook secret is required before accepting checkout.' });
  const split = computeSplit(order.totalAmount);
  const tx = await PaymentTransaction.create({ order: order._id, buyer: order.buyer, farmer: order.farmer, provider, amountInr: split.amountInr, platformFeeInr: split.platformFeeInr, farmerPayoutInr: split.farmerPayoutInr });
  try {
    const result = provider === 'razorpay'
      ? await createRazorpayOrder({ amountInr: split.amountInr, receipt: String(order._id), notes: { orderId: String(order._id) } })
      : await createStripeCheckoutSession({ amountInr: split.amountInr, orderId: order._id, cropName: order.listing?.cropName || 'Produce', successUrl: `${publicFrontendUrl}/cart?payment=success&session_id={CHECKOUT_SESSION_ID}`, cancelUrl: `${publicFrontendUrl}/cart?payment=cancelled` });
    tx.providerOrderId = result.providerOrderId;
    await tx.save();
    res.status(201).json({ transactionId: tx._id, provider, amountInr: split.amountInr, platformFeeInr: split.platformFeeInr, farmerPayoutInr: split.farmerPayoutInr, ...(provider === 'razorpay' ? { keyId: cfg.razorpayKeyId } : {}), ...result });
  } catch (error) {
    tx.status = 'failed'; await tx.save();
    throw error;
  }
}));
app.post('/api/payments/razorpay/verify', auth, roles('buyer', 'middleman'), asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature } = req.body || {};
  const tx = await PaymentTransaction.findOne({ _id: req.body?.transactionId, buyer: req.user.id, provider: 'razorpay' });
  if (!tx || tx.providerOrderId !== orderId || !verifyRazorpayPaymentSignature({ orderId, paymentId, signature })) return res.status(400).json({ message: 'Payment signature verification failed.' });
  tx.providerPaymentId = paymentId; tx.status = 'escrow_held'; tx.webhookVerified = true; await tx.save();
  await Order.findByIdAndUpdate(tx.order, { paymentStatus: 'escrow_held', paymentProvider: 'razorpay' });
  await notifyOrderParticipants(tx.order, 'payment_held', 'payment confirmed and held pending fulfillment');
  res.json({ verified: true, paymentStatus: 'escrow_held', transactionId: tx._id });
}));
app.get('/api/payments/transactions', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? {} : { $or: [{ buyer: req.user.id }, { farmer: req.user.id }] };
  res.json(await PaymentTransaction.find(q).populate('order', 'status totalAmount').sort({ createdAt: -1 }).limit(200));
}));
app.post('/api/payments/:id/refund', auth, roles('admin'), asyncHandler(async (req, res) => {
  const tx = await PaymentTransaction.findById(req.params.id);
  if (!tx || !tx.webhookVerified || tx.status !== 'escrow_held' || tx.payoutStatus === 'paid') return res.status(409).json({ message: 'Only verified payments not yet released to payout can be refunded automatically.' });
  const result = tx.provider === 'razorpay'
    ? await refundRazorpayPayment({ paymentId: tx.providerPaymentId, amountInr: tx.amountInr, reason: req.body?.reason })
    : await refundStripePayment({ paymentIntentId: tx.providerPaymentId, amountInr: tx.amountInr });
  tx.refundId = result.refundId; tx.refundReason = String(req.body?.reason || '').slice(0, 120); tx.status = 'refunded'; tx.refundedAt = new Date(); await tx.save();
  await Order.findByIdAndUpdate(tx.order, { paymentStatus: 'refunded' });
  await recordAudit('payment-refunded', req.user.role, 'payment', 'ok', tx._id);
  res.json({ refunded: true, refundId: result.refundId });
}));
app.patch('/api/payments/:id/payout', auth, roles('admin'), asyncHandler(async (req, res) => {
  const { status, payoutRef = '' } = req.body || {};
  if (!['processing', 'paid', 'failed'].includes(status)) return res.status(400).json({ message: 'Invalid payout status.' });
  const tx = await PaymentTransaction.findById(req.params.id);
  if (!tx || !tx.webhookVerified || tx.status !== 'escrow_held') return res.status(409).json({ message: 'Payout requires a verified held payment.' });
  tx.payoutStatus = status; tx.payoutRef = String(payoutRef).slice(0, 120);
  if (status === 'paid') { tx.status = 'released'; tx.releasedAt = new Date(); await Order.findByIdAndUpdate(tx.order, { paymentStatus: 'released' }); }
  await tx.save();
  res.json(tx);
}));

app.get('/api/orders', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? {} : { $or: [{ farmer: req.user.id }, { buyer: req.user.id }] };
  res.json(await Order.find(q).populate('listing').populate('buyer', 'name').populate('farmer', 'name').sort({ createdAt: -1 }).limit(500));
}));
app.post('/api/orders/:id/reviews', auth, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || order.status !== 'Completed' || ![String(order.buyer), String(order.farmer)].includes(req.user.id)) return res.status(409).json({ message: 'Only participants can review a completed order.' });
  const reviewee = String(order.buyer) === req.user.id ? order.farmer : order.buyer;
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be 1 to 5.' });
  const review = await Review.findOneAndUpdate({ order: order._id, reviewer: req.user.id }, { $set: { listing: order.listing, reviewee, rating, comment: String(req.body?.comment || '').slice(0, 1000) } }, { upsert: true, new: true, runValidators: true });
  const aggregate = await Review.aggregate([{ $match: { reviewee: new mongoose.Types.ObjectId(reviewee) } }, { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  await User.findByIdAndUpdate(reviewee, { ratingAvg: aggregate[0]?.avg || 0, ratingCount: aggregate[0]?.count || 0 });
  res.status(201).json(review);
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
  if (prevStatus !== order.status) await notifyOrderParticipants(order._id, 'order_status', `status changed to ${order.status}`);
  res.json(order);
}));

app.post('/api/offers', auth, roles('buyer', 'middleman', 'farmer'), asyncHandler(async (req, res) => {
  const { listing: listingId, quantityKg, pricePerKg, note = '' } = req.body || {};
  const listing = await Listing.findById(listingId);
  const quantity = Number(quantityKg), price = Number(pricePerKg);
  if (!listing || listing.status !== 'Open' || quantity <= 0 || quantity > listing.quantityKg || price <= 0 || !Number.isFinite(price)) return res.status(400).json({ message: 'Offer needs an open listing, valid quantity, and positive price.' });
  const isFarmer = String(listing.owner) === req.user.id;
  if (isFarmer || !['buyer', 'middleman'].includes(req.user.role)) return res.status(403).json({ message: 'Only a buyer can start an offer; farmers counter through an open offer.' });
  const buyer = req.user.id;
  const offer = await Offer.create({ listing: listing._id, room: String(listing._id), buyer, farmer: listing.owner, quantityKg: quantity, pricePerKg: price, proposedBy: req.user.id, note: String(note).slice(0, 500) });
  res.status(201).json(offer);
}));
app.get('/api/offers', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? {} : { $or: [{ buyer: req.user.id }, { farmer: req.user.id }] };
  res.json(await Offer.find(q).populate('listing', 'cropName district').populate('buyer', 'name').populate('farmer', 'name').sort({ createdAt: -1 }).limit(200));
}));
app.post('/api/offers/:id/respond', auth, asyncHandler(async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer || ![String(offer.buyer), String(offer.farmer)].includes(req.user.id)) return res.status(404).json({ message: 'Offer not found.' });
  if (!['pending', 'countered'].includes(offer.status)) return res.status(409).json({ message: 'Offer is no longer open.' });
  if (String(offer.proposedBy) === req.user.id) return res.status(409).json({ message: 'The other party must respond to your offer.' });
  const action = req.body?.action;
  if (action === 'reject') { offer.status = 'rejected'; await offer.save(); return res.json(offer); }
  if (action === 'counter') {
    const quantity = Number(req.body.quantityKg), price = Number(req.body.pricePerKg);
    if (quantity <= 0 || quantity > (await Listing.findById(offer.listing))?.quantityKg || price <= 0) return res.status(400).json({ message: 'Invalid counter-offer.' });
    offer.quantityKg = quantity; offer.pricePerKg = price; offer.proposedBy = req.user.id; offer.note = String(req.body.note || '').slice(0, 500); offer.status = 'countered'; await offer.save(); return res.json(offer);
  }
  if (action !== 'accept') return res.status(400).json({ message: 'Choose accept, counter, or reject.' });
  const listing = await Listing.findById(offer.listing);
  if (!listing || listing.status !== 'Open' || offer.quantityKg > listing.quantityKg) return res.status(409).json({ message: 'Listing is no longer available at this quantity.' });
  const order = await Order.create({ listing: listing._id, buyer: offer.buyer, farmer: offer.farmer, quantityKg: offer.quantityKg, unitPrice: offer.pricePerKg, totalAmount: Math.round(offer.quantityKg * offer.pricePerKg * 100) / 100, message: `Accepted offer ${offer._id}` });
  offer.status = 'ordered'; offer.order = order._id; await offer.save();
  res.status(201).json({ offer, order });
}));

// Advisories
app.get('/api/advisories', rateLimitPublicRead, asyncHandler(async (req, res) => {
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
  const u = await User.findByIdAndUpdate(req.params.id, { active: !!req.body.active, $inc: { tokenVersion: 1 } }, { new: true }).select('-passwordHash -passwordResetTokenHash -passwordResetExpiresAt -tokenVersion');
  u ? res.json(u) : res.status(404).json({ message: 'User not found' });
}));

app.get('/api/admin/stats', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  res.json({
    farmers: await User.countDocuments({ role: 'farmer' }),
    buyers: await User.countDocuments({ role: 'buyer' }),
    farms: await Farm.countDocuments({}),
    advisories: await Advisory.countDocuments(isAdmin ? {} : { author: req.user.id }),
    orders: await Order.countDocuments({}),
    pendingUploads: await Upload.countDocuments({ reviewStatus: { $in: ['pending-review', null] } }),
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
    const extensionAllowed = /\.(jpg|jpeg|png|webp)$/i.test(file.originalname || '');
    const mimeAllowed = /^image\/(jpeg|png|webp)$/.test(file.mimetype || '');
    cb(extensionAllowed && mimeAllowed ? null : new Error('Only JPG, PNG or WEBP image files are allowed'), extensionAllowed && mimeAllowed);
  }
});

app.get('/api/disease/scans', auth, asyncHandler(async (req, res) => {
  const q = ['admin', 'officer'].includes(req.user.role) ? {} : { owner: req.user.id };
  const docs = await Upload.find(q).populate('owner', 'name role district').sort({ createdAt: -1 }).limit(50);
  res.json(docs.map(d => ({ ...d.toObject(), imageUrl: '/uploads/' + d.filename })));
}));

app.patch('/api/disease/scans/:id/review', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid upload ID' });
  const { reviewStatus, reviewNote = '' } = req.body || {};
  if (!['pending-review', 'approved', 'flagged', 'rejected'].includes(reviewStatus)) {
    return res.status(400).json({ message: 'Invalid review status.' });
  }
  const updated = await Upload.findByIdAndUpdate(
    req.params.id,
    { reviewStatus, reviewNote: String(reviewNote).slice(0, 500), reviewedBy: req.user.id, reviewedAt: new Date() },
    { new: true }
  );
  if (!updated) return res.status(404).json({ message: 'Upload not found' });
  await recordAudit('upload-reviewed', req.user.role, 'upload', reviewStatus);
  res.json({ ...updated.toObject(), imageUrl: '/uploads/' + updated.filename });
}));

app.delete('/api/disease/scans/:id', auth, asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid upload ID' });
  const q = ['admin', 'officer'].includes(req.user.role) ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const doc = await Upload.findOneAndDelete(q);
  if (!doc) return res.status(404).json({ message: 'Upload not found' });
  await fs.promises.unlink(path.join(uploadDir, path.basename(doc.filename))).catch(() => {});
  await recordAudit('upload-deleted', req.user.role, 'upload', 'ok');
  res.json({ ok: true });
}));

app.post('/api/disease/scan', auth, roles('farmer', 'officer', 'admin'), uploader.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Upload a JPG, PNG or WEBP image under 8 MB' });
  if (IS_PROD && !isMalwareScanConfigured()) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(503).json({ message: 'Secure upload scanning is not configured on this server.' });
  }
  let detectedFileType = null;
  try { detectedFileType = await fileTypeFromFile(req.file.path); }
  catch { await fs.promises.unlink(req.file.path).catch(() => {}); return res.status(400).json({ message: 'The uploaded file could not be safely identified as an image.' }); }
  const expectedMime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[path.extname(req.file.originalname).slice(1).toLowerCase()];
  if (!detectedFileType || detectedFileType.mime !== expectedMime) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ message: 'Image content does not match the allowed JPG, PNG, or WEBP file type.' });
  }
  let malware;
  try { malware = await scanFileForMalware(req.file.path); }
  catch (error) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(503).json({ message: `Upload scanning is unavailable; image rejected (${error.message}).` });
  }
  if (!malware.clean) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(422).json({ message: 'Upload rejected by malware scanner.' });
  }
  const diagnosis = await analyzePlantImage(req.file.path, req.file.mimetype);
  const note = diagnosis.note;
  const record = await Upload.create({
    owner: req.user.id,
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    analysisStatus: diagnosis.configured ? diagnosis.escalatedToOfficer ? 'escalated' : 'preliminary-result' : 'pending-officer',
    analysisNote: note,
    malwareScanStatus: malware.status,
    aiProvider: diagnosis.aiProvider,
    topLabel: diagnosis.topLabel,
    topConfidence: diagnosis.topConfidence,
    predictions: diagnosis.predictions,
    escalatedToOfficer: diagnosis.escalatedToOfficer,
    escalationReason: diagnosis.escalationReason
  });
  res.status(diagnosis.configured && !diagnosis.escalatedToOfficer ? 200 : 202).json({
    id: record._id,
    imageUrl: '/uploads/' + req.file.filename,
    status: diagnosis.configured ? diagnosis.escalatedToOfficer ? 'escalated-to-officer' : 'preliminary-ai-result' : 'model-not-configured',
    diagnosis,
    message: note,
    nextSteps: [
      'Photograph one leaf in natural light, including both healthy and affected areas.',
      'Record crop name, growth stage and visible symptoms.',
      'Consult a local agricultural extension officer before applying pesticides.'
    ]
  });
}));

// Catalogs & Districts
app.get('/api/catalog/:category', rateLimitPublicRead, (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
  const allowed = ['vegetables', 'fruits', 'soils', 'seeds', 'fertilizers'];
  if (!allowed.includes(req.params.category)) return res.status(404).json({ message: 'Unknown catalog' });
  res.sendFile(path.resolve(__dirname, '../data/' + req.params.category + '.json'));
});

app.get('/api/districts', rateLimitPublicRead, (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=300');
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
app.get('/api/cold-storage/:id/readings', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  if (!await ColdStorageBatch.exists(q)) return res.sendStatus(404);
  res.json(await SensorReading.find({ batch: req.params.id }).sort({ recordedAt: -1 }).limit(500));
}));
app.post('/api/iot/readings', asyncHandler(async (req, res) => {
  const expected = process.env.IOT_INGEST_TOKEN;
  if (!expected || req.get('authorization') !== `Bearer ${expected}`) return res.sendStatus(401);
  const { batchId, temperature, humidity, source = 'iot' } = req.body || {};
  if (!isValidId(batchId) || !Number.isFinite(Number(temperature)) || !Number.isFinite(Number(humidity))) return res.status(400).json({ message: 'Valid batch, temperature and humidity are required.' });
  const batch = await ColdStorageBatch.findById(batchId);
  if (!batch) return res.sendStatus(404);
  const breached = Number(temperature) < Number(batch.minTemp ?? 1) || Number(temperature) > Number(batch.maxTemp ?? 8);
  const reading = await SensorReading.create({ batch: batch._id, batchCode: batch.batch, chamber: batch.chamber, temperature: Number(temperature), humidity: Number(humidity), breached, source: String(source).slice(0, 40) });
  batch.temperature = reading.temperature; batch.lastHumidity = reading.humidity; batch.lastReadingAt = reading.recordedAt; batch.breachActive = breached; await batch.save();
  if (breached) {
    const owner = await User.findById(batch.owner).select('phone');
    await dispatchNotification({ owner: batch.owner, phone: owner?.phone || '', channels: 'sms, whatsapp, push', eventType: 'cold_storage_breach', title: 'Cold storage temperature breach', message: `${batch.produce} batch ${batch.batch} is at ${reading.temperature}°C; allowed range is ${batch.minTemp}–${batch.maxTemp}°C.` });
  }
  res.status(201).json({ reading, breached });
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
app.post('/api/transportation/:id/gps', auth, roles('farmer', 'middleman', 'cold_storage', 'admin'), asyncHandler(async (req, res) => {
  const lat = Number(req.body?.lat), lng = Number(req.body?.lng), speedKmh = Number(req.body?.speedKmh || 0);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) return res.status(400).json({ message: 'Valid GPS coordinates required.' });
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const shipment = await Shipment.findOne(q);
  if (!shipment) return res.sendStatus(404);
  shipment.currentLat = lat; shipment.currentLng = lng; shipment.lastGpsAt = new Date();
  shipment.gpsHistory.push({ lat, lng, speedKmh: Math.max(0, Math.min(speedKmh, 300)), at: shipment.lastGpsAt });
  shipment.gpsHistory = shipment.gpsHistory.slice(-200); await shipment.save(); res.json(shipment);
}));
app.get('/api/transportation/:id/waybill.pdf', auth, asyncHandler(async (req, res) => {
  const q = req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, owner: req.user.id };
  const shipment = await Shipment.findOne(q);
  if (!shipment) return res.sendStatus(404);
  return streamWaybillPdf(res, { shipment, companyName: COMPANY_NAME });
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
  const { order = '', phone = '', channels = 'sms', message = '', eventType = 'manual', title = 'FarmPulse Alert' } = req.body || {};
  if (!String(message).trim()) return res.status(400).json({ message: 'Notification message is required.' });
  const result = await dispatchNotification({ owner: req.user.id, order, phone, channels, message: String(message).slice(0, 1000), eventType, title });
  res.status(result.alert.status === 'failed' ? 502 : 201).json(result);
}));
app.post('/api/notifications/devices', auth, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '').trim(), platform = req.body?.platform === 'android' ? 'android' : 'web';
  if (token.length < 100 || token.length > 4096) return res.status(400).json({ message: 'Invalid push token.' });
  const device = await DeviceToken.findOneAndUpdate({ token }, { owner: req.user.id, token, platform, active: true }, { upsert: true, new: true, runValidators: true });
  res.status(201).json({ registered: true, id: device._id });
}));
app.delete('/api/notifications/devices', auth, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '').trim();
  await DeviceToken.deleteOne({ owner: req.user.id, token });
  res.json({ removed: true });
}));

// Live Mandi Price API with fallback
app.get('/api/market/live-prices', rateLimitPublicRead, asyncHandler(async (req, res) => {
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
app.post('/api/market/sync', auth, roles('officer', 'admin'), asyncHandler(async (req, res) => res.json(await syncAgmarknetPrices())));
app.get('/api/market/comparison', rateLimitPublicRead, asyncHandler(async (req, res) => {
  const crop = String(req.query.crop || '').trim().slice(0, 100), district = String(req.query.district || '').trim().slice(0, 100);
  if (!crop || !district) return res.status(400).json({ message: 'Crop and district are required.' });
  const rows = await MarketPrice.find({ crop: new RegExp(`^${crop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), district: new RegExp(`^${district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), date: { $gte: new Date(Date.now() - 30 * 86400_000) } }).sort({ date: -1 }).limit(100).lean();
  const latest = rows[0];
  const prior = rows.filter(row => latest && new Date(row.date) < new Date(latest.date) && new Date(row.date) >= new Date(latest.date).getTime() - 7 * 86400_000);
  const baseline = prior.length ? prior.reduce((sum, row) => sum + Number(row.pricePerQuintal || 0), 0) / prior.length : null;
  res.json({ crop, district, latest: latest || null, sevenDayAverage: baseline, changePct: baseline ? Math.round(((latest.pricePerQuintal - baseline) / baseline) * 1000) / 10 : null, history: rows });
}));
app.get('/api/price-alerts', auth, asyncHandler(async (req, res) => res.json(await PriceAlert.find(req.user.role === 'admin' ? {} : { owner: req.user.id }).sort({ createdAt: -1 }).limit(200))));
app.post('/api/price-alerts', auth, asyncHandler(async (req, res) => {
  const { crop, district, direction, targetPrice, phone = '' } = req.body || {};
  if (!String(crop || '').trim() || !String(district || '').trim() || !['above', 'below'].includes(direction) || !(Number(targetPrice) > 0)) return res.status(400).json({ message: 'Crop, district, direction, and positive target price required.' });
  res.status(201).json(await PriceAlert.create({ owner: req.user.id, crop: String(crop).trim().slice(0, 100), district: String(district).trim().slice(0, 100), direction, targetPrice: Number(targetPrice), phone: String(phone || '').slice(0, 30) }));
}));

// Multi-role Chat
app.get('/api/chat', auth, asyncHandler(async (req, res) => {
  const roomName = String(req.query.room || '').slice(0, 140);
  if (roomName.startsWith('deal:')) {
    const room = await DealRoom.findOne({ room: roomName });
    if (!room || ![String(room.buyer), String(room.farmer)].includes(req.user.id)) return res.sendStatus(403);
  }
  const q = roomName.startsWith('deal:') ? { room: roomName } : { ...(roomName ? { room: roomName } : {}), ...(req.user.role === 'admin' ? {} : { owner: req.user.id }) };
  res.json(await ChatMessage.find(q).sort({ createdAt: 1 }).limit(100));
}));
app.post('/api/chat', auth, asyncHandler(async (req, res) => {
  const { text = '', room = 'general' } = req.body || {};
  if (!String(text).trim() || String(text).length > 2000) return res.status(400).json({ message: 'Message is required and must be under 2,000 characters.' });
  if (String(room).startsWith('deal:')) {
    const deal = await DealRoom.findOne({ room: String(room).slice(0, 140) });
    if (!deal || ![String(deal.buyer), String(deal.farmer)].includes(req.user.id)) return res.sendStatus(403);
  }
  res.status(201).json(await ChatMessage.create({ owner: req.user.id, sender: req.user.name, role: req.user.role, text: String(text).trim(), room: String(room).slice(0, 100) }));
}));

app.post('/api/deals/:listingId/room', auth, roles('buyer', 'middleman', 'farmer'), asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.listingId);
  if (!listing || listing.status !== 'Open') return res.status(400).json({ message: 'Choose an open listing.' });
  let room;
  if (String(listing.owner) === req.user.id) room = await DealRoom.findOne({ listing: listing._id, farmer: req.user.id });
  else if (['buyer', 'middleman'].includes(req.user.role)) {
    room = await DealRoom.findOne({ listing: listing._id, buyer: req.user.id });
    if (!room) room = await DealRoom.create({ listing: listing._id, buyer: req.user.id, farmer: listing.owner, room: `deal:${listing._id}:${req.user.id}` });
  }
  if (!room) return res.status(404).json({ message: 'No buyer conversation exists for this listing yet.' });
  res.json({ room: room.room, listing: listing._id, buyer: room.buyer, farmer: room.farmer });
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
    smsGateway: getNotificationsConfig().smsLive,
    smsStatus: getNotificationsConfig().smsLive ? 'configured' : 'unconfigured',
    paymentsStatus: getPaymentsConfig().mode,
    liveMandiApi: Boolean(process.env.DATA_GOV_API_KEY),
    mlDiseaseApi: getDiseaseAiConfig().configured,
    diseaseStatus: getDiseaseAiConfig().provider,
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
  void notifyOperations('api-error', { method: req.method, path: req.path, errorType: err.name || 'Error' });
  res.status(500).json({ message: 'Server error' });
});

process.on('unhandledRejection', e => {
  console.error('Unhandled API warning:', e?.message || e);
  void notifyOperations('unhandled-rejection', { error: String(e?.message || e).slice(0, 300) });
});
process.on('uncaughtException', e => {
  console.error('Fatal API exception:', e?.message || e);
  void notifyOperations('uncaught-exception', { error: String(e?.message || e).slice(0, 300) }).finally(() => process.exit(1));
});

mongoose.connection.on('disconnected', () => {
  if (dbMode !== 'connecting' && dbMode !== 'shutting-down') {
    opsMetrics.dbDisconnects += 1;
    dbMode = 'disconnected';
    logJson('error', 'mongo-disconnected', { disconnects: opsMetrics.dbDisconnects });
    void notifyOperations('database-disconnected', { disconnects: opsMetrics.dbDisconnects });
  }
});
mongoose.connection.on('reconnected', () => {
  logJson('info', 'mongo-reconnected', {});
  dbMode = process.env.MONGODB_URI?.includes('mongodb+srv') ? 'atlas' : 'connected';
});

async function connectDatabase() {
  const primaryUri = process.env.MONGODB_URI;
  if (primaryUri && primaryUri !== LOCAL_MONGODB_URI) {
    try {
      await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 4000 });
      dbMode = primaryUri.includes('mongodb+srv') ? 'atlas' : 'configured';
      logJson('info', 'mongo-connected', { dbMode });
      return;
    } catch (e) {
      logJson('warn', 'mongo-primary-unreachable', { error: e.message });
      if (IS_PROD) {
        dbMode = 'offline';
        void notifyOperations('database-connect-failed', { error: e.message });
        return;
      }
    }
  }
  if (IS_PROD && !primaryUri) {
    dbMode = 'offline';
    void notifyOperations('database-missing-uri', {});
    return;
  }
  try {
    await mongoose.connect(LOCAL_MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    dbMode = 'local';
    logJson('info', 'mongo-connected', { dbMode: 'local' });
  } catch (e) {
    dbMode = 'offline';
    logJson('error', 'mongo-local-failed', { error: e.message });
    void notifyOperations('database-connect-failed', { error: e.message });
  }
}

const port = Number(process.env.PORT) || 5001;
const server = createServer(app);
const io = new SocketServer(server, { cors: { origin: [...allowedOrigins] } });
app.use('/api/next', createNextGenRouter({ auth, roles, io, companyName: COMPANY_NAME }));
app.use('/api/next', (err, req, res, next) => {
  console.error('NextGen API Error:', err.message || err);
  res.status(err.name === 'CastError' || err.name === 'ValidationError' ? 400 : 500).json({ message: err.message || 'Server error' });
});
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('name role active').select('+tokenVersion');
    if (!user?.active || Number(decoded.ver || 0) !== Number(user.tokenVersion || 0)) return next(new Error('Unauthorized'));
    socket.user = { id: String(user._id), name: user.name, role: normRole(user.role) };
    next();
  } catch { next(new Error('Unauthorized')); }
});
io.on('connection', socket => {
  socket.on('deal:join', async (roomName, ack = () => {}) => {
    const room = await DealRoom.findOne({ room: String(roomName || '').slice(0, 140) });
    if (!room || ![String(room.buyer), String(room.farmer)].includes(socket.user.id)) return ack({ error: 'Deal room not found.' });
    await socket.join(room.room); ack({ ok: true });
  });
  socket.on('deal:message', async ({ room: roomName, text } = {}, ack = () => {}) => {
    const room = await DealRoom.findOne({ room: String(roomName || '').slice(0, 140) });
    const body = String(text || '').trim();
    if (!room || !socket.rooms.has(room.room) || ![String(room.buyer), String(room.farmer)].includes(socket.user.id) || !body || body.length > 2000) return ack({ error: 'Message not accepted.' });
    const msg = await ChatMessage.create({ owner: socket.user.id, sender: socket.user.name, role: socket.user.role, room: room.room, text: body });
    io.to(room.room).emit('deal:message', msg); ack({ ok: true });
  });
});
server.listen(port, () => logJson('info', 'api-started', { port, demoMode: DEMO_MODE, env: process.env.NODE_ENV || 'development' }));
connectDatabase().then(() => startMandiScheduler());

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    logJson('info', 'shutdown-start', { signal });
    dbMode = 'shutting-down';
    server.close(async () => {
      await mongoose.disconnect().catch(() => {});
      logJson('info', 'shutdown-complete', { signal });
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
}
