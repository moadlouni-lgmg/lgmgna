CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  received TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  workflow TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload))
);
CREATE INDEX IF NOT EXISTS requests_received ON requests(received);
