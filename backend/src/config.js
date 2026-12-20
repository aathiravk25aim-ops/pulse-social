// Central configuration: reads env vars and provides safe local defaults.
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DATA_DIR = path.join(__dirname, '..', 'data');

// In production a JWT_SECRET should be provided. Locally we generate one once and keep it on disk
// so users stay logged in between restarts.
function resolveSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    console.warn('[config] JWT_SECRET is not set - set it in your hosting dashboard!');
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, '.jwt-secret');
  if (!fs.existsSync(file)) fs.writeFileSync(file, require('crypto').randomBytes(48).toString('hex'));
  return fs.readFileSync(file, 'utf8');
}

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  JWT_SECRET: resolveSecret(),
  JWT_EXPIRES_IN: '7d',
  CLIENT_ORIGINS: (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean),
  DATA_DIR,
  PAGE_SIZE: 10,
  MAX_TEXT: 1000,
  MAX_COMMENT: 300,
  MAX_IMAGE_CHARS: 2000000, // ~1.5 MB image as a base64 data URL
};
