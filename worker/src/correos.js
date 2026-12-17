// ===== Correos al terminar un torneo =====
// La app manda los resultados ya calculados (y el PDF); aquí se arma el correo
// de cada jugador según lo que eligió en su ficha y se manda por Resend.
// Tipos: singles · dobles · eliminatoria · ranking (La Carrera).
export const TIPOS = ['singles', 'dobles', 'eliminatoria', 'ranking'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = v => (Number.isFinite(+v) ? Math.round(+v) : 0);
const lista = v => (Array.isArray(v) ? v.slice(0, 400) : []);
const ord = n => num(n) + '.º';
const signo = v => (num(v) > 0 ? '+' : num(v) < 0 ? '−' : '') + Math.abs(num(v));
const plural = (n, s) => `${num(n)} ${s}${num(n) === 1 ? '' : 's'}`;
const lugares = n => `${num(n)} lugar${num(n) === 1 ? '' : 'es'}`;
const F = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function fechaLarga(f, anio = true) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f || '');
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return `${DIAS[d.getUTCDay()]} ${+m[3]} de ${MESES[+m[2] - 1]}${anio ? ` de ${m[1]}` : ''}`;
}
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
// «A, B y C»; y «e» antes de sonido i: JOSE ANGEL e ING. RICARDO
const juntos = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${/^h?[ií](?!e)/i.test(l[l.length - 1]) ? 'e' : 'y'} ${l[l.length - 1]}` : l.join(''));
const quienes = x => lista(Array.isArray(x) ? x : [x]).map(String);
const etiqueta = x => quienes(x).join(' / ');

// ---------- piezas ----------
function foto(ctx, n, px, borde = '#e5e5e5') {
  const caja = `width:${px}px;height:${px}px;border-radius:50%`;
  const k = (ctx.alias || {})[n] || n, ts = ctx.fotos[k];
  return ts ? `<img src="${ctx.base}/api/perfil/${ctx.token}/foto/${encodeURIComponent(k)}.jpg?v=${ts}" width="${px}" height="${px}" alt="${esc(n)}" style="${caja};object-fit:cover;display:inline-block;border:2px solid ${borde};vertical-align:middle">`
    : `<span style="${caja};display:inline-block;background:#444444;color:#ffffff;text-align:center;line-height:${px}px;font-size:${Math.round(px * .45)}px;font-weight:800;border:2px solid ${borde};vertical-align:middle">${esc(String(n)[0] || '?')}</span>`;
}
const fotos = (ctx, x, px, borde) => quienes(x).map(n => foto(ctx, n, px, borde)).join(' ');
const titulo = t => `<tr><td style="padding:26px 18px 10px;${F};font-size:13px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#8a5a00">${t}</td></tr>`;
const bloque = (h, p = '0 18px') => `<tr><td style="padding:${p};${F}">${h}</td></tr>`;

function podio(ctx, l) {
  const col = [['#FACC15', 46, 96], ['#C9CBD1', 32, 78], ['#D79A63', 22, 78]];
  const celda = i => {
    if (!l[i]) return '<td width="33%"></td>';
    const k = quienes(l[i]).length, px = k > 2 ? 28 : k > 1 ? 42 : col[i][2];
    return `<td width="33%" align="center" valign="bottom" style="padding:0 4px;${F}">
      ${fotos(ctx, l[i], px, col[i][0])}
      <div style="font-size:${quienes(l[i]).length > 1 ? 14 : i ? 15 : 18}px;line-height:1.3;font-weight:800;color:#111111;padding:8px 0 6px${quienes(l[i]).length > 1 ? ';white-space:nowrap' : ''}">${quienes(l[i]).map(esc).join('<br>')}</div>
      <div style="background:${col[i][0]};border-radius:8px 8px 0 0;height:${col[i][1]}px;line-height:${col[i][1]}px;font-size:${i ? 17 : 22}px;font-weight:900;color:#111111">${i + 1}.º</div></td>`;
  };
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:3px solid #111111"><tr>${celda(1)}${celda(0)}${celda(2)}</tr></table>`, '22px 18px 0');
}

// Recuadro personal: lo primero que cada quien quiere saber
function personal(grande, lineas, color = '#FFFBEB', borde = '#FACC15') {
  return bloque(`<div style="background:${color};border-left:6px solid ${borde};border-radius:10px;padding:16px 18px">
    <div style="font-size:21px;line-height:1.3;font-weight:900;color:#111111">${grande}</div>
    ${lineas.filter(Boolean).map(x => `<div style="font-size:16px;line-height:1.5;color:#333333;padding-top:6px">${x}</div>`).join('')}</div>`, '22px 18px 0');
}

const TH = `${F};font-size:11px;font-weight:800;color:#ffffff;background:#111111;padding:10px 5px`;
const fondo = (i, mio) => (mio ? '#FEF3C7' : i % 2 ? '#F7F7F7' : '#ffffff');
const medalla = i => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;

function tablaResultados(ctx, d, yo) {
  const pareja = d.tipo === 'dobles';
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:10px;overflow:hidden">
    <tr><td align="center" style="${TH}">#</td><td colspan="2" style="${TH}">${pareja ? 'PAREJA' : 'JUGADOR'}</td><td align="center" style="${TH}">GANÓ</td><td align="center" style="${TH}">PERDIÓ</td><td align="center" style="${TH};padding-right:12px">DIF.</td></tr>
    ${lista(d.tabla).map((f, i) => {
      const mio = quienes(f.n).includes(yo), b = `background:${fondo(i, mio)};${F};padding:9px 5px;color:#111111`;
      return `<tr><td align="center" width="${pareja ? 28 : 38}" style="${b};font-size:${i < 3 ? 20 : 15}px;font-weight:800">${medalla(i)}</td>
        <td width="${pareja ? 56 : 34}" style="${b};white-space:${quienes(f.n).length > 2 ? 'normal' : 'nowrap'}">${fotos(ctx, f.n, pareja ? 22 : 30)}</td>
        <td style="${b};font-size:${pareja ? 13 : 16}px;line-height:1.35;${pareja ? 'white-space:nowrap;' : ''}font-weight:${mio || i < 3 ? 800 : 600}">${quienes(f.n).map(esc).join('<br>')}${f.r ? ' <span style="font-size:12px;color:#777777;font-weight:400">(se retiró)</span>' : ''}</td>
        <td align="center" style="${b};font-size:18px;font-weight:900;color:#15803D">${num(f.g)}</td><td align="center" style="${b};font-size:16px;color:#666666">${num(f.p)}</td><td align="center" style="${b};font-size:15px;color:#666666;padding-right:12px">${num(f.d)}</td></tr>`;
    }).join('')}</table>
    <div style="font-size:13px;line-height:1.5;color:#777777;padding-top:8px">${d.final ? 'Los primeros lugares salen de la semifinal y la final. ' : ''}<strong>Dif.</strong> son los puntos que anotó en los partidos que perdió: con eso se desempata.</div>`);
}

const marca = h => (num(h) > 0 ? ` <span style="background:#FACC15;color:#111111;border-radius:8px;padding:1px 7px;font-size:12px;font-weight:800">+${num(h)}</span>` : '');
function tusPartidos(d, yo) {
  const mios = lista(d.partidos).filter(p => quienes(p.a).includes(yo) || quienes(p.b).includes(yo));
  if (!mios.length) return '';
  return titulo('Tus partidos') + bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${mios.map(p => {
    const soyA = quienes(p.a).includes(yo), gane = (num(p.g) === 1) === soyA;
    const marcador = p.wo ? 'W.O.' : lista(p.j).map(x => (soyA ? `${num(x[0])}–${num(x[1])}` : `${num(x[1])}–${num(x[0])}`)).join(', ');
    const h = lista(p.h), mia = soyA ? h[0] : h[1], suya = soyA ? h[1] : h[0];
    const b = `${F};padding:9px 4px;border-bottom:1px solid #eeeeee`;
    return `<tr><td width="74" style="${b}"><span style="display:inline-block;width:66px;text-align:center;border-radius:20px;font-size:12px;font-weight:800;padding:4px 0;background:${gane ? '#DCFCE7' : '#F1F1F1'};color:${gane ? '#15803D' : '#777777'}">${gane ? 'GANASTE' : 'PERDISTE'}</span></td>
      <td style="${b};font-size:16px;color:#111111">${p.r ? `<span style="font-size:12px;color:#777777">${esc(p.r)}</span><br>` : ''}vs ${esc(etiqueta(soyA ? p.b : p.a))}${num(mia) ? ` <span style="font-size:13px;color:#8a5a00">empezaste en ${num(mia)}</span>` : num(suya) ? ` <span style="font-size:13px;color:#777777">empezó en ${num(suya)}</span>` : ''}</td>
      <td align="right" style="${b};font-size:17px;font-weight:800;color:#111111;white-space:nowrap">${marcador}</td></tr>`;
  }).join('')}</table>`);
}

function datosNoche(d) {
  const l = lista(d.datos).slice(0, 4);
  if (!l.length) return '';
  return titulo('Lo mejor de la noche') + bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${l.map(x => `<tr>
    <td width="40" valign="top" style="${F};font-size:24px;padding:8px 0">${esc(x.e)}</td><td style="${F};padding:8px 0;border-bottom:1px solid #eeeeee"><div style="font-size:13px;color:#777777">${esc(x.t)}</div><div style="font-size:17px;font-weight:800;color:#111111">${esc(x.v)}</div></td></tr>`).join('')}</table>`);
}

function rondasElim(ctx, d, yo) {
  const grupos = [];
  lista(d.partidos).forEach(p => { let g = grupos.find(x => x.r === p.r); if (!g) grupos.push(g = { r: p.r, ps: [] }); g.ps.push(p); });
  return grupos.map(g => {
    const final = g.r === 'Final';
    const lado = (p, k) => {
      const n = k ? p.b : p.a, gano = num(p.g) === k + 1, mio = quienes(n).includes(yo), b = `background:${mio ? '#FEF3C7' : '#ffffff'};${F};padding:${final ? 10 : 8}px 10px;color:${gano ? '#111111' : '#888888'}`;
      return `<tr><td style="${b};font-size:${final ? 19 : 16}px;font-weight:${gano ? 800 : 500}">${fotos(ctx, n, final ? 40 : 28, gano ? '#FACC15' : '#e5e5e5')}&nbsp; ${esc(etiqueta(n))}${marca(lista(p.h)[k])}</td>
        <td align="right" style="${b};font-size:${final ? 22 : 17}px;font-weight:900;color:${gano ? '#15803D' : '#999999'};white-space:nowrap">${p.wo ? (gano ? 'W.O.' : '') : lista(p.j).map(x => num(x[k])).join('&nbsp;&nbsp;')}</td></tr>`;
    };
    return titulo(final ? '🏆 La final' : esc(g.r)) + g.ps.map(p => bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:${final ? '3px solid #FACC15' : '1px solid #dddddd'};border-radius:10px;overflow:hidden">${lado(p, 0)}${lado(p, 1)}</table>`, '0 18px 10px')).join('');
  }).join('') + (d.handicap ? bloque('<div style="font-size:14px;line-height:1.5;color:#777777">El número en amarillo es el handicap: los puntos con los que empezó cada juego.</div>') : '');
}

function tablaCarrera(ctx, d, yo) {
  const mov = f => (f.nuevo ? '<span style="color:#2563EB;font-size:9px;font-weight:800">NUEVO</span>' : num(f.sube) > 0 ? `<span style="color:#15803D;font-weight:800">▲${num(f.sube)}</span>` : num(f.sube) < 0 ? `<span style="color:#DC2626;font-weight:800">▼${-num(f.sube)}</span>` : '<span style="color:#bbbbbb">=</span>');
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:10px;overflow:hidden">
    <tr><td align="center" style="${TH}">#</td><td style="${TH}"></td><td colspan="2" style="${TH}">JUGADOR</td><td align="right" style="${TH}">3&nbsp;MESES</td><td align="right" style="${TH};padding-right:12px;color:#FACC15">TOTAL</td></tr>
    ${lista(d.filas).map((f, i) => {
      const mio = f.n === yo, b = `background:${fondo(i, mio)};${F};padding:8px 5px;color:#111111`;
      return `<tr><td align="center" width="34" style="${b};font-size:${i < 3 ? 20 : 15}px;font-weight:800">${medalla(i)}</td><td align="center" width="30" style="${b};font-size:12px;white-space:nowrap">${mov(f)}</td>
        <td width="32" style="${b}">${foto(ctx, f.n, 28)}</td>
        <td style="${b};font-size:15px;line-height:1.25;font-weight:${mio || i < 3 ? 800 : 600}">${esc(f.n)}${num(f.def) ? ` <span style="font-size:12px;color:#8a5a00;white-space:nowrap">🛡 ${num(f.def)}</span>` : ''}</td>
        <td align="right" style="${b};font-size:15px;color:#555555">${num(f.tres)}</td><td align="right" style="${b};font-size:18px;font-weight:900;padding-right:12px">${num(f.total)}</td></tr>`;
    }).join('')}</table>
    <div style="font-size:13px;line-height:1.5;color:#777777;padding-top:8px"><strong>Total</strong> es lo que llevan en la temporada ${esc(d.temporada)} y define el lugar. <strong>3 meses</strong> es lo que sumaron en ${esc(lista(d.meses).join(', '))}. 🛡 son los puntos que se defienden la próxima noche.</div>`);
}

// ---------- el correo de cada quien ----------
function mensajePersonal(d, yo) {
  if (d.tipo === 'ranking') {
    const l = lista(d.filas), i = l.findIndex(f => f.n === yo);
    if (i < 0) return personal(`${esc(yo)}, así va La Carrera`, ['Todavía no tienes puntos esta temporada. Con venir ya sumas 50.']);
    const f = l[i], arriba = l[i - 1];
    return personal(`${esc(yo)}, vas en ${ord(i + 1)} lugar con ${num(f.total)} puntos`, [
      f.ult == null ? `El ${fechaLarga(d.fecha, false)} no jugaste.` : `El ${fechaLarga(d.fecha, false)}: <strong>${signo(f.ult)} puntos</strong>${num(f.sube) > 0 ? ` y subiste ${lugares(f.sube)}` : num(f.sube) < 0 ? ` y bajaste ${lugares(-f.sube)}` : ''}.`,
      arriba ? (num(arriba.total) === num(f.total) ? `Tienes los mismos puntos que ${esc(arriba.n)}.` : `Te faltan <strong>${num(arriba.total) - num(f.total)} puntos</strong> para alcanzar a ${esc(arriba.n)}.`) : 'Nadie va arriba de ti. 🏆',
      num(f.def) ? `🛡 La próxima noche defiendes <strong>${num(f.def)} puntos</strong>. Si faltas, los pierdes.` : '',
    ]);
  }
  const orden = d.tipo === 'eliminatoria' ? lista(d.lugares) : lista(d.tabla).map(f => f.n);
  const i = orden.findIndex(n => quienes(n).includes(yo));
  if (i < 0) return personal(`${esc(yo)}, esta vez no jugaste`, ['Aquí está cómo quedó la noche. ¡Nos vemos en la próxima! 🏓'], '#F5F5F5', '#BBBBBB');
  const f = lista(d.tabla)[i], con = quienes(orden[i]).filter(n => n !== yo);
  const saludo = i === 0 ? `🏆 ¡${esc(yo)}, ${con.length ? 'ganaron' : 'ganaste'}!` : `${esc(yo)}, ${con.length ? 'quedaron' : 'quedaste'} en ${ord(i + 1)} lugar`;
  return personal(saludo, [
    con.length ? `Jugaste con <strong>${juntos(con.map(esc))}</strong>.` : '',
    f ? (num(f.g) ? `${con.length ? 'Ganaron' : 'Ganaste'} <strong>${num(f.g)} de ${plural(num(f.g) + num(f.p), 'partido')}</strong>.` : `${con.length ? 'Jugaron' : 'Jugaste'} <strong>${plural(num(f.p), 'partido')}</strong>. ¡La próxima es la buena!`) : '',
  ]);
}

const NOMBRE = { singles: 'SINGLES', dobles: 'DOBLES', eliminatoria: 'ELIMINATORIA DIRECTA', ranking: 'LA CARRERA' };
export function asunto(d, yo) {
  const cuando = fechaLarga(d.fecha, false);
  if (d.tipo === 'ranking') {
    const i = lista(d.filas).findIndex(f => f.n === yo);
    return i < 0 ? `🏁 La Carrera XTMO · así va la tabla al ${cuando}` : `🏁 La Carrera XTMO · vas en ${ord(i + 1)} lugar con ${num(d.filas[i].total)} puntos`;
  }
  const g = lista(d.podio)[0];
  return `${d.tipo === 'eliminatoria' ? '⚔️ Eliminatoria' : d.tipo === 'dobles' ? '🤝 Dobles' : '🏓 Singles'} del ${cuando}${g ? ` · ${quienes(g).length > 1 ? 'ganaron' : 'ganó'} ${juntos(quienes(g))}` : ''}`;
}

export function htmlCorreo(d, yo, ctx) {
  const extra = d.tipo === 'eliminatoria' ? (d.handicap ? 'CON HANDICAP' : 'SIN HANDICAP') : d.modalidad;
  const pref = `${ctx.form}?l=${ctx.token}&j=${encodeURIComponent((ctx.alias || {})[yo] || yo)}&correos=1`;
  const cuerpo = d.tipo === 'ranking'
    ? mensajePersonal(d, yo) + titulo(`La tabla general · temporada ${esc(d.temporada)}`) + tablaCarrera(ctx, d, yo)
    : mensajePersonal(d, yo) + podio(ctx, lista(d.podio))
      + (d.tipo === 'eliminatoria' ? rondasElim(ctx, d, yo) : titulo('Así quedó la tabla') + tablaResultados(ctx, d, yo) + tusPartidos(d, yo))
      + datosNoche(d);
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(asunto(d, yo))}</title></head>
<body style="margin:0;padding:0;background:#EDEDED;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(mayus(fechaLarga(d.fecha)))} · ${esc(d.detalle || '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDEDED"><tr><td align="center" style="padding:18px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">
  <tr><td align="center" style="background:#111111;padding:24px 20px 20px;${F}">
    <div style="font-size:26px;line-height:1.2;font-weight:900;letter-spacing:1.5px;color:#ffffff">🏓 PING PONG EXTREMO</div>
    <div style="font-size:17px;color:#DDDDDD;padding-top:7px">${esc(mayus(fechaLarga(d.fecha)))}</div>
  </td></tr>
  <tr><td align="center" style="background:#FACC15;padding:12px 16px;${F};font-size:17px;font-weight:900;letter-spacing:.6px;color:#111111">${NOMBRE[d.tipo]}${extra ? ` · ${esc(String(extra).toUpperCase())}` : ''}</td></tr>
  ${d.detalle ? `<tr><td align="center" style="padding:12px 24px 0;${F};font-size:14px;color:#777777">${esc(d.detalle)}</td></tr>` : ''}
  ${cuerpo}
  ${ctx.conPdf ? bloque(`<div style="background:#F5F5F5;border-radius:10px;padding:14px 16px;font-size:15px;line-height:1.5;color:#333333">📎 Va adjunto el <strong>PDF</strong> ${d.tipo === 'ranking' ? 'con los puntos mes por mes' : d.tipo === 'eliminatoria' ? 'con el cuadro completo' : 'con todos los marcadores, quién contra quién'}. Listo para guardarse o imprimirse.</div>`, '26px 18px 0') : ''}
  <tr><td align="center" style="padding:24px 24px 26px;${F};font-size:13px;line-height:1.6;color:#777777">Lo recibes por ser parte del grupo Ping Pong XTMO.<br><a href="${esc(pref)}" style="color:#111111;font-weight:700">Elegir qué correos quiero recibir</a></td></tr>
</table></td></tr></table></body></html>`;
}

// ---------- validación y envío ----------
export function datosValidos(d) {
  if (!d || typeof d !== 'object' || !TIPOS.includes(d.tipo) || !fechaLarga(d.fecha)) return false;
  if (d.tipo === 'ranking') return lista(d.filas).length > 0;
  return lista(d.podio).length > 0 && lista(d.partidos).length > 0;
}

export async function enviarUno(llave, { para, nombre, d, pdf, ctx, responderA, prueba, idem }) {
  const baja = `${ctx.base}/api/perfil/${ctx.token}/baja/${encodeURIComponent(nombre)}?tipo=${d.tipo}`;
  const cuerpo = {
    from: 'Ping Pong XTMO <pingpong@superleads.mx>',
    to: [para],
    reply_to: responderA || undefined,
    subject: (prueba ? '[MUESTRA] ' : '') + asunto(d, nombre),
    html: htmlCorreo(d, nombre, { ...ctx, conPdf: !!pdf }),
    headers: { 'List-Unsubscribe': `<${baja}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    attachments: pdf ? [{ filename: nombrePdf(d), content: pdf }] : undefined,
  };
  for (let i = 0; i < 4; i++) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${llave}`, 'Content-Type': 'application/json', ...(idem ? { 'Idempotency-Key': idem } : {}) },
      body: JSON.stringify(cuerpo),
    });
    if (r.ok || r.status === 409) return true; // 409: ya se había mandado (misma llave)
    const t = await r.text();
    if (r.status !== 429 && r.status < 500) { console.warn('Resend', r.status, t.slice(0, 200)); return r.status === 422 ? null : false; }
    await new Promise(s => setTimeout(s, 1000 * (i + 1)));
  }
  return false;
}
function nombrePdf(d) {
  const t = { singles: 'Singles', dobles: 'Dobles', eliminatoria: 'Eliminatoria', ranking: 'La Carrera' }[d.tipo];
  return `Ping Pong XTMO ${t} ${d.fecha}.pdf`;
}
