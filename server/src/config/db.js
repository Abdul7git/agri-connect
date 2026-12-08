const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('./env');

let mysqlPool = null;
let sqliteDb = null;

function getClientType() {
  return env.db.client;
}

function getMysqlPool() {
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: 15,
      queueLimit: 0,
      timezone: '+00:00',
      charset: 'utf8mb4',
    });
  }
  return mysqlPool;
}

function getSqliteDb() {
  if (!sqliteDb) {
    const { DatabaseSync } = require('node:sqlite');
    const dir = path.dirname(env.db.sqlitePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    sqliteDb = new DatabaseSync(env.db.sqlitePath);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
  }
  return sqliteDb;
}

function normalizeSqliteParams(params) {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (p instanceof Date) return p.toISOString().slice(0, 19).replace('T', ' ');
    return p;
  });
}

async function query(sql, params = []) {
  if (getClientType() === 'sqlite') {
    const db = getSqliteDb();
    const stmt = db.prepare(sql);
    const trimmed = sql.trim().toUpperCase();
    const safeParams = normalizeSqliteParams(params);
    if (trimmed.startsWith('SELECT') || trimmed.startsWith('WITH') || trimmed.startsWith('PRAGMA')) {
      const rows = stmt.all(...safeParams);
      return [rows, []];
    }
    const info = stmt.run(...safeParams);
    return [{ insertId: Number(info.lastInsertRowid || 0), affectedRows: Number(info.changes || 0) }, []];
  }
  const pool = getMysqlPool();
  return pool.query(sql, params);
}

async function execute(sql, params = []) {
  return query(sql, params);
}

async function transaction(fn) {
  if (getClientType() === 'sqlite') {
    const db = getSqliteDb();
    db.exec('BEGIN IMMEDIATE');
    try {
      const conn = {
        query: (sql, params = []) => query(sql, params),
        execute: (sql, params = []) => execute(sql, params),
      };
      const result = await fn(conn);
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const pool = getMysqlPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function healthCheck() {
  const [rows] = await query('SELECT 1 AS ok');
  return Array.isArray(rows) ? rows[0]?.ok === 1 : true;
}

async function closeDb() {
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}

module.exports = {
  getClientType,
  query,
  execute,
  transaction,
  healthCheck,
  closeDb,
  getSqliteDb,
};
