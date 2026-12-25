-- ============================================================
-- V001__init_core.sql  — Core system tables
-- QuincailleriePro 2026 — SQLite
-- ============================================================

CREATE TABLE IF NOT EXISTS schema_migrations (
    version    TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS business_profile (
    id                     INTEGER PRIMARY KEY CHECK (id = 1),
    name_ar                TEXT    NOT NULL DEFAULT 'مخزن القطع والمواد',
    name_fr                TEXT    NOT NULL DEFAULT 'Quincaillerie Pro',
    address                TEXT,
    phone                  TEXT,
    email                  TEXT,
    rc                     TEXT,
    nif                    TEXT,
    nis                    TEXT,
    ai                     TEXT,
    tax_rate               INTEGER NOT NULL DEFAULT 1900, -- 19% stored as basis-points (19.00% × 100)
    currency_code          TEXT    NOT NULL DEFAULT 'DZD',
    logo_path              TEXT,
    stamp_path             TEXT,
    invoice_prefix_sale    TEXT    NOT NULL DEFAULT 'FAC',
    invoice_prefix_purchase TEXT   NOT NULL DEFAULT 'ACH',
    invoice_prefix_proforma TEXT   NOT NULL DEFAULT 'PRO',
    footer_text            TEXT,
    thermal_printer_name   TEXT,
    a4_printer_name        TEXT,
    receipt_width_mm       INTEGER NOT NULL DEFAULT 80,
    updated_at             TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE,
    display_name  TEXT    NOT NULL,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'CASHIER',
    is_active     INTEGER NOT NULL DEFAULT 1,
    last_login    TEXT,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_permissions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission TEXT    NOT NULL,
    granted    INTEGER NOT NULL DEFAULT 1,
    UNIQUE(user_id, permission)
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id),
    username    TEXT,
    action      TEXT NOT NULL,
    entity_type TEXT,
    entity_id   TEXT,
    old_value   TEXT,
    new_value   TEXT,
    ip_address  TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_settings (
    key        TEXT PRIMARY KEY,
    value      TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workstations (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    location   TEXT,
    is_active  INTEGER NOT NULL DEFAULT 1,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notification_log (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT    NOT NULL,
    message    TEXT    NOT NULL,
    is_read    INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
