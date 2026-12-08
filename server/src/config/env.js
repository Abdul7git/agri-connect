const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:8081')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  db: {
    client: (process.env.DB_CLIENT || 'mysql').toLowerCase(),
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'agriconnect_db',
    sqlitePath: process.env.SQLITE_PATH
      ? path.resolve(__dirname, '../..', process.env.SQLITE_PATH)
      : path.resolve(__dirname, '../../database/agriconnect_dev.sqlite'),
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'agriconnect-dev-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  otp: {
    expiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES || 5),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
    devEcho: process.env.OTP_DEV_ECHO !== 'false',
    required: process.env.OTP_REQUIRED === 'true',
  },
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
  uploads: {
    dir: process.env.UPLOAD_DIR
      ? path.resolve(__dirname, '../..', process.env.UPLOAD_DIR)
      : path.resolve(__dirname, '../../uploads'),
    maxImageSizeMb: Number(process.env.MAX_IMAGE_SIZE_MB || 5),
  },
  aiFarming: {
    serviceUrl: (process.env.AI_SERVICE_URL || '').replace(/\/$/, ''),
    confidenceThreshold: Number(process.env.AI_CONFIDENCE_THRESHOLD || 0.65),
    weatherApiUrl: process.env.WEATHER_API_URL || 'https://api.open-meteo.com/v1/forecast',
    openWeatherApiKey: process.env.OPENWEATHER_API_KEY || '',
  },
};
