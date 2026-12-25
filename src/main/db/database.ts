/**
 * =========================================================================
 * QuincailleriePro — Embedded SQLite Database Service (node:sqlite)
 * =========================================================================
 * Uses official native `node:sqlite` DatabaseSync built into Node.js 22+/Electron 34+
 * No native C++ compilation required. 100% Offline-First.
 */
import { DatabaseSync } from 'node:sqlite';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

let dbInstance: DatabaseSync | null = null;
let dbFilePath: string = '';

export function getDbPath(): string {
  if (dbFilePath) return dbFilePath;
  const programData = process.env.ProgramData || 'C:\\ProgramData';
  const targetDir = path.join(programData, 'QuincailleriePro', 'data');
  if (!fs.existsSync(targetDir)) {
    try {
      fs.mkdirSync(targetDir, { recursive: true });
    } catch {
      // Fallback to local user home
      const userDir = path.join(os.homedir(), '.quincailleriepro', 'data');
      fs.mkdirSync(userDir, { recursive: true });
      dbFilePath = path.join(userDir, 'quincaillerie_pro.db');
      return dbFilePath;
    }
  }
  dbFilePath = path.join(targetDir, 'quincaillerie_pro.db');
  return dbFilePath;
}

export function initDatabase(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath = getDbPath();
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  dbInstance = new DatabaseSync(dbPath);

  // Performance and integrity PRAGMAs
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  dbInstance.exec('PRAGMA busy_timeout = 10000;');
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  dbInstance.exec('PRAGMA synchronous = NORMAL;');

  runMigrations(dbInstance);
  return dbInstance;
}

export function getDatabase(): DatabaseSync {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function runMigrations(db: DatabaseSync): void {
  // Ensure schema_migrations exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const appliedRows = db.prepare('SELECT version FROM schema_migrations').all() as Array<{ version: string }>;
  const appliedSet = new Set(appliedRows.map((r) => r.version));

  // Migration scripts directory
  const possiblePaths = [
    path.join(__dirname, 'migrations'),
    path.join(__dirname, '..', '..', 'src', 'main', 'db', 'migrations'),
    path.join(process.cwd(), 'src', 'main', 'db', 'migrations'),
  ];

  let migrationsDir = '';
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      migrationsDir = p;
      break;
    }
  }

  if (!migrationsDir) {
    console.warn('[DB] Migrations directory not found, using embedded baseline.');
    return;
  }

  const files = fs.readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const version = file.split('__')[0];
    if (appliedSet.has(version)) {
      continue;
    }

    const sqlPath = path.join(migrationsDir, file);
    const sqlContent = fs.readFileSync(sqlPath, 'utf-8');

    try {
      db.exec(sqlContent);
      const stmt = db.prepare('INSERT INTO schema_migrations (version) VALUES (?)');
      stmt.run(version);
      console.log(`[DB] Applied migration: ${file}`);
    } catch (err) {
      console.error(`[DB] Error applying migration ${file}:`, err);
      throw err;
    }
  }
}
