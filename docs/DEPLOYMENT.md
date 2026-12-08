# AgriConnect Installation & Deployment Guide

## 1. Prerequisites
- **Node.js** >= 20.x (`v24.13.0` verified)
- **MySQL 8.0+** (recommended for staging/production)
- **Android Studio / Expo EAS CLI** (for Android APK/AAB builds)
- **Google Maps API Key** (Maps JavaScript API, Maps Embed API, Maps SDK for Android, Geocoding API)
- **Firebase Project** (for Firebase Cloud Messaging push notifications)

---

## 2. Database Setup (MySQL)

1. Copy environment configuration:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Update `backend/.env` for MySQL:
   ```env
   NODE_ENV=production
   DB_CLIENT=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=agriconnect_user
   DB_PASSWORD=strong_password_here
   DB_NAME=agriconnect_db
   JWT_SECRET=generate-64-char-random-hex
   OTP_DEV_ECHO=false
   ```
3. Run schema migration and production master data seed (Guntur, Krishna, Bapatla districts, mandals, villages, crops, varieties, units, quality grades, and role permissions):
   ```bash
   npm run migrate
   ```
4. *(Development Only)* Load sample farmers, buyers, listings, and requirements:
   ```bash
   npm run seed
   ```
   > **Note:** `seed_dev.js` refuses to run when `NODE_ENV=production`.

*(Local testing without MySQL)*: Set `DB_CLIENT=sqlite` in `backend/.env` to use Node's built-in `node:sqlite` mirror schema during offline development.

---

## 3. Running Backend & Web Frontend

### Backend API (`server/`)
```bash
npm --prefix server install
npm run dev:server
# Runs on http://localhost:5000
```

### Web Application (`client/`)
```bash
npm --prefix client install
# Optional: set VITE_GOOGLE_MAPS_API_KEY in client/.env
npm run dev:client
# Runs on http://localhost:5173
```

### Production Build for Web
```bash
npm run build:client
# Serve client/dist behind Nginx / Cloudflare / Caddy and reverse-proxy /api and /uploads to Node.js server:5000
```

---

## 4. Mobile App (React Native / Expo Android-first)

1. Install mobile dependencies:
   ```bash
   cd app
   npm install
   ```
2. Configure `app/app.json`:
   - Replace `YOUR_ANDROID_GOOGLE_MAPS_API_KEY` with your Android Maps SDK key.
   - Place your Firebase `google-services.json` inside `app/`.
3. Point to your backend API (e.g., local LAN IP for physical phone or production HTTPS URL):
   ```bash
   set EXPO_PUBLIC_API_URL=http://YOUR_SERVER_IP:5000/api
   npx expo start --android
   ```
4. Build Android APK / Play Store AAB with EAS:
   ```bash
   npx eas build --platform android --profile production
   ```

---

## 5. Production Security Checklist
- Set `OTP_DEV_ECHO=false` and integrate an Indian DLT-registered SMS provider (MSG91 / Kaleyra / AWS SNS) in `backend/src/routes/authRoutes.js`.
- Use HTTPS (TLS) in front of the Express API and configure `CORS_ORIGIN` to exact production domains.
- Store uploaded crop photos and KYC documents on private object storage (AWS S3 / GCS) with signed URLs for verification documents.
- Configure `FIREBASE_SERVICE_ACCOUNT_PATH` in `backend/.env` for live Android FCM push notifications.
