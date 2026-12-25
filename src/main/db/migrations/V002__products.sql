-- ============================================================
-- V002__products.sql  — Product catalog tables
-- ============================================================

CREATE TABLE IF NOT EXISTS categories (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar    TEXT    NOT NULL,
    name_fr    TEXT,
    parent_id  INTEGER REFERENCES categories(id),
    icon       TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active  INTEGER NOT NULL DEFAULT 1,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS brands (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL UNIQUE,
    country    TEXT,
    is_active  INTEGER NOT NULL DEFAULT 1,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS units (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar        TEXT    NOT NULL,
    name_fr        TEXT    NOT NULL,
    symbol         TEXT    NOT NULL,
    is_fractional  INTEGER NOT NULL DEFAULT 0,
    decimal_places INTEGER NOT NULL DEFAULT 0,
    is_active      INTEGER NOT NULL DEFAULT 1,
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS unit_conversions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    from_unit_id INTEGER NOT NULL REFERENCES units(id),
    to_unit_id   INTEGER NOT NULL REFERENCES units(id),
    factor       TEXT    NOT NULL, -- BigDecimal stored as TEXT
    UNIQUE(from_unit_id, to_unit_id)
);

CREATE TABLE IF NOT EXISTS products (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar             TEXT    NOT NULL,
    name_fr             TEXT,
    internal_ref        TEXT    UNIQUE,
    category_id         INTEGER REFERENCES categories(id),
    brand_id            INTEGER REFERENCES brands(id),
    base_unit_id        INTEGER NOT NULL REFERENCES units(id),
    purchase_unit_id    INTEGER REFERENCES units(id),
    description         TEXT,
    specifications      TEXT,                   -- JSON
    purchase_price      TEXT    NOT NULL DEFAULT '0', -- BigDecimal as TEXT (millimes)
    selling_price       TEXT    NOT NULL DEFAULT '0',
    wholesale_price     TEXT    NOT NULL DEFAULT '0',
    min_stock           TEXT    NOT NULL DEFAULT '0',
    tax_rate            TEXT,                   -- NULL = use business default
    image_path          TEXT,
    storage_location    TEXT,
    default_supplier_id INTEGER,
    is_active           INTEGER NOT NULL DEFAULT 1,
    is_weighable        INTEGER NOT NULL DEFAULT 0,
    created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand     ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_ref       ON products(internal_ref);
CREATE INDEX IF NOT EXISTS idx_products_active    ON products(is_active);

CREATE TABLE IF NOT EXISTS product_barcodes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    barcode    TEXT    NOT NULL UNIQUE,
    unit_id    INTEGER REFERENCES units(id),
    is_primary INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_barcodes_code    ON product_barcodes(barcode);
CREATE INDEX IF NOT EXISTS idx_barcodes_product ON product_barcodes(product_id);

CREATE TABLE IF NOT EXISTS price_lists (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar    TEXT    NOT NULL,
    name_fr    TEXT,
    is_default INTEGER NOT NULL DEFAULT 0,
    is_active  INTEGER NOT NULL DEFAULT 1,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_prices (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id    INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    price_list_id INTEGER NOT NULL REFERENCES price_lists(id),
    price         TEXT    NOT NULL, -- BigDecimal as TEXT
    UNIQUE(product_id, price_list_id)
);
