const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const db = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/authRoutes');
const masterRoutes = require('./routes/masterRoutes');
const farmerRoutes = require('./routes/farmerRoutes');
const listingRoutes = require('./routes/listingRoutes');
const buyerRoutes = require('./routes/buyerRoutes');
const requirementRoutes = require('./routes/requirementRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiFarmingRoutes = require('./routes/aiFarmingRoutes');
const agriSellerRoutes = require('./routes/agriSellerRoutes');
const agriStoreRoutes = require('./routes/agriStoreRoutes');
const equipmentRentalRoutes = require('./routes/equipmentRentalRoutes');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        return cb(null, true);
      }
      if (
        env.nodeEnv !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        )
      ) {
        return cb(null, true);
      }
      return cb(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}
app.use('/api', apiLimiter);

// Serve uploaded crop & verification media
app.use('/uploads', express.static(env.uploads.dir));
app.use('/crops', express.static(path.resolve(__dirname, '../../client/public/crops')));
app.use('/equipment', express.static(path.resolve(__dirname, '../../client/public/equipment')));

app.get('/api/health', async (_req, res) => {
  try {
    const dbOk = await db.healthCheck();
    res.json({ status: 'ok', service: 'AgriConnect API', dbClient: db.getClientType(), dbOk });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/master', masterRoutes);
app.use('/api/farmers', farmerRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/buyers', buyerRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai-farming', aiFarmingRoutes);
app.use('/api/agri-seller', agriSellerRoutes);
app.use('/api/agri-store', agriStoreRoutes);
app.use('/api/equipment-rental', equipmentRentalRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: true, message: 'Endpoint not found' });
});

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  if (err.name === 'MulterError') {
    return res.status(400).json({
      error: true,
      en: err.message,
      te: 'ఫైల్ అప్‌లోడ్ విఫలమైంది. దయచేసి సరైన చిత్రాన్ని ఎంచుకోండి.',
      message: err.message,
    });
  }
  res.status(err.status || 500).json({
    error: true,
    en: err.message || 'Internal server error',
    te: 'సర్వర్ లోపం జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    message: err.message || 'Internal server error',
  });
});

module.exports = app;
