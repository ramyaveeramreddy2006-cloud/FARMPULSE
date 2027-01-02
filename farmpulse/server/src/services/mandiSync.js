import { MarketPrice, PriceAlert } from '../models.js';
import { dispatchNotification } from './notifications.js';

export async function evaluatePriceAlerts() {
  const alerts = await PriceAlert.find({ active: true }).lean();
  let triggered = 0;
  for (const alert of alerts) {
    const latest = await MarketPrice.findOne({
      crop: new RegExp(`^${alert.crop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      district: new RegExp(`^${alert.district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
    }).sort({ date: -1 }).lean();
    if (!latest) continue;
    const hit = (alert.direction === 'above' && latest.pricePerQuintal >= alert.targetPrice) ||
      (alert.direction === 'below' && latest.pricePerQuintal <= alert.targetPrice);
    const recentlyTriggered = alert.lastTriggeredAt && Date.now() - new Date(alert.lastTriggeredAt).getTime() < 12 * 3600_000;
    if (hit && !recentlyTriggered) {
      triggered += 1;
      await PriceAlert.updateOne({ _id: alert._id }, { lastTriggeredAt: new Date() });
      await dispatchNotification({
        owner: alert.owner,
        phone: alert.phone,
        channels: 'sms, push',
        eventType: 'price_alert',
        title: `Mandi Price Alert: ${alert.crop}`,
        message: `${alert.crop} in ${alert.district} reached ₹${latest.pricePerQuintal}/q (${alert.direction} target ₹${alert.targetPrice}/q).`
      });
    }
  }
  return triggered;
}

export async function syncAgmarknetPrices() {
  const apiKey = process.env.DATA_GOV_API_KEY;
  if (!apiKey) {
    return { synced: 0, source: 'unconfigured', message: 'DATA_GOV_API_KEY is not set in server/.env.' };
  }
  const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(apiKey)}&format=json&limit=200&filters[state]=Telangana`;
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Agmarknet API responded with HTTP ${r.status}`);
  const j = await r.json();
  const records = j.records || [];
  let synced = 0;

  for (const rec of records) {
    const crop = String(rec.commodity || '').trim();
    const district = String(rec.district || '').trim();
    const market = String(rec.market || district).trim();
    const modal = Number(rec.modal_price);
    if (!crop || !district || !Number.isFinite(modal) || modal <= 0) continue;
    const rawDate = String(rec.arrival_date || '');
    const parsedDate = /^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)
      ? new Date(rawDate.split('/').reverse().join('-'))
      : new Date();

    await MarketPrice.findOneAndUpdate(
      { crop, market, district, date: parsedDate },
      {
        $set: {
          pricePerQuintal: modal,
          minPrice: Number(rec.min_price) || modal,
          maxPrice: Number(rec.max_price) || modal,
          source: 'data.gov.in'
        }
      },
      { upsert: true, new: true }
    );
    synced += 1;
  }

  const triggeredAlerts = await evaluatePriceAlerts();
  return { synced, triggeredAlerts, source: 'data.gov.in', at: new Date().toISOString() };
}

export function startMandiScheduler() {
  if (!process.env.DATA_GOV_API_KEY) return;
  const hours = Math.max(1, Number(process.env.MANDI_SYNC_HOURS) || 24);
  syncAgmarknetPrices().catch(err => console.error('Initial mandi sync failed:', err.message));
  const timer = setInterval(() => {
    syncAgmarknetPrices().catch(err => console.error('Scheduled mandi sync failed:', err.message));
  }, hours * 3600_000);
  timer.unref?.();
}
