const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');
const db = require('../src/config/db');
const { seedMasterData } = require('./seed_master');

async function runMigrations({ withMasterSeed = true } = {}) {
  const client = db.getClientType();
  console.log(`[AgriConnect] Running migrations using DB_CLIENT=${client}...`);

  if (client === 'sqlite') {
    const schemaFiles = [
      '001_initial_schema_sqlite.sql',
      '002_ai_farming_assistant_sqlite.sql',
      '003_agri_input_seller_sqlite.sql',
      '004_equipment_rental_sqlite.sql',
    ];
    const sqlite = db.getSqliteDb();

    // Safely extend existing SQLite usr_user_mst CHECK constraint if upgrading an existing DB without AGRI_SELLER
    const userTableRow = sqlite
      .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'usr_user_mst'`)
      .get();
    if (userTableRow && !userTableRow.sql.includes('AGRI_SELLER')) {
      sqlite.exec(`
        PRAGMA foreign_keys = OFF;
        BEGIN;
        CREATE TABLE usr_user_mst_new (
          user_id INTEGER PRIMARY KEY AUTOINCREMENT,
          mobile_number TEXT NOT NULL UNIQUE,
          country_code TEXT NOT NULL DEFAULT '+91',
          full_name TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('FARMER', 'BUYER', 'AGRI_SELLER', 'FIELD_COORDINATOR', 'ADMIN')),
          password_hash TEXT NULL,
          preferred_language TEXT NOT NULL DEFAULT 'te' CHECK (preferred_language IN ('te', 'en')),
          profile_photo_url TEXT NULL,
          verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED')),
          account_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (account_status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
          assigned_district_id INTEGER NULL REFERENCES mst_district(district_id),
          last_login_at TEXT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO usr_user_mst_new SELECT * FROM usr_user_mst;
        DROP TABLE usr_user_mst;
        ALTER TABLE usr_user_mst_new RENAME TO usr_user_mst;
        COMMIT;
        PRAGMA foreign_keys = ON;
      `);
      console.log('[AgriConnect] Extended SQLite usr_user_mst role check to include AGRI_SELLER.');
    }

    for (const file of schemaFiles) {
      const schemaPath = path.join(__dirname, 'migrations', file);
      if (fs.existsSync(schemaPath)) {
        const sql = fs.readFileSync(schemaPath, 'utf8');
        sqlite.exec(sql);
      }
    }

    // Safely extend existing SQLite farmer_product_listing_t with livestock detail columns
    const listingCols = sqlite.prepare(`PRAGMA table_info(farmer_product_listing_t)`).all().map((c) => c.name);
    const extraListingCols = [
      ['milk_capacity_liters', 'REAL NULL'],
      ['pregnancy_months', 'INTEGER NULL'],
      ['calving_number', 'INTEGER NULL'],
      ['purpose_of_sale', 'TEXT NULL'],
      ['animal_age', 'REAL NULL'],
      ['animal_age_unit', 'TEXT NULL'],
      ['animal_gender', 'TEXT NULL'],
      ['price_negotiable', 'INTEGER NOT NULL DEFAULT 0'],
      ['vaccination_status', 'TEXT NULL'],
      ['health_notes', 'TEXT NULL'],
      ['video_url', 'TEXT NULL'],
    ];
    for (const [colName, colDef] of extraListingCols) {
      if (!listingCols.includes(colName)) {
        sqlite.exec(`ALTER TABLE farmer_product_listing_t ADD COLUMN ${colName} ${colDef};`);
      }
    }
    console.log('[AgriConnect] SQLite schemas applied successfully.');
  } else {
    const schemaFiles = ['001_initial_schema.sql', '002_ai_farming_assistant.sql', '003_agri_input_seller.sql', '004_equipment_rental.sql'];
    const connection = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      multipleStatements: true,
      charset: 'utf8mb4',
    });
    const dbName = /^[a-zA-Z0-9_]+$/.test(env.db.database) ? env.db.database : 'agri_connect';
    try {
      for (const file of schemaFiles) {
        const schemaPath = path.join(__dirname, 'migrations', file);
        if (fs.existsSync(schemaPath)) {
          const rawSql = fs.readFileSync(schemaPath, 'utf8');
          const sql = rawSql.replace(/\bagriconnect_db\b/g, dbName);
          await connection.query(sql);
        }
      }
      console.log(`[AgriConnect] MySQL schemas applied successfully to database "${dbName}".`);
    } finally {
      await connection.end();
    }
  }

  if (withMasterSeed) {
    await seedMasterData();
    const { seedAiMasterData } = require('./seed_ai_master');
    await seedAiMasterData();
    const { seedAgriStoreMaster } = require('./seed_agri_store');
    await seedAgriStoreMaster();
    const { seedEquipmentRental } = require('./seed_equipment_rental');
    await seedEquipmentRental();
  }
}

if (require.main === module) {
  runMigrations({ withMasterSeed: true })
    .then(async () => {
      await db.closeDb();
      console.log('[AgriConnect] Migration complete.');
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[AgriConnect] Migration failed:', err);
      await db.closeDb();
      process.exit(1);
    });
}

module.exports = { runMigrations };
