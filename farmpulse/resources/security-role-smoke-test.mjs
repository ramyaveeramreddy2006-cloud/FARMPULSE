import assert from 'node:assert/strict';

const base = process.env.FARMPULSE_BASE_URL || 'http://localhost:3002';
async function request(path, { method = 'GET', token, body, headers: extra = {} } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...extra
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { text }; }
  return { status: response.status, data };
}

const roles = ['farmer', 'buyer', 'middleman', 'cold_storage', 'officer', 'admin'];
const invalidDemoRole = await request('/api/demo/login', { method: 'POST', body: { role: 'superuser' } });
assert.equal(invalidDemoRole.status, 400, 'demo endpoint rejects arbitrary roles');
const sessions = {};
for (const role of roles) {
  const result = await request('/api/demo/login', { method: 'POST', body: { role } });
  assert.equal(result.status, 200, `${role} isolated review login`);
  sessions[role] = result.data.token;
}
console.log('PASS six allowed review roles receive isolated sessions; arbitrary roles are rejected');

const farmer = sessions.farmer;
const ownerData = await request('/api/farms', { token: farmer });
assert.equal(ownerData.status, 200);
assert.equal(ownerData.data.length, 1);
const ownerId = ownerData.data[0]._id;
const coldBatch = await request('/api/cold-storage', { token: farmer });
const targetBatch = coldBatch.data.find(row => row.batch === 'TOM-B4');
assert.ok(targetBatch, 'seeded cold-storage batch exists for hardware checks');
const initialSensorCount = await fetch(`${base}/api/next/impact-summary`, { headers: { Authorization: `Bearer ${sessions.admin}` } }).then(r => r.json()).then(j => j.readings);
const forbiddenProvision = await request('/api/next/iot/devices', { method: 'POST', token: farmer, body: { name: 'Forbidden device', batchId: targetBatch._id } });
assert.equal(forbiddenProvision.status, 403, 'farmer cannot provision hardware credentials');
const adminTokenForIoT = sessions.admin;
const badDevice = await request('/api/next/iot/devices', { method: 'POST', token: adminTokenForIoT, body: { name: '', batchId: targetBatch._id } });
assert.equal(badDevice.status, 400, 'reject empty device name');
const provisioned = await request('/api/next/iot/devices', { method: 'POST', token: adminTokenForIoT, body: { name: 'IoT security test', batchId: targetBatch._id } });
assert.equal(provisioned.status, 201, 'admin provisions device token');
assert.equal(provisioned.data.token.length, 64, 'one-time random token is returned');
assert.equal(provisioned.data.device.tokenHash, undefined, 'device response does not expose token hash');
const deviceToken = provisioned.data.token;
const invalidSensor = await request('/api/next/iot/ingest', { method: 'POST', headers: { Authorization: `Bearer ${deviceToken}` }, body: { temperature: 5, humidity: 101 } });
assert.equal(invalidSensor.status, 400, 'humidity range validation');
const countAfterInvalid = await fetch(`${base}/api/next/impact-summary`, { headers: { Authorization: `Bearer ${sessions.admin}` } }).then(r => r.json()).then(j => j.readings);
assert.equal(countAfterInvalid, initialSensorCount, 'invalid sensor reading is not stored');
const otherRoleRead = await request('/api/farms', { token: sessions.buyer });
assert.equal(otherRoleRead.status, 200);
assert.equal(otherRoleRead.data.length, 0, 'buyer cannot read another user farm');
const spoofFarm = await request('/api/farms', { method: 'POST', token: farmer, body: { name: `Spoof test ${Date.now()}`, owner: ownerId, areaAcres: 1 } });
assert.equal(spoofFarm.status, 201);
const farmerProfile = (await request('/api/auth/me', { token: farmer })).data;
assert.equal(String(spoofFarm.data.owner), String(farmerProfile.id), 'server assigns ownership rather than accepting client owner');
const cleanupSpoofFarm = await request(`/api/farms/${spoofFarm.data._id}`, { method: 'DELETE', token: farmer });
assert.equal(cleanupSpoofFarm.status, 200, 'remove test farm fixture');
assert.equal(farmerProfile.passwordResetTokenHash, undefined, 'profile never exposes reset-token hash');
assert.equal(farmerProfile.passwordResetExpiresAt, undefined, 'profile never exposes reset expiration');
const wrongRoleAdvisory = await request('/api/advisories', { method: 'POST', token: sessions.buyer, body: { title: 'Blocked', body: 'Blocked' } });
assert.equal(wrongRoleAdvisory.status, 403, 'buyer cannot publish officer advisory');
const coldCreateDenied = await request('/api/cold-storage', { method: 'POST', token: farmer, body: { produce: 'Blocked', batch: 'TEST', quantity: 1, temperature: 3 } });
assert.equal(coldCreateDenied.status, 403, 'farmer cannot operate storage inventory');
const storageCreate = await request('/api/cold-storage', { method: 'POST', token: sessions.cold_storage, body: { produce: 'Smoke test only', batch: `SEC-${Date.now()}`, quantity: 10, temperature: 4, chamber: 'Test' } });
assert.equal(storageCreate.status, 201, 'authorized storage role can add inventory');
const foreignDelete = await request(`/api/cold-storage/${storageCreate.data._id}`, { method: 'DELETE', token: farmer });
assert.equal(foreignDelete.status, 404, 'other farmer cannot release another operator batch');
const ownerDelete = await request(`/api/cold-storage/${storageCreate.data._id}`, { method: 'DELETE', token: sessions.cold_storage });
assert.equal(ownerDelete.status, 200, 'own test batch can be removed after role test');
const hardwarePost = await request('/api/next/iot/ingest', { method: 'POST', headers: { Authorization: `Bearer ${deviceToken}` }, body: { temperature: 5.2, humidity: 68, soilMoisturePct: 22, rainDetected: true, lightLux: 750, source: 'ignored-client-value' } });
assert.equal(hardwarePost.status, 201, 'device telemetry accepted with per-device token');
assert.equal(hardwarePost.data.reading.source, 'hardware', 'server fixes hardware source label');
assert.equal(hardwarePost.data.reading.rainDetected, true, 'rain field persisted');
assert.equal(hardwarePost.data.irrigationAdvice, 'rain-lock', 'rain sensor prevents irrigation recommendation');
const invalidRain = await request('/api/next/iot/ingest', { method: 'POST', headers: { Authorization: `Bearer ${deviceToken}` }, body: { temperature: 5, humidity: 60, rainDetected: 'false' } });
assert.equal(invalidRain.status, 400, 'rain flag must be boolean');
const badToken = await request('/api/next/iot/ingest', { method: 'POST', headers: { Authorization: 'Bearer not-the-device-token-value' }, body: { temperature: 5, humidity: 60 } });
assert.equal(badToken.status, 401, 'unknown device token rejected');
const afterRevoke = await request(`/api/next/iot/devices/${provisioned.data.device.id}`, { method: 'DELETE', token: adminTokenForIoT });
assert.equal(afterRevoke.status, 200, 'admin revokes device token');
const revokedPost = await request('/api/next/iot/ingest', { method: 'POST', headers: { Authorization: `Bearer ${deviceToken}` }, body: { temperature: 5, humidity: 60 } });
assert.equal(revokedPost.status, 401, 'revoked token cannot ingest');
const hwStatus = await request('/api/next/iot/status', { token: sessions.cold_storage });
const targetStatus = hwStatus.data.find(row => row.batch.batch === 'TOM-B4');
assert.equal(targetStatus.latestHardware.source, 'hardware', 'status separates real readings from simulator');
assert.equal(targetStatus.status, 'online', 'recent hardware has online status');
assert.ok(targetStatus.hardwareAgeMs <= targetStatus.staleAfterMs, 'hardware freshness window is reported consistently');
const disabledUser = await request('/api/demo/login', { method: 'POST', body: { role: 'admin' } });
const adminToken = disabledUser.data.token;
const userList = await request('/api/admin/users', { token: adminToken });
const reviewer = userList.data.find(u => u.email === 'farmer@farmpulse.in');
assert.ok(reviewer, 'admin demo farmer record exists');
assert.equal(reviewer.passwordResetTokenHash, undefined, 'admin list never exposes password reset hashes');
const disabled = await request(`/api/admin/users/${reviewer._id}/active`, { method: 'PATCH', token: adminToken, body: { active: false } });
assert.equal(disabled.status, 200, 'administrator can disable account');
const revokedToken = await request('/api/farms', { token: farmer });
assert.equal(revokedToken.status, 401, 'disabled account old token revoked');
await request(`/api/admin/users/${reviewer._id}/active`, { method: 'PATCH', token: adminToken, body: { active: true } });
const resetRequest = await request('/api/auth/forgot-password', { method: 'POST', body: { email: `review-reset-${Date.now()}@example.test` } });
assert.equal(resetRequest.status, 202, 'unknown account recovery does not expose account existence');
const recoveryTarget = `reset-check-${Date.now()}@example.test`;
const recoveryRegistration = await request('/api/auth/register', { method: 'POST', body: { name: 'Recovery Smoke', email: recoveryTarget, password: 'BeforeResetStrongPass2468', role: 'farmer', district: 'Hyderabad', privacyConsent: true } });
assert.equal(recoveryRegistration.status, 201, 'recovery test account registration');
const recoveryRequest = await request('/api/auth/forgot-password', { method: 'POST', body: { email: recoveryTarget } });
assert.equal(recoveryRequest.status, 202, 'review reset preview token returned');
assert.equal(typeof recoveryRequest.data.previewToken, 'string', 'review reset token');
const oldSession = recoveryRegistration.data.token;
const reset = await request('/api/auth/reset-password', { method: 'POST', body: { token: recoveryRequest.data.previewToken, password: 'AfterResetStrongerPass369' } });
assert.equal(reset.status, 200, 'reset-token password reset');
assert.equal((await request('/api/farms', { token: oldSession })).status, 401, 'password reset revokes existing sessions');
assert.equal((await request('/api/auth/reset-password', { method: 'POST', body: { token: recoveryRequest.data.previewToken, password: 'SecondResetStrongPass369' } })).status, 400, 'reset token is one-time use');
assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: recoveryTarget, password: 'BeforeResetStrongPass2468' } })).status, 401, 'old password rejected');
const newPasswordLogin = await request('/api/auth/login', { method: 'POST', body: { email: recoveryTarget, password: 'AfterResetStrongerPass369' } });
assert.equal(newPasswordLogin.status, 200, 'new password accepted after reset');
const recoveredDelete = await request('/api/auth/delete-account', { method: 'DELETE', token: newPasswordLogin.data.token });
assert.equal(recoveredDelete.status, 200, 'remove recovery test account');
console.log('PASS role authorization, owner-isolated farms, admin revocation, and one-time password recovery');

const prodDefault = await request('/api/auth/register', { method: 'POST', body: { name: 'Should be blocked', email: `prod-check-${Date.now()}@example.test`, password: 'SecureReviewTest2468', privacyConsent: true } });
assert.ok([201, 503].includes(prodDefault.status), 'production registration runs only when mail recovery is explicitly configured');
console.log(`PASS registration enforces configured recovery policy (HTTP ${prodDefault.status})`);
const badProductionLink = await request('/api/auth/forgot-password', { method: 'POST', body: { email: `missing-smtp-${Date.now()}@example.test` }, headers: { 'x-forwarded-proto': 'https' } });
assert.equal(badProductionLink.status, 202, 'account existence remains hidden when recovery is unconfigured');
console.log('PASS account recovery does not disclose if an address is registered');
