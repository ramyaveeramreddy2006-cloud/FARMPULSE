import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_ROOT = path.resolve(__dirname, '../backups');
const args = process.argv.slice(2);
const mode = args.includes('--verify-restore') ? 'verify' : args.includes('--restore') ? 'restore' : 'backup';

const LOCAL_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/farmpulse';
const TARGET_URI = process.env.BACKUP_MONGODB_URI || process.env.MONGODB_URI || LOCAL_URI;

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function serializeDoc(doc) {
  return JSON.stringify(doc, (_, v) => {
    if (v && v._bsontype === 'ObjectId') return { $oid: v.toString() };
    if (v instanceof Date) return { $date: v.toISOString() };
    return v;
  });
}

function deserializeValue(v) {
  if (Array.isArray(v)) return v.map(deserializeValue);
  if (v && typeof v === 'object') {
    if (Object.keys(v).length === 1 && typeof v.$oid === 'string') return new mongoose.Types.ObjectId(v.$oid);
    if (Object.keys(v).length === 1 && typeof v.$date === 'string') return new Date(v.$date);
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k] = deserializeValue(val);
    return out;
  }
  return v;
}

async function connectWithFallback() {
  if (TARGET_URI !== LOCAL_URI) {
    try {
      await mongoose.connect(TARGET_URI, { serverSelectionTimeoutMS: 4000 });
      return 'configured';
    } catch (err) {
      if (process.env.NODE_ENV === 'production') throw err;
      console.warn(`Primary URI unreachable (${err.message}); using local MongoDB for backup check.`);
    }
  }
  await mongoose.connect(LOCAL_URI, { serverSelectionTimeoutMS: 4000 });
  return 'local';
}

async function runBackup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(BACKUP_ROOT, `backup-${stamp}`);
  await fs.mkdir(dir, { recursive: true });
  const db = mongoose.connection.db;
  const cols = (await db.listCollections().toArray()).map(c => c.name).sort();
  const manifest = { createdAt: new Date().toISOString(), database: db.databaseName, collections: {} };

  for (const col of cols) {
    const docs = await db.collection(col).find({}).toArray();
    const lines = docs.map(serializeDoc).join('\n');
    const filePath = path.join(dir, `${col}.ndjson`);
    const buf = Buffer.from(lines, 'utf8');
    await fs.writeFile(filePath, buf);
    manifest.collections[col] = { count: docs.length, sha256: sha256(buf), file: `${col}.ndjson` };
  }
  await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`BACKUP CREATED: ${dir}`);
  console.log(`Collections: ${cols.length}, Total docs: ${Object.values(manifest.collections).reduce((s, c) => s + c.count, 0)}`);
  return { dir, manifest };
}

async function restoreIntoDb(dir, targetDbName) {
  const manifest = JSON.parse(await fs.readFile(path.join(dir, 'manifest.json'), 'utf8'));
  const targetDb = mongoose.connection.useDb(targetDbName, { useCache: false }).db;
  await targetDb.dropDatabase();
  const summary = [];
  for (const [col, meta] of Object.entries(manifest.collections)) {
    const raw = await fs.readFile(path.join(dir, meta.file));
    const digest = sha256(raw);
    if (digest !== meta.sha256) throw new Error(`Checksum mismatch for ${col}`);
    const text = raw.toString('utf8').trim();
    const docs = text ? text.split('\n').map(line => deserializeValue(JSON.parse(line))) : [];
    if (docs.length) await targetDb.collection(col).insertMany(docs);
    const restoredCount = await targetDb.collection(col).countDocuments();
    if (restoredCount !== meta.count) throw new Error(`Count mismatch for ${col}: expected ${meta.count}, got ${restoredCount}`);
    summary.push(`${col}:${restoredCount}`);
  }
  return summary;
}

const source = await connectWithFallback();
try {
  if (mode === 'backup') {
    await runBackup();
  } else if (mode === 'verify') {
    const { dir } = await runBackup();
    const tempDbName = `farmpulse_restore_verify_${Date.now()}`;
    const summary = await restoreIntoDb(dir, tempDbName);
    await mongoose.connection.useDb(tempDbName, { useCache: false }).db.dropDatabase();
    console.log(`PASS backup & restore verification (${source}) on temp DB ${tempDbName} (dropped after check)`);
    console.log(`Verified collections (${summary.length}): ${summary.join(', ')}`);
  } else {
    const idx = args.indexOf('--restore');
    const dir = args[idx + 1];
    const tIdx = args.indexOf('--target-db');
    const targetDb = tIdx >= 0 ? args[tIdx + 1] : '';
    if (!dir || !targetDb) throw new Error('Usage: node server/src/backup-restore.js --restore <backup-dir> --target-db <db-name>');
    const summary = await restoreIntoDb(path.resolve(dir), targetDb);
    console.log(`RESTORE COMPLETE into ${targetDb}: ${summary.join(', ')}`);
  }
} finally {
  await mongoose.disconnect();
}
