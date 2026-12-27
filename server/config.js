const dotenv = require('dotenv');
dotenv.config();

const rawOrigin = process.env.CLIENT_ORIGIN || '*';
const corsOrigins =
  rawOrigin === '*'
    ? '*'
    : rawOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);

module.exports = {
  PORT: Number(process.env.PORT) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CORS_ORIGINS: corsOrigins,
  DEMO_PASSWORD: process.env.DEMO_PASSWORD || 'ZoomLite2026!',
  ICE_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};
