const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'crm.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    map_url TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    service_date TEXT NOT NULL,
    service_time TEXT,
    price REAL NOT NULL DEFAULT 0,
    profit_pct REAL NOT NULL DEFAULT 50,
    paid INTEGER NOT NULL DEFAULT 0,
    paid_at TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    origin_address TEXT,
    destination_address TEXT,
    operator_quote_notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_services_client ON services(client_id);
  CREATE INDEX IF NOT EXISTS idx_services_date ON services(service_date);
  CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);

  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prospect_name TEXT NOT NULL,
    work_requested TEXT,
    amount REAL NOT NULL DEFAULT 0,
    quote_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_quotes_date ON quotes(quote_date);

  CREATE TABLE IF NOT EXISTS service_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('before','after')),
    filename TEXT NOT NULL,
    original_name TEXT,
    size INTEGER,
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_photos_service ON service_photos(service_id);

  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    role TEXT,
    notes TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS costs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cost_date TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    amount REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_costs_date ON costs(cost_date);
`);

// Migraciones idempotentes para bases ya existentes
const clientColumns = db.prepare('PRAGMA table_info(clients)').all().map(r => r.name);
if (!clientColumns.includes('map_url')) {
  db.exec('ALTER TABLE clients ADD COLUMN map_url TEXT');
}

const serviceColumns = db.prepare('PRAGMA table_info(services)').all().map(r => r.name);
if (!serviceColumns.includes('service_time')) {
  db.exec('ALTER TABLE services ADD COLUMN service_time TEXT');
}
if (!serviceColumns.includes('completed')) {
  db.exec('ALTER TABLE services ADD COLUMN completed INTEGER NOT NULL DEFAULT 0');
}
if (!serviceColumns.includes('completed_at')) {
  db.exec('ALTER TABLE services ADD COLUMN completed_at TEXT');
}
if (!serviceColumns.includes('employee_id')) {
  db.exec('ALTER TABLE services ADD COLUMN employee_id INTEGER');
}
if (!serviceColumns.includes('profit_pct')) {
  db.exec('ALTER TABLE services ADD COLUMN profit_pct REAL NOT NULL DEFAULT 50');
}
if (!serviceColumns.includes('origin_address')) {
  db.exec('ALTER TABLE services ADD COLUMN origin_address TEXT');
}
if (!serviceColumns.includes('destination_address')) {
  db.exec('ALTER TABLE services ADD COLUMN destination_address TEXT');
}
if (!serviceColumns.includes('operator_quote_notes')) {
  db.exec('ALTER TABLE services ADD COLUMN operator_quote_notes TEXT');
}

const quoteColumns = db.prepare('PRAGMA table_info(quotes)').all().map(r => r.name);
if (!quoteColumns.includes('status')) {
  db.exec("ALTER TABLE quotes ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'");
}

const UPLOADS_DIR = path.join(dbDir, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

module.exports = db;
module.exports.UPLOADS_DIR = UPLOADS_DIR;
