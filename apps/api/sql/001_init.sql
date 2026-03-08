CREATE TABLE IF NOT EXISTS urls (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code CHAR(5) UNIQUE,
  long_url TEXT NOT NULL,
  click_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_urls_code ON urls(code);
CREATE INDEX IF NOT EXISTS idx_urls_created_at_desc ON urls(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_urls_click_count_desc ON urls(click_count DESC);