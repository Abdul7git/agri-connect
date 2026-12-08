const env = require('./config/env');
const db = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await db.healthCheck();
    console.log(`[AgriConnect] Connected to database (${db.getClientType()})`);
    app.listen(env.port, () => {
      console.log(`[AgriConnect] REST API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[AgriConnect] Failed to start server:', err);
    process.exit(1);
  }
}

start();
