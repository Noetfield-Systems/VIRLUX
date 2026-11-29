CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, company TEXT NOT NULL, email TEXT NOT NULL, kind TEXT NOT NULL, corridor TEXT NOT NULL, volume TEXT NOT NULL, consent INTEGER NOT NULL CHECK(consent=1), stage TEXT NOT NULL DEFAULT 'new', createdAt TEXT NOT NULL, updatedAt TEXT);
CREATE INDEX IF NOT EXISTS inquiries_stage ON inquiries(stage,createdAt);
CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS release_checks (id TEXT PRIMARY KEY, source_sha TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS service_orders (id TEXT PRIMARY KEY, leadId TEXT NOT NULL REFERENCES inquiries(id), offerId TEXT NOT NULL, amountMinor INTEGER NOT NULL CHECK(amountMinor>0), currency TEXT NOT NULL CHECK(currency='CAD'), stage TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL, agreementRef TEXT, deliveryRef TEXT, receiptRef TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS service_orders_lead ON service_orders(leadId);
