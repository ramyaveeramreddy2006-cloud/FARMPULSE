import { DeviceToken, SmsAlert } from '../models.js';
import { createSign } from 'node:crypto';

export function getNotificationsConfig() {
  const twilioSms = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
  const twilioWhatsapp = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM);
  const msg91 = Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID);
  const fcm = Boolean(process.env.FCM_SERVICE_ACCOUNT_JSON);
  return {
    twilioSms,
    twilioWhatsapp,
    msg91,
    fcm,
    smsLive: twilioSms || msg91,
    whatsappLive: twilioWhatsapp,
    pushLive: fcm
  };
}

async function sendTwilio(to, body, isWhatsapp = false) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = isWhatsapp ? process.env.TWILIO_WHATSAPP_FROM : process.env.TWILIO_FROM_NUMBER;
  const target = isWhatsapp && !to.startsWith('whatsapp:') ? `whatsapp:${to}` : to;
  const params = new URLSearchParams({ To: target, From: from, Body: body });
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: params.toString(),
    signal: AbortSignal.timeout(8000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.message || 'Twilio send failed');
  return { provider: isWhatsapp ? 'twilio-whatsapp' : 'twilio', id: data.sid || '' };
}

async function sendMsg91(to, body) {
  const phone = String(to).replace(/[^0-9]/g, '');
  const r = await fetch('https://control.msg91.com/api/v5/flow/', {
    method: 'POST',
    headers: { authkey: process.env.MSG91_AUTH_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      template_id: process.env.MSG91_TEMPLATE_ID,
      recipients: [{ mobiles: phone, message: body }]
    }),
    signal: AbortSignal.timeout(8000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.message || 'MSG91 send failed');
  return { provider: 'msg91', id: data.request_id || '' };
}

let fcmAccessToken = '';
let fcmTokenExpiresAt = 0;
async function getFcmAccessToken(account) {
  if (fcmAccessToken && fcmTokenExpiresAt > Date.now() + 60_000) return fcmAccessToken;
  const enc = value => Buffer.from(value).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${enc(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${enc(JSON.stringify({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }))}`;
  const signer = createSign('RSA-SHA256'); signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(account.private_key).toString('base64url')}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(8000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.access_token) throw new Error(data.error_description || 'FCM OAuth token request failed');
  fcmAccessToken = data.access_token; fcmTokenExpiresAt = Date.now() + Number(data.expires_in || 3600) * 1000;
  return fcmAccessToken;
}
async function sendFcm(tokens, title, body) {
  let account;
  try { account = JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON); }
  catch { throw new Error('FCM_SERVICE_ACCOUNT_JSON is not valid JSON.'); }
  if (!account.project_id || !account.client_email || !account.private_key) throw new Error('FCM service account is missing project_id, client_email, or private_key.');
  const accessToken = await getFcmAccessToken(account);
  const results = await Promise.all(tokens.map(async token => {
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: { token, notification: { title, body } } }), signal: AbortSignal.timeout(8000) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error?.message || 'FCM send failed');
    return data.name || '';
  }));
  return { provider: 'fcm', id: results.join(',').slice(0, 200) };
}

export async function dispatchNotification({ owner, order = '', phone = '', channels = 'sms', message = '', eventType = 'manual', title = 'FarmPulse Alert' }) {
  const cfg = getNotificationsConfig();
  const requested = String(channels).toLowerCase().split(/[,\s]+/).filter(Boolean);
  let status = 'queued-demo';
  let provider = 'log-only';
  let providerMessageId = '';
  let error = '';

  try {
    if (requested.includes('sms') && phone) {
      if (cfg.twilioSms) {
        const res = await sendTwilio(phone, message, false);
        provider = res.provider; providerMessageId = res.id; status = 'sent';
      } else if (cfg.msg91) {
        const res = await sendMsg91(phone, message);
        provider = res.provider; providerMessageId = res.id; status = 'sent';
      }
    }
    if (requested.includes('whatsapp') && phone && cfg.twilioWhatsapp) {
      const res = await sendTwilio(phone, message, true);
      provider = res.provider; providerMessageId = res.id; status = 'sent';
    }
    if (requested.includes('push') && cfg.fcm && owner) {
      const devices = await DeviceToken.find({ owner, active: true }).select('token').lean();
      if (devices.length) {
        const res = await sendFcm(devices.map(d => d.token), title, message);
        if (status !== 'sent') { provider = res.provider; providerMessageId = res.id; status = 'sent'; }
      }
    }
  } catch (err) {
    error = String(err.message || err).slice(0, 200);
    status = 'failed';
  }

  const doc = await SmsAlert.create({
    owner,
    order: String(order || '').slice(0, 100),
    phone: String(phone || '').slice(0, 30),
    channels: requested.join(', ') || 'sms',
    message: String(message || '').slice(0, 1000),
    eventType,
    provider,
    providerMessageId,
    error,
    status
  });
  return {
    alert: doc,
    providerConfigured: cfg.smsLive || cfg.whatsappLive || cfg.pushLive,
    note: status === 'sent'
      ? `Dispatched via ${provider}.`
      : status === 'failed'
        ? `Provider error (${error}); recorded in alert log.`
        : 'Logged in MongoDB (no live SMS/WhatsApp/FCM provider configured yet).'
  };
}
