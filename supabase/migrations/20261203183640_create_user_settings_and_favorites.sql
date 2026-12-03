/*
# Engine sound simulator: user settings and favorite engines

1. New Tables
- `user_settings`: one row per device storing the audio/sensor settings JSON
  and the phone calibration data JSON. Keyed by a text id ('local' for this
  single-tenant, no-auth app).
- `favorite_engines`: one row per device storing the list of favorite engine
  ids as a text array. Same single 'local' row pattern.
2. Security
- RLS enabled on both tables.
- Policies allow anon + authenticated CRUD because the app has no sign-in:
  it is intentionally single-tenant and shared (single device profile).
- SELECT/INSERT/UPDATE/DELETE granted to anon + authenticated to match.
3. Notes
- No auth in this app, so policies target anon + authenticated per the
  single-tenant pattern.
- JSON columns keep the schema flexible as settings evolve in V2/V3.
*/

CREATE TABLE IF NOT EXISTS user_settings (
  id text PRIMARY KEY,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  calibration jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favorite_engines (
  id text PRIMARY KEY,
  engine_ids text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorite_engines ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON user_settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON favorite_engines TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_user_settings" ON user_settings;
CREATE POLICY "anon_select_user_settings" ON user_settings
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_user_settings" ON user_settings;
CREATE POLICY "anon_insert_user_settings" ON user_settings
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_user_settings" ON user_settings;
CREATE POLICY "anon_update_user_settings" ON user_settings
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_user_settings" ON user_settings;
CREATE POLICY "anon_delete_user_settings" ON user_settings
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_favorite_engines" ON favorite_engines;
CREATE POLICY "anon_select_favorite_engines" ON favorite_engines
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_favorite_engines" ON favorite_engines;
CREATE POLICY "anon_insert_favorite_engines" ON favorite_engines
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_favorite_engines" ON favorite_engines;
CREATE POLICY "anon_update_favorite_engines" ON favorite_engines
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_favorite_engines" ON favorite_engines;
CREATE POLICY "anon_delete_favorite_engines" ON favorite_engines
FOR DELETE TO anon, authenticated USING (true);
