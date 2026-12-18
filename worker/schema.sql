CREATE TABLE IF NOT EXISTS user_data (
  google_sub  TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  name        TEXT NOT NULL,
  picture     TEXT DEFAULT '',
  liga_data   TEXT DEFAULT '{"jugadores":{},"sesiones":[]}',
  -- Ligas completas (torneos con partidos) para sincronizar entre computadoras
  ligas_data  TEXT DEFAULT '',
  updated_at  INTEGER DEFAULT 0
);

-- Liga del formulario de fichas de jugadores (perfil.html?l=TOKEN).
-- Un token por cuenta dueña de la liga; el formulario es público con el token.
CREATE TABLE IF NOT EXISTS perfil_links (
  token       TEXT PRIMARY KEY,
  google_sub  TEXT NOT NULL UNIQUE,
  created_at  INTEGER NOT NULL
);

-- Respaldo diario de cada cuenta: cómo estaba ANTES de la primera subida del
-- día (se conservan 14 días). Red de seguridad si una compu sube datos malos.
CREATE TABLE IF NOT EXISTS user_data_respaldo (
  google_sub  TEXT NOT NULL,
  dia         TEXT NOT NULL,
  liga_data   TEXT,
  ligas_data  TEXT,
  guardado_at INTEGER NOT NULL,
  PRIMARY KEY (google_sub, dia)
);

-- Correos al terminar un torneo: interruptor por cuenta y bitácora (no mandar dos veces)
CREATE TABLE IF NOT EXISTS ajustes (
  google_sub      TEXT PRIMARY KEY,
  correos_activos INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS correos_torneo (
  google_sub TEXT NOT NULL,
  clave      TEXT NOT NULL,
  tipo       TEXT,
  fecha      TEXT,
  estado     TEXT NOT NULL,
  enviados   TEXT NOT NULL DEFAULT '[]',
  creado_at  INTEGER NOT NULL,
  tocado_at  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (google_sub, clave)
);

-- Mudanza de dominio (github.io → pingpong.capitaltorreon.com): lo que guarda
-- cada compu, en partes, por un día y de un solo uso
CREATE TABLE IF NOT EXISTS mudanzas (
  codigo     TEXT NOT NULL,
  parte      INTEGER NOT NULL,
  datos      TEXT NOT NULL,
  creado_at  INTEGER NOT NULL,
  PRIMARY KEY (codigo, parte)
);
