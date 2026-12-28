CREATE TABLE IF NOT EXISTS mobile.homepage_order (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 ids integer[] NOT NULL DEFAULT '{}',
 revision integer NOT NULL DEFAULT 0
);
INSERT INTO mobile.homepage_order DEFAULT VALUES ON CONFLICT DO NOTHING;
