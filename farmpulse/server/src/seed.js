import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import {
  User, Farm, Soil, Crop, Expense, Sale, Listing, Advisory, MarketPrice,
  LifecycleRecord, ColdStorageBatch, Shipment, SmsAlert, ChatMessage
} from './models.js';

const LOCAL_MONGODB_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/farmpulse';
if (process.env.DEMO_MODE !== 'true' || process.env.NODE_ENV === 'production') {
  console.log('Seeding disabled: demo accounts may only be seeded in a non-production isolated review database with DEMO_MODE=true.');
  process.exit(0);
}

async function connectDb() {
  const primaryUri = process.env.MONGODB_URI;
  if (primaryUri && primaryUri !== LOCAL_MONGODB_URI) {
    try {
      await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 4000 });
      console.log('Seed connected to configured MongoDB URI');
      return;
    } catch (e) {
      console.warn(`Atlas/primary DB unreachable (${e.message}). Seeding local MongoDB instead...`);
    }
  }
  await mongoose.connect(LOCAL_MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
  console.log(`Seed connected to local MongoDB (${LOCAL_MONGODB_URI})`);
}

await connectDb();

const accounts = [
  ['Demo Farmer', 'farmer@farmpulse.in', 'farmer', 'Rangareddy'],
  ['Demo Buyer', 'buyer@farmpulse.in', 'buyer', 'Hyderabad'],
  ['Demo Middleman', 'middleman@farmpulse.in', 'middleman', 'Nalgonda'],
  ['Cold Storage Operator', 'cold@farmpulse.in', 'cold_storage', 'Suryapet'],
  ['Agriculture Officer', 'officer@farmpulse.in', 'officer', 'Warangal'],
  ['Platform Admin', 'admin@farmpulse.in', 'admin', 'Hyderabad']
];

const users = {};
for (const [name, email, role, district] of accounts) {
  let u = await User.findOne({ email });
  if (!u) {
    const initialPassword = `${randomBytes(48).toString('base64url')}aA1!`;
    u = await User.create({
      name, email, role, district, active: true,
      passwordHash: await bcrypt.hash(initialPassword, 12)
    });
    console.log(`Created isolated demo identity: ${email} (${role}); choose its role through the local review-only endpoint.`);
  }
  users[role] = u;
}

if (await Farm.countDocuments({ owner: users.farmer._id }) === 0) {
  const farm = await Farm.create({
    owner: users.farmer._id,
    name: 'Green Valley Farm',
    location: 'Chevella',
    district: 'Rangareddy',
    areaAcres: 2.5,
    irrigation: 'Drip'
  });
  await Soil.create({
    owner: users.farmer._id, farm: farm._id,
    ph: 6.8, nitrogen: 42, phosphorus: 20, potassium: 30, testedOn: new Date()
  });
  const c1 = await Crop.create({ owner: users.farmer._id, farm: farm._id, name: 'Tomato', season: 'Rabi', areaAcres: 1, status: 'Growing' });
  const c2 = await Crop.create({ owner: users.farmer._id, farm: farm._id, name: 'Maize', season: 'Kharif', areaAcres: 1.5, status: 'Harvested' });
  await Expense.create([
    { owner: users.farmer._id, crop: c1._id, category: 'Seeds', amount: 4500, date: new Date() },
    { owner: users.farmer._id, crop: c1._id, category: 'Fertilizer', amount: 3500, date: new Date() },
    { owner: users.farmer._id, crop: c2._id, category: 'Labour', amount: 4000, date: new Date() }
  ]);
  await Sale.create([{ owner: users.farmer._id, crop: c2._id, quantityKg: 800, pricePerKg: 35, buyerName: 'Local Trader', date: new Date() }]);
  await Listing.create({
    owner: users.farmer._id, cropName: 'Tomatoes', quantityKg: 500, pricePerKg: 25,
    location: 'Chevella', district: 'Rangareddy', description: 'Fresh farm tomatoes'
  });
}

if (await Advisory.countDocuments() === 0) {
  await Advisory.create([
    {
      author: users.officer._id,
      title: 'Monitor early blight in tomato',
      body: 'Inspect lower leaves regularly. Remove severely affected plant debris and seek local extension guidance for approved management.',
      crop: 'Tomato', district: 'All'
    },
    {
      author: users.officer._id,
      title: 'Soil testing before fertilizer application',
      body: 'Use a current soil test and follow locally recommended nutrient doses. Avoid applying fertilizer based only on generic online advice.',
      crop: 'All crops', district: 'All'
    }
  ]);
}

if (await ColdStorageBatch.countDocuments() === 0) {
  await ColdStorageBatch.create([
    { owner: users.cold_storage._id, produce: 'Tomato', batch: 'TOM-B4', quantity: 1200, temperature: 4, chamber: 'Chamber 2' },
    { owner: users.cold_storage._id, produce: 'Potato', batch: 'POT-A1', quantity: 2500, temperature: 3, chamber: 'Chamber 1' }
  ]);
}

if (await Shipment.countDocuments() === 0) {
  await Shipment.create([
    { owner: users.middleman._id, batch: 'TOM-B4', vehicle: 'Reefer Cold Truck (AC)', from: 'Kodad', to: 'Hyderabad Mandi', driver: 'Ramesh K', status: 'In transit' },
    { owner: users.middleman._id, batch: 'POT-A1', vehicle: 'Bolero Agri Cargo', from: 'Suryapet', to: 'Nalgonda Hub', driver: 'Suresh P', status: 'Scheduled' }
  ]);
}

if (await LifecycleRecord.countDocuments() === 0) {
  await LifecycleRecord.create([
    { owner: users.farmer._id, stage: 'Land Selection', crop: 'Tomato (Rabi)', date: '2026-10-10', status: 'Completed', notes: '2.5 acre loamy plot selected in Chevella.' },
    { owner: users.farmer._id, stage: 'Soil Testing', crop: 'Tomato (Rabi)', date: '2026-10-15', status: 'Completed', notes: 'pH 6.8, balanced moisture retention.' },
    { owner: users.farmer._id, stage: 'Irrigation & Nutrients', crop: 'Tomato (Rabi)', date: '2026-12-20', status: 'In progress', notes: 'Drip scheduled every 4 days.' }
  ]);
}

if (await SmsAlert.countDocuments() === 0) {
  await SmsAlert.create([
    { owner: users.farmer._id, order: 'TOM-B4', phone: '+91 98765 43210', channels: 'sms, push', message: 'Batch TOM-B4 holding steady at 4°C in Chamber 2.', status: 'queued-demo' }
  ]);
}

if (await ChatMessage.countDocuments() === 0) {
  await ChatMessage.create([
    { sender: 'Demo Farmer', role: 'Farmer', text: 'Fresh tomatoes (500 kg) ready for dispatch from Chevella.', room: 'general' },
    { sender: 'Demo Buyer', role: 'Buyer', text: 'Interested in 300 kg at ₹25/kg. Can transport reach Hyderabad tomorrow?', room: 'general' },
    { sender: 'Demo Middleman', role: 'Middleman', text: 'Reefer van available from Kodad hub by 6 AM tomorrow.', room: 'general' }
  ]);
}

const crops = ['Tomato', 'Rice', 'Maize', 'Onion', 'Chilli', 'Cotton'];
const districts = JSON.parse(await readFile(new URL('../data/districts-telangana.json', import.meta.url), 'utf8'));
for (let di = 0; di < districts.length; di++) {
  const district = districts[di].name;
  if (await MarketPrice.countDocuments({ district }) === 0) {
    const docs = [];
    for (let ci = 0; ci < crops.length; ci++) {
      const crop = crops[ci];
      for (let m = 0; m < 6; m++) {
        const base = 1700 + ci * 275 + di * 19;
        const seasonal = ((di + ci + m) % 7) * 83;
        docs.push({ crop, market: district + ' Market', district, date: new Date(2026, m, 10), pricePerQuintal: base + seasonal });
      }
    }
    await MarketPrice.insertMany(docs);
  }
}

console.log('Seed complete for all 33 Telangana districts and demo collections.');
console.log('Seeded demo roles. Credentials are only for isolated company-review instances; replace and disable before any publicly accessible production deployment.');
await mongoose.disconnect();
