-- Application tables (auth lives in neon_auth schema via Managed Better Auth)

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY,
  email TEXT,
  display_name TEXT NOT NULL DEFAULT '',
  preferred_instrument TEXT,
  experience_level TEXT,
  training_interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id TEXT PRIMARY KEY REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_profiles_email_idx ON user_profiles (email);

-- One row per visit by someone signed out. Holds nothing that identifies the visitor.
CREATE TABLE IF NOT EXISTS visits (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL,
  campaign TEXT,
  landing_path TEXT NOT NULL,
  country TEXT,
  device TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS visits_visited_at_idx ON visits (visited_at);

-- Where each new account came from, written once, right after sign-up.
CREATE TABLE IF NOT EXISTS signup_sources (
  user_id TEXT PRIMARY KEY REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  campaign TEXT,
  landing_path TEXT NOT NULL,
  country TEXT,
  device TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Steps people take while signed out, on the way to an account. Holds nothing that identifies the visitor.
CREATE TABLE IF NOT EXISTS funnel_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  happened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  step TEXT NOT NULL,
  tried TEXT,
  source TEXT NOT NULL,
  device TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS funnel_events_happened_at_idx ON funnel_events (happened_at);

-- Accounts that can open /admin. Rows are only ever added by hand.
CREATE TABLE IF NOT EXISTS admins (
  user_id TEXT PRIMARY KEY,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Songs everyone can open. Holds chords and their times, never any sound or words. Only published songs are shown.
CREATE TABLE IF NOT EXISTS library_songs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  -- Lower case, without accents or punctuation, to look songs up by.
  title_search TEXT NOT NULL,
  search_text TEXT NOT NULL,
  timeline JSONB NOT NULL,
  -- The chords used, most played first, so a list doesn't have to read every timeline.
  chords JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Set for charts written by the bar. Empty for songs timed to a recording.
  meter TEXT,
  links TEXT[] NOT NULL DEFAULT '{}',
  link_keys TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  added_by TEXT,
  checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS library_songs_status_title_idx ON library_songs (status, title_search);
CREATE INDEX IF NOT EXISTS library_songs_link_keys_idx ON library_songs USING GIN (link_keys);

-- Songs people asked for, counted together. Holds nothing about who asked.
CREATE TABLE IF NOT EXISTS song_requests (
  search_key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  times INTEGER NOT NULL DEFAULT 1,
  first_asked TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_asked TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS song_requests_times_idx ON song_requests (times DESC, last_asked DESC);

-- Paid plans, as Paddle last described them. Written only by its signed messages. Cards never reach us.
-- This whole part is safe to run again, on a database with or without an earlier version of it.
CREATE TABLE IF NOT EXISTS customers (
  customer_id TEXT PRIMARY KEY,
  -- Empty until Paddle's message about the customer comes, which can be after the one about their plan.
  email TEXT,
  -- When Paddle's last message about them happened.
  occurred_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id TEXT PRIMARY KEY,
  -- Empty if a plan was started outside the app, where Paddle can't tell us whose it is.
  user_id TEXT,
  customer_id TEXT NOT NULL,
  price_id TEXT NOT NULL,
  product_id TEXT,
  status TEXT NOT NULL,
  period_ends_at TIMESTAMPTZ,
  -- "cancel", "pause" or "resume", and the day it happens. Access only changes once the status does.
  scheduled_change_action TEXT,
  scheduled_change_at TIMESTAMPTZ,
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- For databases that have the first version of this table.
ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS product_id TEXT,
  ADD COLUMN IF NOT EXISTS scheduled_change_action TEXT,
  ADD COLUMN IF NOT EXISTS scheduled_change_at TIMESTAMPTZ;

INSERT INTO customers (customer_id) SELECT DISTINCT customer_id FROM subscriptions ON CONFLICT (customer_id) DO NOTHING;

DO $$ BEGIN
  ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_customer_id_fkey
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS subscriptions_user_id_idx ON subscriptions (user_id);
CREATE INDEX IF NOT EXISTS subscriptions_customer_id_idx ON subscriptions (customer_id);
