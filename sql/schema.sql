-- ─────────────────────────────────────────────
-- NEXUS VELOCITY — PRODUCTION SCHEMA
-- ─────────────────────────────────────────────

-- Drop in correct order if re-running
DROP TABLE IF EXISTS task_media CASCADE;
DROP TABLE IF EXISTS task_updates CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- ─────────────────────────────────────────────
-- PROFILES (extends Supabase auth.users)
-- ─────────────────────────────────────────────
CREATE TABLE profiles (
  id         UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  role       TEXT CHECK (role IN ('admin', 'agent')) NOT NULL DEFAULT 'agent',
  push_token TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- ─────────────────────────────────────────────
-- TASKS
-- ─────────────────────────────────────────────
CREATE TABLE tasks (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT,
  client_name TEXT,
  status      TEXT CHECK (status IN ('assigned', 'in_progress', 'completed')) NOT NULL DEFAULT 'assigned',
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  latitude    DOUBLE PRECISION,
  longitude   DOUBLE PRECISION,
  created_at  TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- Index for common queries
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_created_at ON tasks(created_at DESC);

-- ─────────────────────────────────────────────
-- TASK UPDATES (audit trail — no delete allowed)
-- ─────────────────────────────────────────────
CREATE TABLE task_updates (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id    UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  agent_id   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status     TEXT CHECK (status IN ('assigned', 'in_progress', 'completed')) NOT NULL,
  note       TEXT,
  latitude   DOUBLE PRECISION,
  longitude  DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX idx_task_updates_task_id ON task_updates(task_id);

-- ─────────────────────────────────────────────
-- TASK MEDIA
-- ─────────────────────────────────────────────
CREATE TABLE task_media (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id    UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  image_url  TEXT NOT NULL,
  type       TEXT CHECK (type IN ('before', 'after')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX idx_task_media_task_id ON task_media(task_id);

-- ─────────────────────────────────────────────
-- AUTO-UPDATE updated_at TRIGGER
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────
ALTER TABLE profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks      ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_media ENABLE ROW LEVEL SECURITY;

-- Helper: is current user an admin?
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── PROFILES policies ──
-- Users can see their own profile
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id OR is_admin());

-- Users can update only their own profile
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Admins can see all profiles (for agent picker)
CREATE POLICY "profiles_select_admin" ON profiles
  FOR SELECT USING (is_admin());

-- ── TASKS policies ──
CREATE POLICY "tasks_admin_all" ON tasks
  FOR ALL USING (is_admin());

CREATE POLICY "tasks_agent_select" ON tasks
  FOR SELECT USING (assigned_to = auth.uid());

CREATE POLICY "tasks_agent_update" ON tasks
  FOR UPDATE USING (assigned_to = auth.uid());

-- ── TASK_UPDATES policies ──
CREATE POLICY "task_updates_admin_select" ON task_updates
  FOR SELECT USING (is_admin());

CREATE POLICY "task_updates_agent_select" ON task_updates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.assigned_to = auth.uid()
    )
  );

-- Agents can INSERT (create updates) but NOT DELETE (preserve audit trail)
CREATE POLICY "task_updates_agent_insert" ON task_updates
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.assigned_to = auth.uid()
    )
  );

CREATE POLICY "task_updates_admin_insert" ON task_updates
  FOR INSERT WITH CHECK (is_admin());

-- ── TASK_MEDIA policies ──
CREATE POLICY "task_media_admin_all" ON task_media
  FOR ALL USING (is_admin());

CREATE POLICY "task_media_agent_select" ON task_media
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.assigned_to = auth.uid()
    )
  );

CREATE POLICY "task_media_agent_insert" ON task_media
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.assigned_to = auth.uid()
    )
  );

-- ─────────────────────────────────────────────
-- REALTIME
-- ─────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE task_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE task_media;
