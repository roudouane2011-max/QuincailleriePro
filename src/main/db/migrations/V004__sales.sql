-- ============================================================
-- V004__sales.sql  — Sales and customers
-- ============================================================

CREATE TABLE IF NOT EXISTS customers (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT    NOT NULL,
    phone            TEXT,
    address          TEXT,
    rc               TEXT,
    nif              TEXT,
    credit_limit     TEXT    NOT NULL DEFAULT '0', -- BigDecimal
    balance          TEXT    NOT NULL DEFAULT '0', -- BigDecimal (positive = customer owes us)
    total_purchases  TEXT    NOT NULL DEFAULT '0',
    total_payments   TEXT    NOT NULL DEFAULT '0',
    is_active        INTEGER NOT NULL DEFAULT 1,
    notes            TEXT,
    created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_ledger (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id     INTEGER NOT NULL REFERENCES customers(id),
    entry_type      TEXT    NOT NULL, -- SALE, PAYMENT, CREDIT_NOTE, ADJUSTMENT
    amount          TEXT    NOT NULL, -- positive = debit (customer owes), negative = credit
    running_balance TEXT    NOT NULL,
    reference_type  TEXT,
    reference_id    INTEGER,
    reference_number TEXT,
    notes           TEXT,
    user_id         INTEGER REFERENCES users(id),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cust_ledger_customer ON customer_ledger(customer_id);

CREATE TABLE IF NOT EXISTS invoice_sequences (
    prefix      TEXT    PRIMARY KEY,
    last_number INTEGER NOT NULL DEFAULT 0,
    year        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number          TEXT    NOT NULL UNIQUE,
    sale_date               TEXT    NOT NULL DEFAULT (datetime('now')),
    customer_id             INTEGER REFERENCES customers(id),
    customer_name_snapshot  TEXT,
    status                  TEXT    NOT NULL DEFAULT 'DRAFT', -- DRAFT, CONFIRMED, PAID, PARTIAL, CANCELLED
    subtotal                TEXT    NOT NULL DEFAULT '0',
    discount_amount         TEXT    NOT NULL DEFAULT '0',
    discount_percent        TEXT    NOT NULL DEFAULT '0',
    tax_amount              TEXT    NOT NULL DEFAULT '0',
    total_amount            TEXT    NOT NULL DEFAULT '0',
    amount_paid             TEXT    NOT NULL DEFAULT '0',
    amount_due              TEXT    NOT NULL DEFAULT '0',
    notes                   TEXT,
    cashier_id              INTEGER REFERENCES users(id),
    workstation_id          INTEGER REFERENCES workstations(id),
    idempotency_key         TEXT    UNIQUE,
    created_at              TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at              TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sales_date     ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_status   ON sales(status);
CREATE INDEX IF NOT EXISTS idx_sales_invoice  ON sales(invoice_number);

CREATE TABLE IF NOT EXISTS sale_lines (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id                INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id             INTEGER NOT NULL REFERENCES products(id),
    product_name_snapshot  TEXT    NOT NULL,
    barcode_snapshot       TEXT,
    unit_id                INTEGER NOT NULL REFERENCES units(id),
    quantity               TEXT    NOT NULL,
    unit_price             TEXT    NOT NULL,
    cost_price             TEXT    NOT NULL DEFAULT '0',
    discount_percent       TEXT    NOT NULL DEFAULT '0',
    discount_amount        TEXT    NOT NULL DEFAULT '0',
    tax_rate               TEXT    NOT NULL DEFAULT '0',
    tax_amount             TEXT    NOT NULL DEFAULT '0',
    line_total             TEXT    NOT NULL,
    sort_order             INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_sale_lines_sale ON sale_lines(sale_id);

CREATE TABLE IF NOT EXISTS sale_payments (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id        INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    payment_method TEXT    NOT NULL, -- CASH, CIB, VIREMENT, CHEQUE, CCP, CREDIT
    amount         TEXT    NOT NULL,
    reference      TEXT,
    notes          TEXT,
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sales_returns (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    return_number    TEXT    NOT NULL UNIQUE,
    original_sale_id INTEGER REFERENCES sales(id),
    return_date      TEXT    NOT NULL DEFAULT (datetime('now')),
    customer_id      INTEGER REFERENCES customers(id),
    reason           TEXT,
    total_amount     TEXT    NOT NULL DEFAULT '0',
    refund_method    TEXT,
    status           TEXT    NOT NULL DEFAULT 'PENDING',
    user_id          INTEGER REFERENCES users(id),
    created_at       TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sales_return_lines (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    return_id             INTEGER NOT NULL REFERENCES sales_returns(id) ON DELETE CASCADE,
    product_id            INTEGER NOT NULL REFERENCES products(id),
    product_name_snapshot TEXT,
    unit_id               INTEGER REFERENCES units(id),
    quantity              TEXT    NOT NULL,
    unit_price            TEXT    NOT NULL,
    line_total            TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS parked_sales (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    park_name   TEXT,
    customer_id INTEGER REFERENCES customers(id),
    cart_json   TEXT    NOT NULL, -- JSON serialized cart
    cashier_id  INTEGER REFERENCES users(id),
    parked_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    is_active   INTEGER NOT NULL DEFAULT 1
);
