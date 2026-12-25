-- Finance ledger used by the authenticated admin panel.
-- Safe for existing databases: creates the table only when absent.
CREATE TABLE IF NOT EXISTS finance_entries (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
  amount REAL NOT NULL CHECK (amount >= 0),
  note TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS finance_entries_created_at
ON finance_entries(created_at);
