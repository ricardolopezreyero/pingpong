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
