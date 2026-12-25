-- ============================================================
-- V005__purchases.sql  — Purchases and suppliers
-- ============================================================

CREATE TABLE IF NOT EXISTS suppliers (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT    NOT NULL,
    phone            TEXT,
    address          TEXT,
    rc               TEXT,
    nif              TEXT,
    contact_person   TEXT,
    balance          TEXT    NOT NULL DEFAULT '0', -- positive = we owe them
    total_purchases  TEXT    NOT NULL DEFAULT '0',
    total_payments   TEXT    NOT NULL DEFAULT '0',
    is_active        INTEGER NOT NULL DEFAULT 1,
    notes            TEXT,
    created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS supplier_ledger (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id     INTEGER NOT NULL REFERENCES suppliers(id),
    entry_type      TEXT    NOT NULL, -- PURCHASE, PAYMENT, CREDIT_NOTE, ADJUSTMENT
    amount          TEXT    NOT NULL,
    running_balance TEXT    NOT NULL,
    reference_type  TEXT,
    reference_id    INTEGER,
    reference_number TEXT,
    notes           TEXT,
    user_id         INTEGER REFERENCES users(id),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_supp_ledger_supplier ON supplier_ledger(supplier_id);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number            TEXT    NOT NULL UNIQUE,
    order_date              TEXT    NOT NULL DEFAULT (datetime('now')),
    supplier_id             INTEGER NOT NULL REFERENCES suppliers(id),
    supplier_name_snapshot  TEXT,
    status                  TEXT    NOT NULL DEFAULT 'DRAFT', -- DRAFT, SENT, PARTIAL, RECEIVED, CANCELLED
    subtotal                TEXT    NOT NULL DEFAULT '0',
    discount_amount         TEXT    NOT NULL DEFAULT '0',
    tax_amount              TEXT    NOT NULL DEFAULT '0',
    shipping_cost           TEXT    NOT NULL DEFAULT '0',
    total_amount            TEXT    NOT NULL DEFAULT '0',
    amount_paid             TEXT    NOT NULL DEFAULT '0',
    amount_due              TEXT    NOT NULL DEFAULT '0',
    expected_date           TEXT,
    notes                   TEXT,
    user_id                 INTEGER REFERENCES users(id),
    created_at              TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at              TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS purchase_order_lines (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id              INTEGER NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id            INTEGER NOT NULL REFERENCES products(id),
    product_name_snapshot TEXT,
    unit_id               INTEGER NOT NULL REFERENCES units(id),
    quantity              TEXT    NOT NULL,
    unit_price            TEXT    NOT NULL,
    discount_percent      TEXT    NOT NULL DEFAULT '0',
    tax_rate              TEXT    NOT NULL DEFAULT '0',
    line_total            TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS purchase_receipts (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt_number TEXT    NOT NULL UNIQUE,
    order_id       INTEGER REFERENCES purchase_orders(id),
    receipt_date   TEXT    NOT NULL DEFAULT (datetime('now')),
    supplier_id    INTEGER NOT NULL REFERENCES suppliers(id),
    warehouse_id   INTEGER NOT NULL REFERENCES warehouses(id),
    total_amount   TEXT    NOT NULL DEFAULT '0',
    notes          TEXT,
    user_id        INTEGER REFERENCES users(id),
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS purchase_receipt_lines (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt_id  INTEGER NOT NULL REFERENCES purchase_receipts(id) ON DELETE CASCADE,
    product_id  INTEGER NOT NULL REFERENCES products(id),
    unit_id     INTEGER NOT NULL REFERENCES units(id),
    quantity    TEXT    NOT NULL,
    unit_cost   TEXT    NOT NULL,
    line_total  TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS supplier_payments (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_number TEXT    NOT NULL UNIQUE,
    supplier_id    INTEGER NOT NULL REFERENCES suppliers(id),
    order_id       INTEGER REFERENCES purchase_orders(id),
    payment_date   TEXT    NOT NULL DEFAULT (datetime('now')),
    payment_method TEXT    NOT NULL,
    amount         TEXT    NOT NULL,
    reference      TEXT,
    notes          TEXT,
    user_id        INTEGER REFERENCES users(id),
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);
