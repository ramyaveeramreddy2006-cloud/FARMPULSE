import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models.js';

const name = String(process.env.NEW_USER_NAME || '').trim();
const email = String(process.env.NEW_USER_EMAIL || '').trim().toLowerCase();
const password = String(process.env.NEW_USER_PASSWORD || '');
const role = String(process.env.NEW_USER_ROLE || '').trim().toLowerCase();
const district = String(process.env.NEW_USER_DISTRICT || 'Hyderabad').trim();
const allowedRoles = ['farmer', 'buyer', 'middleman', 'cold_storage', 'officer', 'admin'];

if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || !allowedRoles.includes(role)) {
  console.error('Usage (PowerShell):');
  console.error('  $env:NEW_USER_NAME="Full Name"; $env:NEW_USER_EMAIL="ops@company.com"; $env:NEW_USER_PASSWORD="StrongPassword12+Chars"; $env:NEW_USER_ROLE="admin"; $env:NEW_USER_DISTRICT="Hyderabad"; node server/src/create-user.js');
  console.error('Allowed roles:', allowedRoles.join(', '));
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && email.endsWith('@farmpulse.in')) {
  console.error('Refusing to create shared @farmpulse.in demo address in production.');
  process.exit(1);
}

const uri = process.env.MONGODB_URI || process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/farmpulse';
await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
try {
  if (await User.findOne({ email })) {
    console.error(`Account already exists: ${email}`);
    process.exitCode = 1;
  } else {
    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role,
      district,
      tokenVersion: 0,
      active: true,
      privacyNoticeVersion: process.env.PRIVACY_NOTICE_VERSION || 'company-provisioned',
      privacyAcceptedAt: new Date()
    });
    console.log(`Created private account: ${user.email} (role=${user.role}, id=${user._id})`);
  }
} finally {
  await mongoose.disconnect();
}
