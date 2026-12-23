import { TIPOS, datosValidos, enviarUno, cumplesProximos } from './correos.js';
import { verificarPase } from './verificar.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const GOOGLE_CLIENT_ID = '977641517971-23ouv33lu4s8ejrm6m4mgvuqcvpa9ucf.apps.googleusercontent.com';

function json(data, status = 200) {
  return Response.json(data, { status, headers: CORS });
}

// Pase del Login de CapitalTorreon (ES256, firmado por login.capitaltorreon.com para este dominio).
// La misma cuenta de Google da el mismo sub que el login de Google de antes.
function esPaseCT(t) {
  try { return JSON.parse(atob(String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).alg === 'ES256'; } catch { return false; }
}
async function verifyGoogleToken(token) {
  if (esPaseCT(token)) {
    try {
      const q = await verificarPase(String(token), 'pingpong.capitaltorreon.com');
      return q && q.sub ? { sub: q.sub, email: q.email || '', name: q.name || '', picture: q.picture || '' } : null;
    } catch { return { caida: true }; }
  }
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(token || ''))}`);
    if (res.status >= 500 || res.status === 429) return { caida: true }; // Google no responde: NO es "token inválido"
    if (!res.ok) return null;
    const data = await res.json();
    if (data.aud !== GOOGLE_CLIENT_ID) return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: data.sub, email: data.email, name: data.name, picture: data.picture };
  } catch {
    return { caida: true };
  }
}
const FOTO_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const tiene = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
function decodificar(s) { try { return decodeURIComponent(s); } catch { return null; } }
// Día en hora de México (UTC-6) para el respaldo diario
function diaMx(ts) { return new Date(ts - 6 * 3600000).toISOString().slice(0, 10); }

function parseJson(text, fallback) {
  try { const v = JSON.parse(text); return v == null ? fallback : v; } catch { return fallback; }
}

async function getOrCreateUser(env, user) {
  let row = await env.DB.prepare('SELECT liga_data, ligas_data FROM user_data WHERE google_sub = ?')
    .bind(user.sub).first();

  if (!row) {
    const empty = JSON.stringify({ jugadores: {}, sesiones: [] });
    await env.DB.prepare(
      'INSERT INTO user_data (google_sub, email, name, picture, liga_data, ligas_data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(user.sub, user.email, user.name, user.picture || '', empty, '', Date.now()).run();
    return { ligaData: { jugadores: {}, sesiones: [] }, ligasData: null };
  }

  return {
    ligaData: parseJson(row.liga_data, { jugadores: {}, sesiones: [] }),
    ligasData: row.ligas_data ? parseJson(row.ligas_data, null) : null,
  };
}


// Token corto para la liga del formulario
function nuevoToken() {
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const r = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(r, x => a[x % a.length]).join('');
}

// En /api/sync: por jugador, foto / cumpleaños / ficha → gana el sello más nuevo
// (así una compu con datos viejos no borra lo que alguien llenó en el formulario).
function fusionarFichas(guardado, entrante) {
  const gj = (guardado && guardado.jugadores) || {};
  const ej = (entrante && entrante.jugadores) || {};
  Object.entries(gj).forEach(([n, g]) => {
    const e = ej[n];
    if (!e) return;
    if ((g.perfilTs || 0) > (e.perfilTs || 0)) { e.perfil = g.perfil; e.perfilTs = g.perfilTs; }
    if ((g.fotoTs || 0) > (e.fotoTs || 0)) { if (g.foto) e.foto = g.foto; else delete e.foto; e.fotoTs = g.fotoTs; }
    if ((g.cumpleTs || 0) > (e.cumpleTs || 0)) { if (g.cumple) e.cumple = g.cumple; else delete e.cumple; e.cumpleTs = g.cumpleTs; }
  });
  // Listas con sello por clave (archivados, renombres, sesiones borradas): una
  // compu con la versión vieja de la app no las conoce y las mandaría vacías;
  // aquí se conserva lo guardado y gana el sello más nuevo.
  if (entrante && guardado) {
    const ts = v => (v && typeof v === 'object') ? (+v.ts || 0) : (+v || 0);
    ['archivados', 'renombres', 'sesionesBorradas'].forEach(k => {
      const g = guardado[k];
      if (!g || typeof g !== 'object') return;
      const e = (entrante[k] && typeof entrante[k] === 'object') ? entrante[k] : (entrante[k] = {});
      Object.entries(g).forEach(([n, v]) => { if (!tiene(e, n) || ts(v) > ts(e[n])) e[n] = v; });
    });
  }
  return entrante;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function mandarConfirmacion(env, d) {
  const llave = env.RESEND_API_KEY && (typeof env.RESEND_API_KEY.get === 'function' ? await env.RESEND_API_KEY.get() : env.RESEND_API_KEY);
  if (!llave || !d.perfil.correo) return false;
  const p = d.perfil;
  const linkForm = `https://pingpong.capitaltorreon.com/perfil.html?l=${d.token}`;
  const fotoUrl = `${d.base}/api/perfil/${d.token}/foto/${encodeURIComponent(d.nombre)}.jpg?v=${d.fotoTs}`;
  const cumple = d.cumple ? (() => { const [m, dd] = d.cumple.split('-').map(Number); return `${dd} de ${MESES[m - 1]}` + (p.nacimiento && p.nacimiento.length > 5 ? ` de ${p.nacimiento.slice(0, 4)}` : ''); })() : '—';
  const fila = (k, v) => `<tr><td style="padding:8px 12px;color:#666;font-size:13px;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:8px 12px;font-size:15px;color:#111">${v}</td></tr>`;
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f4f4f4;font-family:-apple-system,Segoe UI,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:24px 14px">
    <div style="background:#000;color:#fff;border-radius:14px 14px 0 0;padding:18px 22px;font-size:20px;font-weight:800;letter-spacing:.5px">🏓 PING PONG XTMO</div>
    <div style="background:#fff;border-radius:0 0 14px 14px;padding:24px 22px">
      <h1 style="margin:0 0 6px;font-size:22px;color:#000">¡Listo, ${esc(d.nombre)}! 🙌</h1>
      <p style="margin:0 0 18px;font-size:15px;color:#444;line-height:1.5">Recibimos tu información y <strong>ya actualizamos tu ficha</strong> en el directorio del grupo. Esto es lo que quedó guardado:</p>
      ${d.tieneFoto ? `<div style="text-align:center;margin-bottom:16px"><img src="${fotoUrl}" width="140" height="140" alt="Tu foto" style="width:140px;height:140px;border-radius:50%;object-fit:cover;border:4px solid #FACC15"></div>` : ''}
      <table style="width:100%;border-collapse:collapse;background:#fafafa;border-radius:10px">
        ${fila('Jugador', `<strong>${esc(d.nombre)}</strong>`)}
        ${fila('Nombre completo', esc(p.nombreCompleto))}
        ${fila('Correo', esc(p.correo))}
        ${fila('Celular', esc(p.celular.length === 10 ? `${p.celular.slice(0, 3)} ${p.celular.slice(3, 6)} ${p.celular.slice(6)}` : p.celular))}
        ${fila('Página web', p.web ? esc(p.web) : '—')}
        ${fila('Cumpleaños', esc(cumple))}
        ${fila('A qué me dedico', esc(p.dedica || '—'))}
      </table>
      <p style="margin:20px 0 8px;font-size:14px;color:#444;line-height:1.5">¿Cambió algo (tu trabajo, tu página, tu foto)? Entra cuando quieras y actualízalo:</p>
      <p style="margin:0 0 4px"><a href="${linkForm}" style="display:inline-block;background:#000;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;font-size:15px">Actualizar mi ficha</a></p>
    </div>
    <p style="text-align:center;color:#999;font-size:12px;margin-top:14px">Ping Pong XTMO · directorio del grupo</p>
  </div></body></html>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${llave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Ping Pong XTMO <pingpong@capitaltorreon.com>',
      to: [d.perfil.correo],
      reply_to: d.responderA || undefined,
      subject: `🏓 ${d.nombre}: recibimos tu ficha del Ping Pong`,
      html,
    }),
  });
  if (!r.ok) console.warn('Resend', r.status, await r.text());
  return r.ok;
}

export default {
  // Cualquier error inesperado responde JSON con CORS: así la app distingue
  // "error del servidor" de "sin internet" (antes se veían igual).
  async fetch(request, env, ctx) {
    try {
      return await manejar(request, env, ctx);
    } catch (e) {
      console.error('Error no controlado', e && e.stack || e);
      return json({ error: 'Error del servidor' }, 500);
    }
  },
};

// Qué correos quiere un jugador: todos, salvo los que haya apagado en su ficha
function prefsCorreo(perfil) {
  const c = (perfil && perfil.correos) || {};
  return Object.fromEntries(TIPOS.map(t => [t, c[t] !== false]));
}
async function llaveResend(env) {
  return env.RESEND_API_KEY && (typeof env.RESEND_API_KEY.get === 'function' ? await env.RESEND_API_KEY.get() : env.RESEND_API_KEY);
}
async function correosActivos(env, sub) {
  try { const r = await env.DB.prepare('SELECT correos_activos FROM ajustes WHERE google_sub = ?').bind(sub).first(); return !!(r && r.correos_activos); }
  catch (e) { console.warn('ajustes', e); return false; }
}
// Fotos y ligas de los correos: el mismo dominio que los manda
const BASE_CORREO = 'https://pingpong.capitaltorreon.com';
const FORM_FICHA = 'https://pingpong.capitaltorreon.com/perfil.html';

// Manda un correo de torneo a todos los que lo quieren. La bitácora
// (correos_torneo) evita que dos compus, o un reintento, lo manden dos veces.
async function mandarTorneo(env, { sub, email, ligaData, token, base, clave, d, pdf }) {
  const ahora = Date.now();
  await env.DB.prepare('INSERT OR IGNORE INTO correos_torneo (google_sub, clave, tipo, fecha, estado, enviados, creado_at, tocado_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0)')
    .bind(sub, clave, d.tipo, d.fecha, 'nuevo', '[]', ahora).run();
  // Tomar el turno: solo si nadie lo está mandando en este momento
  const turno = await env.DB.prepare("UPDATE correos_torneo SET estado = 'enviando', tocado_at = ? WHERE google_sub = ? AND clave = ? AND (estado IN ('nuevo', 'incompleto') OR (estado = 'enviando' AND tocado_at < ?))")
    .bind(ahora, sub, clave, ahora - 180000).run();
  const fila = await env.DB.prepare('SELECT estado, enviados FROM correos_torneo WHERE google_sub = ? AND clave = ?').bind(sub, clave).first();
  if (!turno.meta.changes) return { ok: true, ya: true, estado: fila && fila.estado, enviados: parseJson(fila && fila.enviados, []).length };

  const enviados = parseJson(fila.enviados, []), fallidos = [];
  const J = ligaData.jugadores || {}, arch = ligaData.archivados || {};
  const para = Object.entries(J).filter(([n, j]) => j && !n.includes('/') && !((arch[n] || {}).si) && j.perfil && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(j.perfil.correo || '') && prefsCorreo(j.perfil)[d.tipo]);
  const llave = await llaveResend(env);
  const ctx = { base, token, form: FORM_FICHA, fotos: fotosDe(J), alias: {}, cumples: cumplesProximos(J, arch, d.fecha) };
  // Si cambió de nombre y la nube todavía trae el anterior, se le habla por el nuevo
  const ren = ligaData.renombres || {};
  for (const [nombre, j] of para) {
    if (enviados.includes(nombre)) continue;
    const t0 = Date.now();
    let ok = false; // null = el correo está mal escrito: no tiene caso insistir
    const como = ren[nombre] && ren[nombre].a ? String(ren[nombre].a) : nombre;
    if (como !== nombre) ctx.alias[como] = nombre;
    try { ok = !!llave && await enviarUno(llave, { para: j.perfil.correo, nombre: como, llaveNombre: nombre, d, pdf, ctx, responderA: email, idem: `pp-${clave}-${nombre}`.replace(/[^\w-]/g, '_').slice(0, 250) }); }
    catch (e) { console.warn('correo torneo', e); }
    if (ok) enviados.push(nombre); else if (ok === false) fallidos.push(nombre);
    // Cada 5 basta: si se corta, Resend no repite los que ya salieron (Idempotency-Key)
    if (ok && enviados.length % 5 === 0) await env.DB.prepare('UPDATE correos_torneo SET enviados = ?, tocado_at = ? WHERE google_sub = ? AND clave = ?').bind(JSON.stringify(enviados), Date.now(), sub, clave).run();
    const falta = 550 - (Date.now() - t0); // Resend acepta pocos por segundo
    if (falta > 0) await new Promise(s => setTimeout(s, falta));
  }
  await env.DB.prepare('UPDATE correos_torneo SET estado = ?, enviados = ?, tocado_at = ? WHERE google_sub = ? AND clave = ?')
    .bind(fallidos.length ? 'incompleto' : 'enviado', JSON.stringify(enviados), Date.now(), sub, clave).run();
  return { ok: !fallidos.length, enviados: enviados.length, fallidos };
}
function fotosDe(J) {
  return Object.fromEntries(Object.entries(J).filter(([, j]) => j && typeof j.foto === 'string' && FOTO_OK.test(j.foto)).map(([n, j]) => [n, j.fotoTs || 1]));
}

async function manejar(request, env, ejec) {
  {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    const url = new URL(request.url);

    // pinpong (sin g) → pingpong
    if (url.hostname === 'pinpong.capitaltorreon.com') return Response.redirect('https://pingpong.capitaltorreon.com' + url.pathname + url.search, 301);
    // La app (index.html, ficha, audio, fotos) vive en este mismo dominio
    if (!url.pathname.startsWith('/api/')) {
      if (url.pathname === '/pingpong' || url.pathname.startsWith('/pingpong/')) return Response.redirect(url.origin + (url.pathname.slice(9) || '/') + url.search, 301);
      const a = new URL(request.url);
      if (a.pathname === '/') a.pathname = '/index.html';
      // Ligas bonitas: la presentación y el documento del sistema de puntaje
      const BONITAS = { '/sistema-de-puntaje': '/presentacion.html', '/sistema-de-puntaje/documento': '/puntaje.html', '/sistema-de-puntaje/pdf': '/sistema-de-puntaje.pdf' };
      const bonita = BONITAS[a.pathname.replace(/\/+$/, '')];
      if (bonita) a.pathname = bonita;
      const r = await env.ASSETS.fetch(new Request(a, request));
      if (!/\.(html|js)$/.test(a.pathname)) return r;
      const h = new Response(r.body, r); // la app y el service worker siempre al día
      h.headers.set('Cache-Control', 'no-cache');
      return h;
    }

    // Mudanza de dominio: la casa vieja sube lo que guarda la compu y la nueva lo baja UNA vez
    if (url.pathname === '/api/mudanza' && request.method === 'POST') {
      const txt = await request.text();
      if (txt.length > 20e6) return json({ error: 'Demasiado grande' }, 413);
      let d; try { d = JSON.parse(txt); } catch { return json({ error: 'Bad request' }, 400); }
      if (!d || typeof d.datos !== 'object' || Array.isArray(d.datos)) return json({ error: 'Bad request' }, 400);
      const ahora = Date.now();
      await env.DB.prepare('DELETE FROM mudanzas WHERE creado_at < ?').bind(ahora - 86400000).run();
      const codigo = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
      const s = JSON.stringify(d.datos), T = 900000;
      const lotes = [];
      for (let i = 0, n = 0; i < s.length; i += T, n++) lotes.push(env.DB.prepare('INSERT INTO mudanzas (codigo, parte, datos, creado_at) VALUES (?, ?, ?, ?)').bind(codigo, n, s.slice(i, i + T), ahora));
      await env.DB.batch(lotes);
      return json({ ok: true, codigo });
    }
    const mm = url.pathname.match(/^\/api\/mudanza\/([a-f0-9]{32})$/);
    if (mm && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT datos FROM mudanzas WHERE codigo = ? AND creado_at > ? ORDER BY parte').bind(mm[1], Date.now() - 86400000).all();
      if (!results || !results.length) return json({ error: 'No existe o ya se usó' }, 404);
      await env.DB.prepare('DELETE FROM mudanzas WHERE codigo = ?').bind(mm[1]).run();
      return json({ ok: true, datos: JSON.parse(results.map(r => r.datos).join('')) });
    }

    // POST /api/auth — verifica Google credential, devuelve user + ligaData + ligasData
    if (url.pathname === '/api/auth' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }

      const user = await verifyGoogleToken(body.credential);
      if (!user) return json({ error: 'Token inválido' }, 401);
      if (user.caida) return json({ error: 'Google no responde, reintenta' }, 503);

      const datos = await getOrCreateUser(env, user);
      return json({ ok: true, user, ligaData: datos.ligaData, ligasData: datos.ligasData, correos: await correosActivos(env, user.sub) });
    }

    // POST /api/sync — guarda ligaData (y ligasData si el cliente la manda).
    // ligasData es opcional para no romper clientes viejos: si no viene,
    // se conserva la que ya está guardada.
    if (url.pathname === '/api/sync' && request.method === 'POST') {
      const auth = request.headers.get('Authorization') || '';
      if (!auth.startsWith('Bearer ')) return json({ error: 'Sin autenticación' }, 401);

      const user = await verifyGoogleToken(auth.slice(7));
      if (!user) return json({ error: 'Token inválido' }, 401);
      if (user.caida) return json({ error: 'Google no responde, reintenta' }, 503);

      let body;
      try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
      if (!body || typeof body.ligaData !== 'object' || !body.ligaData) return json({ error: 'Bad request' }, 400);

      const guardado = await env.DB.prepare('SELECT liga_data, ligas_data FROM user_data WHERE google_sub = ?').bind(user.sub).first();
      if (guardado) {
        const gLiga = parseJson(guardado.liga_data, {});
        const gLigas = guardado.ligas_data ? parseJson(guardado.ligas_data, null) : null;

        // Candado: una compu que no bajó la nube antes de subir (copia vacía o
        // muy vieja) no puede encimarla. Se rechaza y la app baja, fusiona y reintenta.
        const idsG = ((gLigas && gLigas.ligas) || []).map(l => l && l.id).filter(Boolean);
        if (body.ligasData && idsG.length >= 3) {
          const idsE = new Set(((body.ligasData.ligas) || []).map(l => l && l.id));
          const borr = body.ligasData.borradas || {};
          const faltan = idsG.filter(id => !idsE.has(id) && !borr[id]).length;
          if (faltan > Math.max(3, idsG.length / 2)) return json({ error: 'La nube tiene ligas que esta compu no trae: baja primero', conflicto: 'ligas' }, 409);
        }
        const nG = Object.keys(gLiga.jugadores || {}).length;
        const nE = Object.keys(body.ligaData.jugadores || {}).length;
        if (nG >= 10 && nE < nG / 2) return json({ error: 'La nube tiene jugadores que esta compu no trae: baja primero', conflicto: 'jugadores' }, 409);

        // Respaldo diario: cómo estaba la cuenta ANTES de la primera subida del
        // día (14 días). Si algo sale mal, se puede regresar.
        try {
          const ahora = Date.now();
          await env.DB.prepare('INSERT OR IGNORE INTO user_data_respaldo (google_sub, dia, liga_data, ligas_data, guardado_at) VALUES (?, ?, ?, ?, ?)')
            .bind(user.sub, diaMx(ahora), guardado.liga_data, guardado.ligas_data || '', ahora).run();
          await env.DB.prepare('DELETE FROM user_data_respaldo WHERE google_sub = ? AND dia < ?')
            .bind(user.sub, diaMx(ahora - 14 * 86400000)).run();
        } catch (e) { console.warn('respaldo', e); }

        // Lo que llegó por el formulario de fichas (foto, cumpleaños, perfil) puede
        // ser más nuevo que lo que trae esta compu: gana el sello más reciente.
        try { body.ligaData = fusionarFichas(gLiga, body.ligaData); } catch (e) { console.warn('fusionarFichas', e); }
      }

      if (body.ligasData !== undefined) {
        await env.DB.prepare(
          'UPDATE user_data SET liga_data = ?, ligas_data = ?, email = ?, name = ?, picture = ?, updated_at = ? WHERE google_sub = ?'
        ).bind(JSON.stringify(body.ligaData), JSON.stringify(body.ligasData), user.email, user.name, user.picture || '', Date.now(), user.sub).run();
      } else {
        await env.DB.prepare(
          'UPDATE user_data SET liga_data = ?, email = ?, name = ?, picture = ?, updated_at = ? WHERE google_sub = ?'
        ).bind(JSON.stringify(body.ligaData), user.email, user.name, user.picture || '', Date.now(), user.sub).run();
      }

      return json({ ok: true });
    }

    // POST /api/correos/torneo (con sesión) → resultados por correo a los jugadores
    if (url.pathname === '/api/correos/torneo' && request.method === 'POST') {
      let b;
      try { b = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
      const pdf = typeof b.pdf === 'string' && b.pdf.startsWith('JVBER') && b.pdf.length < 6000000 && /^[A-Za-z0-9+/]+=*$/.test(b.pdf) ? b.pdf : null;

      // Muestra: solo con la clave de administración (normalmente ni existe) y
      // solo al correo de UN jugador del directorio. No toca la bitácora.
      const clave = request.headers.get('X-Muestra');
      if (clave) {
        if (!env.CLAVE_MUESTRA || clave !== env.CLAVE_MUESTRA) return json({ error: 'Sin autenticación' }, 401);
        if (!datosValidos(b.datos)) return json({ error: 'Datos incompletos' }, 400);
        const u = await env.DB.prepare('SELECT p.token, u.liga_data FROM perfil_links p JOIN user_data u ON u.google_sub = p.google_sub WHERE p.token = ?').bind(String(b.token || '')).first();
        const J = u ? (parseJson(u.liga_data, {}).jugadores || {}) : {};
        const j = tiene(J, b.jugador) ? J[b.jugador] : null;
        if (!j || !j.perfil || !j.perfil.correo) return json({ error: 'Ese jugador no tiene correo' }, 404);
        const fotos = fotosDe(J), como = String(b.como || b.jugador);
        const ok = await enviarUno(await llaveResend(env), { para: j.perfil.correo, nombre: como, llaveNombre: b.jugador, formato: b.formato, d: b.datos, pdf, prueba: true, ctx: { base: BASE_CORREO, token: u.token, form: FORM_FICHA, fotos, alias: { [como]: b.jugador }, cumples: cumplesProximos(J, (parseJson(u.liga_data, {}).archivados || {}), b.datos.fecha) } });
        return json({ ok }, ok ? 200 : 502);
      }

      const auth = request.headers.get('Authorization') || '';
      const user = auth.startsWith('Bearer ') ? await verifyGoogleToken(auth.slice(7)) : null;
      if (!user) return json({ error: 'Token inválido' }, 401);
      if (user.caida) return json({ error: 'Google no responde, reintenta' }, 503);
      if (!await correosActivos(env, user.sub)) return json({ ok: false, apagado: true });
      const id = String(b.clave || '');
      if (!/^[\w:.-]{3,120}$/.test(id)) return json({ error: 'Datos incompletos' }, 400);
      if (b.cancelar) { // «No mandar»: queda anotado para que tampoco lo mande otra compu
        await env.DB.prepare("INSERT OR IGNORE INTO correos_torneo (google_sub, clave, tipo, fecha, estado, enviados, creado_at, tocado_at) VALUES (?, ?, '', '', 'cancelado', '[]', ?, 0)").bind(user.sub, id, Date.now()).run();
        return json({ ok: true, cancelado: true });
      }
      if (!datosValidos(b.datos)) return json({ error: 'Datos incompletos' }, 400);
      const u = await env.DB.prepare('SELECT u.liga_data, u.email, p.token FROM user_data u JOIN perfil_links p ON p.google_sub = u.google_sub WHERE u.google_sub = ?').bind(user.sub).first();
      if (!u) return json({ error: 'Esta cuenta no tiene directorio' }, 404);
      const envio = mandarTorneo(env, { sub: user.sub, email: u.email, ligaData: parseJson(u.liga_data, {}), token: u.token, base: BASE_CORREO, clave: id, d: b.datos, pdf });
      if (ejec && ejec.waitUntil) ejec.waitUntil(envio.catch(() => {})); // si se corta el internet a medias, sigue
      return json(await envio);
    }

    // ===== Fichas de jugadores (formulario público con token) =====
    // POST /api/perfil/link (con sesión) → token del formulario de esta cuenta
    if (url.pathname === '/api/perfil/link' && request.method === 'POST') {
      const auth = request.headers.get('Authorization') || '';
      const user = auth.startsWith('Bearer ') ? await verifyGoogleToken(auth.slice(7)) : null;
      if (!user) return json({ error: 'Token inválido' }, 401);
      if (user.caida) return json({ error: 'Google no responde, reintenta' }, 503);
      let row = await env.DB.prepare('SELECT token FROM perfil_links WHERE google_sub = ?').bind(user.sub).first();
      if (!row) {
        const token = nuevoToken();
        await env.DB.prepare('INSERT INTO perfil_links (token, google_sub, created_at) VALUES (?, ?, ?)').bind(token, user.sub, Date.now()).run();
        row = { token };
      }
      return json({ ok: true, token: row.token });
    }

    const mp = url.pathname.match(/^\/api\/perfil\/([a-z0-9]{6,20})(?:\/(jugadores|jugador|foto|correos|baja)(?:\/(.+))?)?$/);
    if (mp) {
      const [, token, accion, resto] = mp;
      const dueno = await env.DB.prepare(
        'SELECT u.google_sub, u.email, u.liga_data FROM perfil_links p JOIN user_data u ON u.google_sub = p.google_sub WHERE p.token = ?'
      ).bind(token).first();
      if (!dueno) return json({ error: 'Liga no encontrada' }, 404);
      const ligaData = parseJson(dueno.liga_data, { jugadores: {}, sesiones: [] });
      const jugadores = ligaData.jugadores || {};

      // Lista para "¿Qué jugador eres?" (sin parejas tipo "A/B")
      if (accion === 'jugadores' && request.method === 'GET') {
        const lista = Object.entries(jugadores)
          // quien ya jugó, quien ya llenó su ficha, o quien se agregó a una liga en las últimas 3 semanas
          .filter(([n, j]) => j && !n.includes('/') && !((ligaData.archivados || {})[n] || {}).si && ((j.pj || 0) > 0 || j.perfil || (j.lastUsed || 0) > Date.now() - 21 * 86400000))
          .map(([n, j]) => ({ nombre: n, foto: !!j.foto, fotoTs: j.fotoTs || 0, listo: !!(j.perfil && j.perfil.correo) }))
          .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        return json({ ok: true, jugadores: lista });
      }
      // Datos que ya tenemos de un jugador (para prellenar)
      if (accion === 'jugador' && request.method === 'GET' && resto) {
        const nombre = decodificar(resto);
        const j = nombre != null && tiene(jugadores, nombre) ? jugadores[nombre] : null;
        if (!j) return json({ error: 'Jugador no encontrado' }, 404);
        const perfil = { ...(j.perfil || {}) };
        delete perfil.avisos;
        perfil.correos = prefsCorreo(j.perfil);
        return json({ ok: true, nombre, foto: (typeof j.foto === 'string' && FOTO_OK.test(j.foto)) ? j.foto : null, cumple: j.cumple || null, perfil });
      }
      // Foto del jugador como imagen (para el correo y la lista)
      if (accion === 'foto' && request.method === 'GET' && resto) {
        const nombre = decodificar(resto.replace(/\.jpg$/, ''));
        const j = nombre != null && tiene(jugadores, nombre) ? jugadores[nombre] : null;
        const m = j && typeof j.foto === 'string' && FOTO_OK.test(j.foto) && j.foto.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
        if (!m) return new Response('Sin foto', { status: 404, headers: CORS });
        let bin;
        try { bin = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)); } catch { return new Response('Sin foto', { status: 404, headers: CORS }); }
        return new Response(bin, { headers: { ...CORS, 'Content-Type': m[1], 'Cache-Control': 'public, max-age=300' } });
      }
      // Qué correos quiere recibir (sin volver a llenar la ficha)
      // · /correos  {jugador, correos:{singles,dobles,eliminatoria,ranking}}
      // · /baja/NOMBRE?tipo=…  el botón «Cancelar suscripción» del programa de correo
      if ((accion === 'correos' || accion === 'baja') && request.method === 'POST') {
        const b = accion === 'correos' ? await request.json().catch(() => ({})) : {};
        const nombre = accion === 'correos' ? String((b && b.jugador) || '') : decodificar(resto || '');
        const j = nombre != null && tiene(jugadores, nombre) ? jugadores[nombre] : null;
        if (!j || !j.perfil) return json({ error: 'Primero llena tu ficha' }, 404);
        const c = prefsCorreo(j.perfil);
        if (accion === 'baja') { const t = url.searchParams.get('tipo'); if (TIPOS.includes(t)) c[t] = false; }
        else TIPOS.forEach(t => { if (b.correos && typeof b.correos[t] === 'boolean') c[t] = b.correos[t]; });
        j.perfil.correos = c;
        j.perfilTs = Date.now();
        await env.DB.prepare('UPDATE user_data SET liga_data = ?, updated_at = ? WHERE google_sub = ?').bind(JSON.stringify(ligaData), j.perfilTs, dueno.google_sub).run();
        return json({ ok: true, correos: c });
      }
      if (accion === 'baja' && request.method === 'GET') return Response.redirect(`${FORM_FICHA}?l=${token}&j=${resto || ''}&correos=1`, 302);
      // Guardar la ficha
      if (!accion && request.method === 'POST') {
        let b;
        try { b = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
        const nombre = String((b && b.jugador) || '');
        const j = tiene(jugadores, nombre) ? jugadores[nombre] : null;
        if (!j || typeof j !== 'object' || nombre.includes('/')) return json({ error: 'Jugador no encontrado' }, 404);
        const txt = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
        const correo = txt(b.correo, 120).toLowerCase();
        const celular = String(b.celular || '').replace(/\D/g, '').slice(-10);
        let web = txt(b.web, 200);
        // Sin dominio no es página («no», «no tengo»…): se guarda vacío
        if (!/^(https?:\/\/)?[^\s\/.]+(\.[^\s\/.]+)+([\/?#]\S*)?$/i.test(web)) web = '';
        if (web && !/^https?:\/\//i.test(web)) web = 'https://' + web;
        const perfil = {
          nombreCompleto: txt(b.nombreCompleto, 100),
          correo,
          celular,
          web,
          dedica: String(b.dedica || '').replace(/[ \t]+/g, ' ').trim().slice(0, 240),
          nacimiento: null,
        };
        if (!perfil.nombreCompleto) return json({ error: 'Falta el nombre completo' }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ error: 'Correo no válido' }, 400);
        if (celular.length !== 10) return json({ error: 'El celular debe tener 10 dígitos' }, 400);
        const d = parseInt(b.dia, 10), mes = parseInt(b.mes, 10), a = parseInt(b.anio, 10);
        const ahora = Date.now();
        const diasMes = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        if (mes >= 1 && mes <= 12 && d >= 1 && d <= diasMes[mes - 1]) {
          j.cumple = `${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          j.cumpleTs = ahora;
          perfil.nacimiento = (a >= 1920 && a <= new Date(ahora).getUTCFullYear() ? a + '-' : '') + j.cumple;
        }
        if (typeof b.foto === 'string' && b.foto) {
          if (b.foto.length > 400000) return json({ error: 'La foto es demasiado grande' }, 400);
          // Solo una imagen de verdad en base64 (nada más puede viajar en ese campo)
          if (!FOTO_OK.test(b.foto)) return json({ error: 'La foto no es válida' }, 400);
          j.foto = b.foto;
          j.fotoTs = ahora;
        }
        // Correo de confirmación: máximo 3 por jugador por hora (que el formulario
        // público no sirva para mandar correos a cualquiera sin límite)
        const avisos = (((j.perfil || {}).avisos) || []).filter(t => ahora - t < 3600000);
        const mandar = avisos.length < 3;
        if (mandar) avisos.push(ahora);
        perfil.avisos = avisos;
        perfil.correos = prefsCorreo(b.correos && typeof b.correos === 'object' ? { correos: b.correos } : j.perfil);
        j.perfil = perfil;
        j.perfilTs = ahora;
        jugadores[nombre] = j;
        ligaData.jugadores = jugadores;
        await env.DB.prepare('UPDATE user_data SET liga_data = ?, updated_at = ? WHERE google_sub = ?')
          .bind(JSON.stringify(ligaData), ahora, dueno.google_sub).run();

        // Correo de confirmación con todo lo que llenó (incluida la foto)
        let correoEnviado = false;
        if (mandar) try {
          correoEnviado = await mandarConfirmacion(env, {
            nombre, perfil, cumple: j.cumple, tieneFoto: !!j.foto, fotoTs: j.fotoTs || ahora,
            token, base: BASE_CORREO, responderA: dueno.email,
          });
        } catch (e) { console.warn('correo', e); }
        return json({ ok: true, correoEnviado });
      }
      return json({ error: 'Not found' }, 404);
    }

    return json({ error: 'Not found' }, 404);
  }
}
