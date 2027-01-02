import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { User, Upload, SmsAlert, AuditEvent } from './models.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../uploads');
const apply = process.argv.includes('--apply');
const retentionDays = Math.max(1, Number(process.env.DATA_RETENTION_DAYS) || 365);
const alertDays = Math.max(1, Number(process.env.RETENTION_PURGE_DAYS_ALERTS) || 90);
const uploadDays = Math.max(1, Number(process.env.RETENTION_PURGE_DAYS_UPLOADS) || retentionDays);

const now = Date.now();
const alertCutoff = new Date(now - alertDays * 86400_000);
const uploadCutoff = new Date(now - uploadDays * 86400_000);
const LOCAL_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/farmpulse';
const uri = process.env.MONGODB_URI || LOCAL_URI;

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
} catch (err) {
  if (process.env.NODE_ENV === 'production') throw err;
  await mongoose.connect(LOCAL_URI, { serverSelectionTimeoutMS: 4000 });
}

try {
  const expiredTokensCount = await User.countDocuments({ passwordResetExpiresAt: { $lt: new Date() } });
  const staleAlertsCount = await SmsAlert.countDocuments({ createdAt: { $lt: alertCutoff } });
  const staleUploads = await Upload.find({ createdAt: { $lt: uploadCutoff } }).select('filename').lean();

  console.log(JSON.stringify({
    mode: apply ? 'APPLY' : 'DRY_RUN',
    retentionDays,
    alertDays,
    uploadDays,
    expiredResetTokens: expiredTokensCount,
    staleDemoAlerts: staleAlertsCount,
    staleUploads: staleUploads.length
  }, null, 2));

  if (apply) {
    await User.updateMany(
      { passwordResetExpiresAt: { $lt: new Date() } },
      { $unset: { passwordResetTokenHash: '', passwordResetExpiresAt: '' } }
    );
    await SmsAlert.deleteMany({ createdAt: { $lt: alertCutoff } });
    for (const u of staleUploads) {
      await fs.unlink(path.join(uploadDir, path.basename(u.filename))).catch(() => {});
    }
    if (staleUploads.length) {
      await Upload.deleteMany({ _id: { $in: staleUploads.map(u => u._id) } });
    }
    await AuditEvent.create({
      action: 'retention-purge',
      actorRole: 'system',
      targetType: 'database',
      outcome: 'ok',
      note: `tokens=${expiredTokensCount}, alerts=${staleAlertsCount}, uploads=${staleUploads.length}`
    });
    console.log('Retention purge applied.');
  } else {
    console.log('Dry run only. Re-run with --apply to delete expired records.');
  }
} finally {
  await mongoose.disconnect();
}
