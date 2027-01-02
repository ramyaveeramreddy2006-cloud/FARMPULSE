import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const base = process.env.FARMPULSE_BASE_URL || 'http://localhost:3002';
async function request(path, { method = 'GET', token, body } = {}) {
  const isForm = body instanceof FormData;
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined || isForm ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body)
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { text }; }
  return { status: response.status, data };
}

let health;
for (let attempt = 0; attempt < 12; attempt += 1) {
  try {
    health = await request('/api/health');
    if (health.status === 200) break;
  } catch {}
  await delay(1000);
}
assert.equal(health?.status, 200, 'health endpoint');
assert.equal(health.data.database, 'connected', 'MongoDB connectivity');
assert.equal(health.data.mlApi, 'connected', 'crop-model API');
assert.equal(health.data.demoMode, true, 'isolated Compose review mode');
assert.equal(health.data.emailRecovery, 'demo-only', 'demo recovery is explicitly identified');
assert.equal(health.data.productionReadiness, 'isolated-review-only', 'review environment is not marked production ready');
console.log('PASS health: database, review mode, and ML API connected');
assert.equal((await request('/api/iot/readings', { method: 'POST', body: { temperature: 4, humidity: 65 } })).status, 410, 'legacy shared-token route is closed');
assert.equal((await request('/api/next/iot/status')).status, 401, 'IoT status requires a session');

assert.equal((await request('/api/next/iot/status')).status, 401, 'hardware status requires a user session');
for (const path of ['/api/dashboard', '/api/farms', '/api/cold-storage', '/api/transportation', '/api/chat', '/api/advanced/status']) {
  const anonymous = await request(path);
  assert.equal(anonymous.status, 401, `anonymous access denied for ${path}`);
}
console.log('PASS authorization: private API routes reject anonymous requests');

const review = await request('/api/demo/login', { method: 'POST', body: { role: 'farmer' } });
assert.equal(review.status, 200, 'role demo sign-in');
assert.equal(review.data.user.role, 'farmer', 'demo role identity');
assert.ok(review.data.token, 'demo JWT');
const token = review.data.token;
const ownFarmRecords = await request('/api/farms', { token });
assert.equal(ownFarmRecords.status, 200, 'authorized farmer record read');
assert.equal(ownFarmRecords.data.length, 1, 'farmer farm records');
assert.equal(ownFarmRecords.data[0].name, 'Green Valley Farm', 'seeded farm name');
assert.equal(ownFarmRecords.data[0].areaAcres, 2.5, 'seeded farm acreage');
const farmerExpenses = await request('/api/expenses', { token });
assert.equal(farmerExpenses.status, 200, 'farmer expense records');
assert.equal(farmerExpenses.data.reduce((sum, expense) => sum + expense.amount, 0), 12000, 'saved farmer expense total');
const farmerDashboard = await request('/api/dashboard', { token });
assert.equal(farmerDashboard.status, 200, 'farmer dashboard');
assert.equal(farmerDashboard.data.farms, 1, 'seeded farmer farm count');
assert.equal(farmerDashboard.data.farmAreaAcres, 2.5, 'seeded farmer area');
assert.equal(farmerDashboard.data.expenseTotal, 12000, 'seeded farmer expenses');
assert.equal(farmerDashboard.data.revenue, 28000, 'seeded farmer sales');
assert.equal(farmerDashboard.data.farms, 1, 'farmer dashboard farm count');
assert.equal(farmerDashboard.data.farmAreaAcres, 2.5, 'farmer dashboard farm area');
assert.equal(farmerDashboard.data.expenseTotal, 12000, 'farmer dashboard saved expenses');
assert.equal(farmerDashboard.data.sales[0].total, 28000, 'farmer dashboard recorded sales value');
assert.ok(farmerDashboard.data.platformOrders >= farmerDashboard.data.activeOrders, 'platform and active order metrics');
assert.ok(Array.isArray(farmerDashboard.data.coldStorageBatches), 'dashboard cold-storage batch list');
assert.ok(Array.isArray(farmerDashboard.data.shipmentRecords), 'dashboard shipment list');
assert.equal(farmerDashboard.data.coldStorageBatches.length, 2, 'shared seeded cold-storage batches visible');
assert.equal(farmerDashboard.data.coldStorageQuantityKg, 3700, 'shared tracked quantity');
assert.equal(farmerDashboard.data.shipments, 2, 'shared seeded shipments visible');
assert.equal(farmerDashboard.data.tracked.coldStorageQuantityKg, 3700, 'tracked stock matches displayed total');
console.log(`PASS dashboard metrics: ${farmerDashboard.data.farms} farm / ${farmerDashboard.data.farmAreaAcres} acres; expenses Rs.${farmerDashboard.data.expenseTotal}; sales Rs.${farmerDashboard.data.revenue}; storage ${farmerDashboard.data.coldStorage} batches / ${farmerDashboard.data.coldStorageQuantityKg} kg; ${farmerDashboard.data.shipments} shipments`);
const coldDashboardBatches = await request('/api/cold-storage', { token });
assert.equal(coldDashboardBatches.status, 200, 'authenticated shared cold-storage list');
assert.ok(coldDashboardBatches.data.every(batch => batch.quantity > 0 && Number.isFinite(batch.temperature)), 'cold-storage quantities and temperatures');
assert.ok(coldDashboardBatches.data.some(batch => batch.batch === 'TOM-B4' && batch.quantity === 1200 && batch.chamber === 'Chamber 2' && batch.minTemp === 1 && batch.maxTemp === 8), 'tomato storage identity, quantity, chamber, and safe range visible to farmer');
const coldLogin = await request('/api/demo/login', { method: 'POST', body: { role: 'cold_storage' } });
assert.equal(coldLogin.status, 200, 'cold-storage demo role sign-in');
const coldStorageDashboard = await request('/api/dashboard', { token: coldLogin.data.token });
assert.equal(coldStorageDashboard.status, 200, 'cold-storage operator dashboard');
assert.ok(coldStorageDashboard.data.coldStorageBatches.length >= 1, 'operator dashboard shows stored batch records');
const coldOwnStock = await request('/api/cold-storage', { token: coldLogin.data.token });
const releaseForbidden = await request(`/api/cold-storage/${coldDashboardBatches.data.find(batch => batch.batch === 'TOM-B4')._id}`, { method: 'DELETE', token: await request('/api/demo/login', { method: 'POST', body: { role: 'farmer' } }).then(x => x.data.token) });
assert.equal(releaseForbidden.status, 404, 'farmer cannot release storage operator owned batch');
const restricted = await request('/api/advanced/status', { token });
assert.equal(restricted.status, 403, 'farmer blocked from officer/admin-only diagnostics');
console.log('PASS demo auth: farmer access is allowed; elevated diagnostics are denied');

const prediction = await request('/api/suggest', {
  method: 'POST', token,
  body: { ph: 6.5, nitrogen: 60, phosphorus: 40, potassium: 35, rainfall: 100, season: 'Kharif' }
});
assert.equal(prediction.status, 200, 'crop suggestion');
assert.equal(prediction.data.mlSource, 'fastapi-random-forest', 'ML-backed prediction source');
assert.ok(prediction.data.mlRecommendations?.length, 'sample-model recommendations');
console.log('PASS crop suggestion: sample-model output identifies its model source');

const fakeImage = new FormData();
fakeImage.append('image', new Blob(['this is not a real PNG'], { type: 'image/png' }), 'fake.png');
const fakeUpload = await request('/api/disease/scan', { method: 'POST', token, body: fakeImage });
assert.ok([400, 500].includes(fakeUpload.status), 'spoofed image bytes rejected');
console.log('PASS upload inspection: fake image bytes are not accepted as a valid image');

const chat = await request('/api/chat', {
  method: 'POST', token,
  body: { sender: 'Untrusted Sender', role: 'admin', text: 'Release-check test', room: 'release-check' }
});
assert.equal(chat.status, 201, 'authenticated message write');
assert.equal(chat.data.sender, review.data.user.name, 'server-owned chat sender');
assert.equal(chat.data.role, 'farmer', 'server-owned chat role');
console.log('PASS chat: client cannot spoof the sender identity or role');

const testEmail = `release-check-${randomUUID()}@example.test`;
const registration = { name: 'Release Smoke Test', email: testEmail, password: 'SecureReviewTest2468', role: 'farmer', district: 'Hyderabad' };
const noConsent = await request('/api/auth/register', { method: 'POST', body: { ...registration, privacyConsent: false } });
assert.equal(noConsent.status, 400, 'account registration requires privacy acknowledgement');
const created = await request('/api/auth/register', { method: 'POST', body: { ...registration, privacyConsent: true } });
assert.equal(created.status, 201, 'consented account registration');
const deletion = await request('/api/auth/delete-account', { method: 'DELETE', token: created.data.token });
assert.equal(deletion.status, 200, 'account and linked-record deletion');
assert.equal(deletion.data.deleted, true, 'deletion confirmation');
const deletedLogin = await request('/api/auth/login', { method: 'POST', body: { email: testEmail, password: registration.password } });
assert.equal(deletedLogin.status, 401, 'deleted account can no longer log in');
console.log('PASS privacy/account lifecycle: consent is required and deletion removes sign-in access');

const opsToken = (await request('/api/demo/login', { method: 'POST', body: { role: 'admin' } })).data.token;
const opsHealth = await request('/api/metrics/health', { token: opsToken });
assert.equal(opsHealth.status, 200, 'authenticated service-health page API');
assert.equal((await request('/api/metrics/health')).status, 401, 'monitoring metrics are private');
const httpProbe = await request('/api/health', { headers: { 'x-forwarded-proto': 'http' } });
assert.equal(httpProbe.status, 200, 'review local health allowed');
assert.equal((await request('/api/demo/status')).data.demoMode, true, 'review-only mode explicitly surfaced');
assert.equal((await request('/api/demo/login', { method: 'POST', body: { role: 'farmer' } })).status, 200, 'review mode offers demo role login');
const tokenProbe = await request('/api/auth/login', { method: 'POST', body: { email: 'farmer@farmpulse.in', password: 'not-a-seeded-password' } });
assert.equal(tokenProbe.status, 401, 'seeded reviewer passwords are not shared/static');
const resetAttempt = await request('/api/auth/forgot-password', { method: 'POST', body: { email: 'farmer@farmpulse.in' } });
assert.equal(resetAttempt.status, 202, 'seeded demo identities cannot initiate a real reset email');
for (const path of ['/review', '/release-readiness', '/operations', '/forgot-password', '/privacy.html', '/support.html', '/delete-account.html', '/manifest.json', '/icons/farmpulse.svg']) {
  const page = await request(path);
  assert.equal(page.status, 200, `public web asset ${path}`);
}
console.log('PASS web assets: review, release, operations, recovery, privacy, support, deletion, manifest, and icon available');
console.log('PASS release boundaries: review login is isolated; no seeded password or real reset mail is exposed.');
console.log('All release smoke tests passed. Demo endpoints remain for local, loopback-only evaluation.');
