-- ============================================================
-- V006__finance.sql  — Cash sessions, expenses, finance
-- ============================================================

CREATE TABLE IF NOT EXISTS cash_registers (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT    NOT NULL,
    workstation_id  INTEGER REFERENCES workstations(id),
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cash_sessions (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    register_id       INTEGER NOT NULL REFERENCES cash_registers(id),
    cashier_id        INTEGER NOT NULL REFERENCES users(id),
    opening_balance   TEXT    NOT NULL DEFAULT '0',
    expected_closing  TEXT,
    actual_closing    TEXT,
    variance          TEXT,
    variance_reason   TEXT,
    status            TEXT    NOT NULL DEFAULT 'OPEN', -- OPEN, CLOSED
    opened_at         TEXT    NOT NULL DEFAULT (datetime('now')),
    closed_at         TEXT,
    notes             TEXT
);

CREATE INDEX IF NOT EXISTS idx_cash_sessions_status  ON cash_sessions(status);
CREATE INDEX IF NOT EXISTS idx_cash_sessions_cashier ON cash_sessions(cashier_id);

CREATE TABLE IF NOT EXISTS cash_movements (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id      INTEGER REFERENCES cash_sessions(id),
    movement_type   TEXT    NOT NULL, -- SALE_CASH, EXPENSE, WITHDRAWAL, DEPOSIT, OPENING, CLOSING, REFUND
    amount          TEXT    NOT NULL, -- positive = cash in, negative = cash out
    running_balance TEXT    NOT NULL,
    reference_type  TEXT,
    reference_id    INTEGER,
    description     TEXT,
    user_id         INTEGER REFERENCES users(id),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cash_mov_session ON cash_movements(session_id);
CREATE INDEX IF NOT EXISTS idx_cash_mov_date    ON cash_movements(created_at);

CREATE TABLE IF NOT EXISTS expense_categories (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar   TEXT    NOT NULL,
    name_fr   TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS expenses (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_date   TEXT    NOT NULL DEFAULT (date('now')),
    category_id    INTEGER REFERENCES expense_categories(id),
    description    TEXT    NOT NULL,
    amount         TEXT    NOT NULL,
    payment_method TEXT    NOT NULL DEFAULT 'CASH',
    session_id     INTEGER REFERENCES cash_sessions(id),
    reference      TEXT,
    user_id        INTEGER REFERENCES users(id),
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);

CREATE TABLE IF NOT EXISTS backup_history (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    backup_path TEXT    NOT NULL,
    backup_size INTEGER,
    backup_type TEXT    NOT NULL DEFAULT 'MANUAL', -- MANUAL, AUTO, PRE_UPDATE
    status      TEXT    NOT NULL DEFAULT 'SUCCESS',
    notes       TEXT,
    created_by  INTEGER REFERENCES users(id),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
