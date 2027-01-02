import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(rootDir, 'server/.env') });

const has = k => Boolean(process.env[k] && !/replace|insert|placeholder|example\./i.test(process.env[k]));

const checks = [
  { group: 'Core (₹0 Free)', key: 'MONGODB_URI', hint: 'MongoDB Atlas M0 Free or local mongodb://127.0.0.1:27017/farmpulse' },
  { group: 'Core (₹0 Free)', key: 'JWT_SECRET', hint: 'Random string >= 32 chars' },
  { group: 'Core (₹0 Free)', key: 'CLIENT_ORIGIN', hint: 'Frontend URL (e.g. https://farmpulse-web.onrender.com)' },
  { group: 'Core (₹0 Free)', key: 'IOT_INGEST_TOKEN', hint: 'Random secret shared with ESP32/ESP8266' },

  { group: 'Project / Support Info (Free)', key: 'COMPANY_NAME', hint: 'Your project/team name' },
  { group: 'Project / Support Info (Free)', key: 'SUPPORT_EMAIL', hint: 'Your Gmail / support email' },

  { group: 'Free Messaging & Alerts (No Paid SMS)', key: 'SMTP_HOST', hint: 'smtp.gmail.com (free email OTP & alerts)' },
  { group: 'Free Messaging & Alerts (No Paid SMS)', key: 'SMTP_USER', hint: 'yourname@gmail.com' },
  { group: 'Free Messaging & Alerts (No Paid SMS)', key: 'SMTP_PASSWORD', hint: '16-char Gmail App Password' },
  { group: 'Free Messaging & Alerts (No Paid SMS)', key: 'SMTP_FROM', hint: 'FarmPulse <yourname@gmail.com>' },
  { group: 'Free Messaging & Alerts (No Paid SMS)', key: 'FCM_SERVER_KEY', hint: 'Firebase Cloud Messaging (free push notifications)' },
  { group: 'Free Messaging & Alerts (No Paid SMS)', key: 'TELEGRAM_BOT_TOKEN', hint: 'Optional: 100% free Telegram bot via @BotFather' },

  { group: 'AI & Live Data API Keys (Free Tiers)', key: 'GEMINI_API_KEY', hint: 'Google AI Studio free tier (https://aistudio.google.com)' },
  { group: 'AI & Live Data API Keys (Free Tiers)', key: 'ANTHROPIC_API_KEY', hint: 'Optional Claude API key (https://console.anthropic.com)' },
  { group: 'AI & Live Data API Keys (Free Tiers)', key: 'DATA_GOV_API_KEY', hint: 'data.gov.in free Agmarknet mandi API key' }
];

console.log('\n=== FarmPulse ₹0 Free Stack Environment Check ===');
console.log('    (Paid payments & paid SMS removed — using Free Order Agreement, COD, Gmail SMTP & FCM Push)');
let lastGroup = '';
for (const c of checks) {
  if (c.group !== lastGroup) {
    console.log(`\n[${c.group}]`);
    lastGroup = c.group;
  }
  const ok = has(c.key);
  console.log(`  ${ok ? 'OK  ' : 'MISS'}  ${c.key.padEnd(22)} ${ok ? '(configured)' : '→ ' + c.hint}`);
}

console.log('\n[Static Legal / Security Files]');
for (const rel of ['client/public/privacy.html', 'client/public/support.html', 'client/public/delete-account.html', 'client/public/security.txt']) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) continue;
  const hasPlaceholder = /\[Insert|\[Replace|\[company-|replace-with/i.test(fs.readFileSync(full, 'utf8'));
  console.log(`  ${hasPlaceholder ? 'MISS' : 'OK  '}  ${rel} ${hasPlaceholder ? '→ replace [Insert/Replace] placeholder' : '(clean)'}`);
}
console.log('');
