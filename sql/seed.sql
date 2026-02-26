-- ─────────────────────────────────────────────
-- NEXUS VELOCITY — DEMO SEED DATA
-- ─────────────────────────────────────────────

-- 1. Create Profiles for your specific users
INSERT INTO profiles (id, name, email, role) VALUES
  ('9c92c6c0-4801-4670-b27f-2e0317cf2344', 'Operations Boss', 'admin@nexusvelocity.com', 'admin'),
  ('846a15ca-00f0-4b7f-90a1-d7dd84fcedf1', 'Field Agent Marcus', 'agent@nexusvelocity.com', 'agent')
ON CONFLICT (id) DO UPDATE SET 
  role = EXCLUDED.role,
  name = EXCLUDED.name;

-- 2. Demo Tasks assigned to your Agent
INSERT INTO tasks (title, description, client_name, status, assigned_to, latitude, longitude) VALUES
  (
    'HVAC System Repair',
    'Client reported intermittent cooling failure. Inspect condenser unit and check refrigerant levels.',
    'TechPark Ltd',
    'assigned',
    '846a15ca-00f0-4b7f-90a1-d7dd84fcedf1',
    37.7749, -122.4194
  ),
  (
    'Fire Suppression Inspection',
    'Quarterly mandatory inspection of FM200 system.',
    'Metropolitan Insurance',
    'in_progress',
    '846a15ca-00f0-4b7f-90a1-d7dd84fcedf1',
    37.7751, -122.4180
  ),
  (
    'Elevator Service',
    'Annual hydraulic fluid change for Elevator B.',
    'Skyline Property',
    'completed',
    '846a15ca-00f0-4b7f-90a1-d7dd84fcedf1',
    37.7800, -122.4100
  );

-- 3. Sample task updates for the history timeline
INSERT INTO task_updates (task_id, agent_id, status, note) VALUES
  (
    (SELECT id FROM tasks WHERE title = 'Fire Suppression Inspection' LIMIT 1),
    '846a15ca-00f0-4b7f-90a1-d7dd84fcedf1',
    'in_progress',
    'On site. Nozzles inspected — all clear.'
  ),
  (
    (SELECT id FROM tasks WHERE title = 'Elevator Service' LIMIT 1),
    '846a15ca-00f0-4b7f-90a1-d7dd84fcedf1',
    'completed',
    'Service complete. Test run successful. Client signed off.'
  );
