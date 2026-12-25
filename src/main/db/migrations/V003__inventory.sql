-- ============================================================
-- V003__inventory.sql  — Warehouses and stock
-- ============================================================

CREATE TABLE IF NOT EXISTS warehouses (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar    TEXT    NOT NULL,
    name_fr    TEXT,
    address    TEXT,
    is_default INTEGER NOT NULL DEFAULT 0,
    is_active  INTEGER NOT NULL DEFAULT 1,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id   INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
    quantity     TEXT    NOT NULL DEFAULT '0', -- BigDecimal as TEXT
    avg_cost     TEXT    NOT NULL DEFAULT '0', -- BigDecimal as TEXT (weighted average)
    last_updated TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE(product_id, warehouse_id)
);

CREATE INDEX IF NOT EXISTS idx_stock_product   ON stock(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_warehouse ON stock(warehouse_id);

CREATE TABLE IF NOT EXISTS stock_movements (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    movement_type   TEXT    NOT NULL, -- SALE, PURCHASE, RETURN_IN, RETURN_OUT, ADJUSTMENT, STOCKTAKE, TRANSFER
    product_id      INTEGER NOT NULL REFERENCES products(id),
    warehouse_id    INTEGER NOT NULL REFERENCES warehouses(id),
    unit_id         INTEGER NOT NULL REFERENCES units(id),
    quantity        TEXT    NOT NULL, -- positive = IN, negative = OUT
    quantity_before TEXT    NOT NULL,
    quantity_after  TEXT    NOT NULL,
    unit_cost       TEXT    NOT NULL DEFAULT '0',
    total_cost      TEXT    NOT NULL DEFAULT '0',
    reference_type  TEXT,             -- SALE, PURCHASE, etc.
    reference_id    INTEGER,
    notes           TEXT,
    user_id         INTEGER REFERENCES users(id),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stock_mov_product ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_mov_ref     ON stock_movements(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_stock_mov_date    ON stock_movements(created_at);
