// backend/db/database.js
// Uses sql.js — pure JavaScript SQLite, no native build tools required.
// Data is kept in memory and flushed to disk on every write.

const path = require("path");
const fs   = require("fs");

const DB_PATH     = process.env.DB_PATH || "./backend/db/dashboard.sqlite";
const resolvedPath = path.resolve(DB_PATH);
const dir         = path.dirname(resolvedPath);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

let db          = null;
let initPromise = null;

async function init() {
  if (db) return;
  const initSqlJs = require("sql.js");
  const SQL = await initSqlJs();

  if (fs.existsSync(resolvedPath)) {
    db = new SQL.Database(fs.readFileSync(resolvedPath));
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS oauth_tokens (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id        TEXT UNIQUE,
      channel_title     TEXT,
      channel_thumbnail TEXT,
      access_token      TEXT,
      refresh_token     TEXT NOT NULL,
      token_type        TEXT DEFAULT 'Bearer',
      expiry_date       INTEGER,
      scope             TEXT,
      created_at        INTEGER DEFAULT (strftime('%s','now')),
      updated_at        INTEGER DEFAULT (strftime('%s','now'))
    );
    CREATE TABLE IF NOT EXISTS upload_history (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id       TEXT UNIQUE,
      title          TEXT,
      description    TEXT,
      privacy_status TEXT,
      youtube_url    TEXT,
      uploaded_at    INTEGER DEFAULT (strftime('%s','now'))
    );
  `);
  persist();
}

function persist() {
  try {
    fs.writeFileSync(resolvedPath, Buffer.from(db.export()));
  } catch (e) {
    console.warn("DB persist warning:", e.message);
  }
}

function dbRun(sql, params = []) {
  db.run(sql, params);
  persist();
}

function dbGet(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const row = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();
  return row;
}

function dbAll(sql, params = []) {
  const stmt = db.prepare(sql);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

// Named-param helper: converts @name placeholders to positional ?
function namedRun(sql, named = {}) {
  const positional = [];
  const converted  = sql.replace(/@(\w+)/g, (_, key) => {
    positional.push(named[key] ?? null);
    return "?";
  });
  dbRun(converted, positional);
}

async function getDb() {
  if (!initPromise) initPromise = init();
  await initPromise;
  return { run: dbRun, get: dbGet, all: dbAll, namedRun, persist };
}

module.exports = { getDb };
