-- ============================================================
-- Esquema inicial: MediCuidar IA
-- ============================================================

-- Usuarios: pacientes, médicos y administradores
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'patient',   -- patient | doctor | admin
  phone         TEXT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Perfil de médico (1:1 con users.role = 'doctor')
CREATE TABLE IF NOT EXISTS doctors (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  specialty   TEXT    NOT NULL,
  bio         TEXT,
  photo_url   TEXT,
  price_cents INTEGER NOT NULL DEFAULT 0,
  rating      REAL    NOT NULL DEFAULT 0,
  active      INTEGER NOT NULL DEFAULT 1
);

-- Plantilla semanal de disponibilidad del médico
CREATE TABLE IF NOT EXISTS availability (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  doctor_id    INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day_of_week  INTEGER NOT NULL,   -- 0 = domingo ... 6 = sábado
  start_time   TEXT    NOT NULL,   -- '09:00'
  end_time     TEXT    NOT NULL,   -- '17:00'
  slot_minutes INTEGER NOT NULL DEFAULT 30,
  UNIQUE (doctor_id, day_of_week, start_time, end_time)
);

-- Citas
CREATE TABLE IF NOT EXISTS appointments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  doctor_id   INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  patient_id  INTEGER NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  date        TEXT    NOT NULL,   -- 'YYYY-MM-DD'
  start_time  TEXT    NOT NULL,   -- 'HH:MM'
  end_time    TEXT    NOT NULL,
  reason      TEXT,
  status      TEXT    NOT NULL DEFAULT 'pending',  -- pending | confirmed | cancelled | completed
  booked_by   TEXT    NOT NULL DEFAULT 'patient',  -- patient | agent | doctor
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Sesiones de autenticación por token
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

-- Conversaciones del agente de IA
CREATE TABLE IF NOT EXISTS conversations (
  id          TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id   INTEGER REFERENCES doctors(id),
  status      TEXT NOT NULL DEFAULT 'open',    -- open | completed
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Mensajes dentro de una conversación del agente
CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,   -- user | agent | tool
  content         TEXT NOT NULL,
  tool_name       TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_appointments_doctor  ON appointments(doctor_id, date);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id, date);
CREATE INDEX IF NOT EXISTS idx_availability_doctor  ON availability(doctor_id);
CREATE INDEX IF NOT EXISTS idx_messages_conv        ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user        ON sessions(user_id);