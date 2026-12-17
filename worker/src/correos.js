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

function podio(ctx, l, yo) {
  const col = [['#FACC15', 46, 96], ['#C9CBD1', 32, 78], ['#D79A63', 22, 78]];
  const celda = i => {
    if (!l[i]) return '<td width="33%"></td>';
    const k = quienes(l[i]).length, px = k > 2 ? 28 : k > 1 ? 42 : col[i][2];
    return `<td width="33%" align="center" valign="bottom" style="padding:0 4px;${F}">
      ${fotos(ctx, l[i], px, col[i][0])}
      <div style="font-size:${quienes(l[i]).length > 1 ? 14 : i ? 15 : 18}px;line-height:1.3;font-weight:800;color:#111111;padding:8px 0 6px${quienes(l[i]).length > 1 ? ';white-space:nowrap' : ''}">${quienes(l[i]).map(esc).join('<br>')}${quienes(l[i]).includes(yo) ? `<br>${TU}` : ''}</div>
      <div style="background:${col[i][0]};border-radius:8px 8px 0 0;height:${col[i][1]}px;line-height:${col[i][1]}px;font-size:${i ? 17 : 22}px;font-weight:900;color:#111111">${i + 1}.º</div></td>`;
  };
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:3px solid #111111"><tr>${celda(1)}${celda(0)}${celda(2)}</tr></table>`, '22px 18px 0');
}

// Lo tuyo, primero y en grande: tu foto, tu nombre y cómo te fue
function personal(ctx, yo, grande, lineas) {
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#111111;border-radius:14px;border:4px solid #FACC15"><tr>
    <td width="104" align="center" valign="middle" style="padding:16px 0 16px 14px;${F}">${foto(ctx, yo, 88, '#FACC15')}</td>
    <td valign="middle" style="padding:16px 14px;${F}">
      <div style="font-size:17px;line-height:1.25;font-weight:800;color:#FACC15">${esc(yo)}</div>
      <div style="font-size:27px;line-height:1.15;font-weight:900;color:#ffffff;padding-top:3px">${grande}</div>
      ${lineas.filter(Boolean).map(x => `<div style="font-size:16px;line-height:1.4;color:#EEEEEE;padding-top:6px">${x}</div>`).join('')}
    </td></tr></table>`, '20px 18px 0');
}
const TU = '<span style="display:inline-block;background:#111111;color:#FACC15;border-radius:6px;padding:1px 7px;font-size:12px;line-height:1.5;font-weight:900;white-space:nowrap">TÚ</span>';

const TH = `${F};font-size:11px;font-weight:800;color:#ffffff;background:#111111;padding:10px 5px`;
const fondo = (i, mio) => (mio ? '#FACC15' : i % 2 ? '#F7F7F7' : '#ffffff');
const medalla = i => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;

function tablaResultados(ctx, d, yo) {
  const pareja = d.tipo === 'dobles';
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:10px;overflow:hidden">
    <tr><td align="center" style="${TH}">#</td><td colspan="2" style="${TH}">${pareja ? 'PAREJA' : 'JUGADOR'}</td><td align="center" style="${TH}">GANÓ</td><td align="center" style="${TH}">PERDIÓ</td><td align="center" style="${TH};padding-right:12px">DIF.</td></tr>
    ${lista(d.tabla).map((f, i) => {
      const mio = quienes(f.n).includes(yo), b = `background:${fondo(i, mio)};${F};padding:${mio ? 14 : 9}px 5px;color:#111111`, gris = mio ? '#111111;font-weight:800' : '#666666';
      return `<tr><td align="center" width="${pareja ? 28 : 38}" style="${b};font-size:${i < 3 ? 20 : 15}px;font-weight:800">${medalla(i)}${pareja && mio ? `<br>${TU.replace('1px 7px', '0 4px').replace('12px', '10px')}` : ''}</td>
        <td width="${pareja ? 56 : 34}" style="${b};white-space:${quienes(f.n).length > 2 ? 'normal' : 'nowrap'}">${fotos(ctx, f.n, pareja ? 22 : 30, mio ? '#111111' : undefined)}</td>
        <td style="${b};font-size:${pareja ? 13 : mio ? 18 : 16}px;line-height:1.35;${pareja ? 'white-space:nowrap;' : ''}font-weight:${mio ? 900 : i < 3 ? 800 : 600}">${quienes(f.n).map(esc).join('<br>')}${mio && !pareja ? ` ${TU}` : ''}${f.r ? ' <span style="font-size:12px;color:#777777;font-weight:400">(se retiró)</span>' : ''}</td>
        <td align="center" style="${b};font-size:18px;font-weight:900;color:${mio ? '#111111' : '#15803D'}">${num(f.g)}</td><td align="center" style="${b};font-size:16px;color:${gris}">${num(f.p)}</td><td align="center" style="${b};font-size:15px;color:${gris};padding-right:12px">${num(f.d)}</td></tr>`;
    }).join('')}</table>
    <div style="font-size:13px;line-height:1.5;color:#777777;padding-top:8px">${d.final ? 'Los primeros lugares salen de la semifinal y la final. ' : ''}<strong>Dif.</strong> son los puntos que anotó en los partidos que perdió: con eso se desempata.</div>`);
}

const marca = h => (num(h) > 0 ? ` <span style="background:#FACC15;color:#111111;border-radius:8px;padding:1px 7px;font-size:12px;font-weight:800">+${num(h)}</span>` : '');
const misPartidos = (d, yo) => lista(d.partidos).filter(p => quienes(p.a).includes(yo) || quienes(p.b).includes(yo));
function tusPartidos(d, yo) {
  const mios = misPartidos(d, yo);
  if (d.tipo === 'eliminatoria') mios.reverse(); // de la primera ronda a la última
  if (!mios.length) return '';
  return titulo(d.tipo === 'eliminatoria' ? 'Tu camino' : 'Tus partidos') + bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${mios.map(p => {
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
  const l = lista(d.datos).slice(0, 2);
  if (!l.length) return '';
  return titulo('Lo mejor de la noche') + bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${l.map(x => `<tr>
    <td width="40" valign="top" style="${F};font-size:24px;padding:8px 0">${esc(x.e)}</td><td style="${F};padding:8px 0;border-bottom:1px solid #eeeeee"><div style="font-size:13px;color:#777777">${esc(x.t)}</div><div style="font-size:17px;font-weight:800;color:#111111">${esc(x.v)}</div></td></tr>`).join('')}</table>`);
}

// El cuadro, como en la app: de izquierda a derecha, con tu camino en amarillo.
// Caben las últimas 4 rondas (16 jugadores); con más, las primeras van en lista.
function cuadroElim(ctx, d, yo) {
  const todas = lista(d.llaves), LL = todas.slice(-4), R = LL.length, nom = lista(d.rondas).slice(-4);
  if (!R) return '';
  const lado = (m, k) => {
    const n = k ? m.b : m.a, gano = !m.libre && num(m.g) === k + 1, mio = n === yo, h = num(lista(m.h)[k]);
    const b = `${F};padding:5px 1px 5px 4px;background:${mio ? '#FACC15' : '#ffffff'};color:${gano || mio ? '#111111' : '#777777'};font-weight:${gano || mio ? 900 : 500};line-height:1.15${k ? ';border-top:1px solid #dddddd' : ''}`;
    const pts = m.wo ? (gano ? 'W.O.' : '') : lista(m.j).map(x => num(x[k])).join(' ');
    return `<tr><td class="lx" style="${b};font-size:11px">${esc(n || '')}${h ? ` <span style="color:${mio ? '#111111' : '#B45309'};font-weight:800;white-space:nowrap">+${h}</span>` : ''}</td><td class="lx" align="right" style="${b};font-size:12px;white-space:nowrap;padding-right:4px">${pts}</td></tr>`;
  };
  const caja = (m, fin) => (m.libre
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dddddd;border-radius:6px;overflow:hidden"><tr><td class="lx" style="${F};padding:5px;font-size:11px;line-height:1.15;background:${(m.a || m.b) === yo ? '#FACC15' : '#F5F5F5'};color:#111111;font-weight:${(m.a || m.b) === yo ? 900 : 500}">${esc(m.a || m.b)}<br><span style="font-size:10px;color:#777777;font-weight:400">pasa directo</span></td></tr></table>`
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:${fin ? '3px solid #EAB308' : '1px solid #999999'};border-radius:6px;overflow:hidden">${lado(m, 0)}${lado(m, 1)}</table>`);
  const filas = Math.pow(2, R), ancho = Math.floor((100 - (R - 1) * 2) / R), linea = '2px solid #BBBBBB';
  let h = `<tr>${nom.map((x, r) => `<td align="center" valign="bottom" width="${ancho}%" class="lx" style="${F};font-size:10px;line-height:1.2;font-weight:800;color:#777777;padding:0 0 8px">${esc(x.replace(' de final', ''))}</td>${r < R - 1 ? '<td width="2%"></td>' : ''}`).join('')}</tr>`;
  for (let k = 0; k < filas; k++) {
    h += '<tr>';
    for (let r = 0; r < R; r++) {
      const alto = Math.pow(2, r + 1), medio = alto / 2;
      if (k % alto === 0) {
        const m = LL[r][k / alto] || {}, fin = r === R - 1, g = fin ? lista(d.podio)[0] : null;
        h += `<td rowspan="${alto}" valign="middle" width="${ancho}%" style="padding:3px 0">${fin && R > 2 ? `<div align="center" style="${F};height:112px;overflow:hidden"><div style="font-size:22px;line-height:1.2">🏆</div>${foto(ctx, g, 48, '#FACC15')}<div class="lx" style="font-size:12px;line-height:1.2;font-weight:900;color:#111111;padding-top:4px">${esc(g)}</div></div>` : ''}${caja(m, fin)}${fin && R > 2 ? '<div style="height:112px;line-height:112px;font-size:1px">&nbsp;</div>' : ''}</td>`;
      }
      if (r < R - 1 && k % medio === 0) {
        const q = (k / medio) % 4; // mitades del par de partidos: solo las dos de en medio llevan línea
        h += `<td rowspan="${medio}" width="2%" style="font-size:1px;line-height:1px;${q === 1 ? `border-top:${linea};border-right:${linea}` : q === 2 ? `border-bottom:${linea};border-right:${linea}` : ''}"><div style="height:${R > 3 ? 27 : 32}px">&nbsp;</div></td>`;
      }
    }
    h += '</tr>';
  }
  return titulo('El cuadro') + bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed">${h}</table>${d.handicap ? '<div style="font-size:13px;line-height:1.5;color:#777777;padding-top:10px">El número con <strong>+</strong> es el handicap: los puntos con los que empezó cada juego.</div>' : ''}`, '0 10px');
}

function rondasElim(ctx, d, yo) {
  const grupos = [], enCuadro = new Set(lista(d.rondas).slice(-4));
  lista(d.partidos).filter(p => !enCuadro.has(p.r)).forEach(p => { let g = grupos.find(x => x.r === p.r); if (!g) grupos.push(g = { r: p.r, ps: [] }); g.ps.push(p); });
  return grupos.map(g => {
    const final = g.r === 'Final';
    const lado = (p, k) => {
      const n = k ? p.b : p.a, gano = num(p.g) === k + 1, mio = quienes(n).includes(yo), b = `background:${mio ? '#FACC15' : '#ffffff'};${F};padding:${final ? 10 : 8}px 10px;color:${gano ? '#111111' : '#888888'}`;
      return `<tr><td style="${b};font-size:${final ? 19 : 16}px;font-weight:${gano ? 800 : 500}">${fotos(ctx, n, final ? 40 : 28, gano ? '#FACC15' : '#e5e5e5')}&nbsp; ${esc(etiqueta(n))}${marca(lista(p.h)[k])}</td>
        <td align="right" style="${b};font-size:${final ? 22 : 17}px;font-weight:900;color:${gano ? '#15803D' : '#999999'};white-space:nowrap">${p.wo ? (gano ? 'W.O.' : '') : lista(p.j).map(x => num(x[k])).join('&nbsp;&nbsp;')}</td></tr>`;
    };
    return titulo(final ? '🏆 La final' : esc(g.r)) + g.ps.map(p => bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:${final ? '3px solid #FACC15' : '1px solid #dddddd'};border-radius:10px;overflow:hidden">${lado(p, 0)}${lado(p, 1)}</table>`, '0 18px 10px')).join('');
  }).join('');
}

function tablaCarrera(ctx, d, yo) {
  const mov = f => (f.nuevo ? '<span style="color:#2563EB;font-size:9px;font-weight:800">NUEVO</span>' : num(f.sube) > 0 ? `<span style="color:#15803D;font-weight:800">▲${num(f.sube)}</span>` : num(f.sube) < 0 ? `<span style="color:#DC2626;font-weight:800">▼${-num(f.sube)}</span>` : '<span style="color:#bbbbbb">=</span>');
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:10px;overflow:hidden">
    <tr><td align="center" style="${TH}">#</td><td style="${TH}"></td><td colspan="2" style="${TH}">JUGADOR</td><td align="right" style="${TH}">3&nbsp;MESES</td><td align="right" style="${TH};padding-right:12px;color:#FACC15">TOTAL</td></tr>
    ${lista(d.filas).map((f, i) => {
      const mio = f.n === yo, b = `background:${fondo(i, mio)};${F};padding:${mio ? 14 : 8}px 5px;color:#111111`;
      return `<tr><td align="center" width="34" style="${b};font-size:${i < 3 ? 20 : 15}px;font-weight:800">${medalla(i)}</td><td align="center" width="30" style="${b};font-size:12px;white-space:nowrap">${mov(f)}</td>
        <td width="32" style="${b}">${foto(ctx, f.n, 28, mio ? '#111111' : undefined)}</td>
        <td style="${b};font-size:${mio ? 17 : 15}px;line-height:1.3;font-weight:${mio ? 900 : i < 3 ? 800 : 600}">${esc(f.n)}${mio ? ` ${TU}` : ''}${num(f.def) ? ` <span style="font-size:12px;color:${mio ? '#111111' : '#8a5a00'};white-space:nowrap">🛡 ${num(f.def)}</span>` : ''}</td>
        <td align="right" style="${b};font-size:15px;color:${mio ? '#111111;font-weight:800' : '#555555'}">${num(f.tres)}</td><td align="right" style="${b};font-size:18px;font-weight:900;padding-right:12px">${num(f.total)}</td></tr>`;
    }).join('')}</table>
    <div style="font-size:13px;line-height:1.5;color:#777777;padding-top:8px"><strong>Total</strong> es lo que llevan en la temporada ${esc(d.temporada)} y define el lugar. <strong>3 meses</strong> es lo que sumaron en ${esc(lista(d.meses).join(', '))}. 🛡 son los puntos que se defienden la próxima noche.</div>`);
}

// ---------- al final: tus números y un empujón ----------
const tiempo = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
function tarjetas(l) {
  const celda = (x, solo) => `<td ${solo ? 'colspan="2"' : 'width="50%"'} align="center" valign="middle" style="background:#222222;border-radius:12px;padding:14px 6px;${F}">
    <div style="font-size:27px;line-height:1.15;font-weight:900;color:#FACC15">${x[0]}</div><div style="font-size:14px;line-height:1.3;color:#EEEEEE;padding-top:4px">${x[1]}</div></td>`;
  let h = '';
  for (let i = 0; i < l.length; i += 2) h += `<tr>${celda(l[i], !l[i + 1])}${l[i + 1] ? celda(l[i + 1]) : ''}</tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="8" style="border-collapse:separate;border-spacing:8px">${h}</table>`;
}
function cierre(ctx, yo, encabezado, cards, grito, lineas) {
  return bloque(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#111111;border-radius:16px;border:4px solid #FACC15"><tr><td style="padding:20px 12px;${F}">
    <div align="center">${foto(ctx, yo, 64, '#FACC15')}<div style="font-size:21px;line-height:1.25;font-weight:900;color:#ffffff;padding:8px 0 12px">${encabezado}</div></div>
    ${cards.length ? tarjetas(cards) : ''}
    <div align="center" style="padding:16px 8px 2px"><div style="font-size:21px;line-height:1.3;font-weight:900;color:#FACC15">${grito}</div>
    ${lineas.filter(Boolean).map(x => `<div style="font-size:17px;line-height:1.45;color:#ffffff;padding-top:8px">${x}</div>`).join('')}</div></td></tr></table>`, '26px 18px 0');
}

const datosCierre = (enc, cards, grito, lineas) => ({ enc, cards, grito, lineas });
function numerosNoche(d, yo) {
  const anio = esc(String(d.fecha).slice(0, 4)), T = lista((d.temp || {})[yo]), que = d.tipo === 'dobles' ? 'dobles' : 'singles';
  const temporada = num(T[0]) ? `En ${anio} llevas <strong>${num(T[0]) === 1 ? '1 partido ganado' : `${num(T[0])} partidos ganados`}</strong> en ${que}${num(T[2]) >= 3600 ? ` y <strong>${tiempo(num(T[2]))}</strong> en la mesa` : ''}.` : '';
  const todos = misPartidos(d, yo), mios = todos.filter(p => !p.wo);
  if (!mios.length) return todos.length ? '' : datosCierre(`Te esperamos, ${esc(yo)}`, [], '¡Haces falta en la mesa! 🏓', [d.tipo === 'dobles' ? '' : 'Solo por venir sumas <strong>50 puntos</strong> en La Carrera.']);
  const orden = d.tipo === 'eliminatoria' ? lista(d.lugares) : lista(d.tabla).map(f => f.n);
  const lugar = n => orden.findIndex(x => etiqueta(x) === etiqueta(n)), miLugar = orden.findIndex(n => quienes(n).includes(yo));
  const x = mios.map(p => {
    const k = quienes(p.a).includes(yo) ? 0 : 1, h = lista(p.h), j = lista(p.j);
    return { rival: k ? p.a : p.b, gane: num(p.g) === k + 1, con: quienes(k ? p.b : p.a).length > 1, t: num(p.t), j: j.map(g => [num(g[k]), num(g[1 - k])]),
      pts: j.reduce((a, g) => a + Math.max(0, num(g[k]) - num(h[k])), 0), dif: j.reduce((a, g) => a + num(g[k]) - num(g[1 - k]), 0) };
  });
  const con = x[0].con, gano = x.filter(p => p.gane), med = x.filter(p => p.t > 0);
  const prom = med.length ? med.reduce((a, p) => a + p.t, 0) / med.length : 0, total = prom * x.length; // los que no se midieron cuentan como el promedio
  const cards = [];
  if (prom) cards.push([tiempo(total), 'estuviste jugando'], [`${Math.floor(Math.round(prom) / 60)}:${String(Math.round(prom) % 60).padStart(2, '0')}`, 'minutos por partido, en promedio']);
  cards.push([x.reduce((a, p) => a + p.pts, 0), con ? 'puntos hicieron juntos' : 'puntos hiciste'], gano.length ? [`${gano.length} de ${x.length}`, `partidos ${con ? 'ganaron' : 'ganaste'}`] : [x.length, `${x.length === 1 ? 'partido' : 'partidos'} ${con ? 'jugaron' : 'jugaste'}`]);
  // El empujón: siempre algo cierto de esta noche, lo mejor primero
  const marc = p => `<span style="white-space:nowrap">${p.j.map(g => `${g[0]}–${g[1]}`).join(', ')}</span>`, le = con ? 'Le ganaron' : 'Le ganaste', L = [];
  const grande = gano.map(p => ({ p, l: lugar(p.rival) })).filter(q => q.l >= 0 && q.l < miLugar).sort((a, b) => a.l - b.l)[0];
  const cerca = x.filter(p => !p.gane && p.dif >= -2 && p.j.length === 1).sort((a, b) => lugar(a.rival) - lugar(b.rival))[0];
  const paliza = [...gano].sort((a, b) => b.dif - a.dif)[0];
  if (miLugar === 0 && gano.length === x.length) L.push(`${con ? 'Nadie les pudo' : 'Nadie te pudo'} ganar en toda la noche.`);
  if (grande) L.push(`${le} a <strong>${esc(juntos(quienes(grande.p.rival)))}</strong>, que terminó en ${ord(grande.l + 1)} lugar.`.replace('terminó', quienes(grande.p.rival).length > 1 ? 'terminaron' : 'terminó'));
  if (paliza && (!grande || paliza !== grande.p)) L.push(`Tu mejor marcador: <strong>${marc(paliza)}</strong> contra ${esc(juntos(quienes(paliza.rival)))}.`);
  if (cerca) L.push(`Contra ${esc(juntos(quienes(cerca.rival)))} ${con ? 'estuvieron' : 'estuviste'} a nada: <strong>${marc(cerca)}</strong>.`);
  if (!L.length) L.push('Cada partido cuenta, y la próxima es la buena.');
  const grito = miLugar === 0 ? '¡Qué noche, el primer lugar es tuyo! 🏆' : miLugar < 3 ? '¡Al podio, qué noche! 💪' : gano.length * 2 >= x.length ? '¡Muy buena noche! 💪' : '¡Así se compite! 💪';
  return datosCierre(`Tu noche en números`, cards, grito, [...L.slice(0, 2), temporada]);
}

const PUNTOS = [100, 90, 80, 50, 40, 30, 20, 10, 5, 5]; // por lugar; venir da 50
function numerosCarrera(d, yo) {
  const l = lista(d.filas), i = l.findIndex(f => f.n === yo);
  if (i < 0) return '';
  const f = l[i], arriba = l[i - 1], abajo = l[i + 1], m = lista(f.m).map(num), mejor = m.indexOf(Math.max(...m)), o = lista(f.o).map(num);
  const cards = [[num(f.tres), 'puntos en los últimos 3 meses'], [d.noches ? `${num(f.vino)} de ${num(d.noches)}` : num(f.vino), 'noches que has venido']];
  if (m[mejor] > 0) cards.push([m[mejor], `puntos en ${esc(lista(d.meses)[mejor])}, tu mejor mes reciente`]);
  if (o[0] + o[1] + o[2]) cards.push([`<span style="font-size:20px;white-space:nowrap">${['🥇', '🥈', '🥉'].map((e, k) => (o[k] ? `${e}${o[k]}` : '')).filter(Boolean).join(' ')}</span>`, `${o[0] + o[1] + o[2] === 1 ? 'vez' : 'veces'} en el podio`]);
  let grito, meta;
  if (!arriba) { grito = '¡Vas en primer lugar! 🏆'; meta = abajo ? `${esc(abajo.n)} te sigue a <strong>${num(f.total) - num(abajo.total)} puntos</strong>. ¡A cuidarlo!` : ''; }
  else {
    const falta = num(arriba.total) - num(f.total), tope = num(f.def) ? PUNTOS.indexOf(num(f.def)) : 99;
    grito = `¡Vas por ${esc(arriba.n)}! 💪`;
    let k = -1; PUNTOS.forEach((p, q) => { if (q <= (tope < 0 ? 0 : tope) && 50 + p > falta) k = q; });
    if (falta < 50 && !num(f.def)) meta = `Está a <strong>${falta} puntos</strong>. Con solo venir la próxima noche sumas 50 y, si ${esc(arriba.n)} no suma, te pones arriba.`;
    else if (k >= 0) meta = `Está a <strong>${falta} puntos</strong>. Quedando en ${ord(k + 1)} lugar${k ? ' o mejor' : ''} la próxima noche sumas ${50 + PUNTOS[k]}${k ? ' o más' : ''} y, si ${esc(arriba.n)} no suma, te pones arriba.`;
    else meta = `Está a <strong>${falta} puntos</strong>. Ganar una noche vale 150: con ${Math.floor(falta / 150) + 1} noches así te pones arriba.`;
  }
  return datosCierre('Tu Carrera en números', cards, grito, [meta, arriba && abajo && num(f.total) > num(abajo.total) ? `Y ojo: ${esc(abajo.n)} viene ${num(f.total) - num(abajo.total)} puntos atrás.` : '']);
}

function conCierre(ctx, yo, x) { return x ? cierre(ctx, yo, x.enc, x.cards, x.grito, x.lineas) : ''; }
const tusNumeros = (ctx, d, yo) => conCierre(ctx, yo, numerosNoche(d, yo));
const tuCarrera = (ctx, d, yo) => conCierre(ctx, yo, numerosCarrera(d, yo));

// ---------- el correo de cada quien ----------
function mensajePersonal(ctx, d, yo) {
  if (d.tipo === 'ranking') {
    const l = lista(d.filas), i = l.findIndex(f => f.n === yo);
    if (i < 0) return personal(ctx, yo, 'Así va La Carrera', ['Todavía no tienes puntos esta temporada. Con venir ya sumas 50.']);
    const f = l[i], dia = `El ${fechaLarga(d.fecha, false)}`;
    return personal(ctx, yo, `Vas en ${ord(i + 1)} lugar`, [
      `<strong style="color:#FACC15;font-size:20px">${num(f.total)} puntos</strong> en la temporada.`,
      f.ult == null ? `${dia} no jugaste.` : `${dia}: <strong>${signo(f.ult)} puntos</strong>${num(f.sube) > 0 ? ` y subiste ${lugares(f.sube)} ▲` : num(f.sube) < 0 ? ` y bajaste ${lugares(-f.sube)}` : ''}.`,
      num(f.def) ? `🛡 La próxima noche defiendes <strong>${num(f.def)} puntos</strong>. Si faltas, los pierdes.` : '',
    ]);
  }
  const orden = d.tipo === 'eliminatoria' ? lista(d.lugares) : lista(d.tabla).map(f => f.n);
  const i = orden.findIndex(n => quienes(n).includes(yo));
  if (i < 0) return personal(ctx, yo, 'Esta vez no jugaste', ['Aquí está cómo quedó la noche.']);
  const f = lista(d.tabla)[i], con = quienes(orden[i]).filter(n => n !== yo);
  return personal(ctx, yo, i === 0 ? `🏆 ¡${con.length ? 'Ganaron' : 'Ganaste'}!` : `${ord(i + 1)} lugar`, [
    con.length ? `Jugaste con <strong>${juntos(con.map(esc))}</strong>.` : '',
    f ? (num(f.g) ? `${con.length ? 'Ganaron' : 'Ganaste'} <strong>${num(f.g)} de ${plural(num(f.g) + num(f.p), 'partido')}</strong>.` : `${con.length ? 'Jugaron' : 'Jugaste'} <strong>${plural(num(f.p), 'partido')}</strong>. ¡La próxima es la buena!`) : '',
  ]);
}

// ---------- cumpleaños que vienen (los siguientes 14 días desde la noche) ----------
// Se calcula en el worker con las fichas al día; va en todos los correos.
export function cumplesProximos(J, arch, fecha) {
  const [y, m, d] = String(fecha || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  const base = Date.UTC(y, m - 1, d), DIA = 864e5, dow = new Date(base).getUTCDay();
  const martes = (2 - dow + 7) % 7 || 7; // días a la próxima noche de ping pong
  const l = [];
  for (const [n, j] of Object.entries(J || {})) {
    if (!j || !j.cumple || n.includes('/') || ((arch || {})[n] || {}).si) continue;
    const [mm, dd] = String(j.cumple).split('-').map(Number);
    if (!mm || !dd) continue;
    let t = Date.UTC(y, mm - 1, dd);
    if (t < base) t = Date.UTC(y + 1, mm - 1, dd);
    const f = new Date(t);
    l.push({ n, dias: Math.round((t - base) / DIA), f: `${DIAS[f.getUTCDay()]} ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]}` });
  }
  l.sort((a, b) => a.dias - b.dias || a.n.localeCompare(b.n));
  const fm = new Date(base + martes * DIA);
  return { martes, fMartes: `martes ${fm.getUTCDate()} de ${MESES[fm.getUTCMonth()]}`, prox: l.filter(x => x.dias <= 14), sig: l[0] || null, con: l.map(x => x.n) };
}
const faltan = x => (x.dias === 0 ? '¡es HOY!' : `${x.dias === 1 ? 'falta 1 día' : `faltan ${x.dias} días`}`);
function lineasCumples(ctx, yo) {
  const c = ctx.cumples;
  if (!c) return null;
  const esta = c.prox.filter(x => x.dias <= c.martes), sigue = c.prox.filter(x => x.dias > c.martes);
  const fila = x => `${x.n}${x.n === yo ? ' (TÚ)' : ''} · ${x.f} · ${faltan(x)}${x.dias === c.martes ? ' · cae en martes' : ''}`;
  const L = [];
  if (esta.length) L.push(`Antes del ${c.fMartes}:`, ...esta.map(fila));
  if (sigue.length) L.push('La siguiente semana:', ...sigue.map(fila));
  if (!c.prox.length) L.push(c.sig ? `No hay cumpleaños en las próximas dos semanas. El que sigue: ${fila(c.sig)}.` : 'Todavía nadie ha puesto su cumpleaños.');
  if (!c.con.includes(yo)) L.push('¿Y el tuyo? Ponlo en tu ficha y te festejamos.');
  return L;
}
function bloqueCumples(ctx, yo) {
  const c = ctx.cumples;
  if (!c) return '';
  const ficha = `${ctx.form}?l=${ctx.token}&j=${encodeURIComponent((ctx.alias || {})[yo] || yo)}`;
  const fila = x => `<tr><td width="46" style="padding:6px 0">${foto(ctx, x.n, 38)}</td>
    <td style="padding:6px 8px;${F};font-size:16px;line-height:1.3;color:#111111"><strong>${esc(x.n)}</strong>${x.n === yo ? ` ${TU}` : ''}<div style="font-size:14px;color:#666666">${esc(mayus(x.f))}</div></td>
    <td align="right" style="padding:6px 0;${F};white-space:nowrap;line-height:1.2">${x.dias === 0 ? '<span style="background:#DC2626;color:#ffffff;border-radius:8px;padding:3px 9px;font-size:13px;font-weight:900">🎉 ¡ES HOY!</span>'
      : `<div style="font-size:12px;color:#888888">${x.dias === 1 ? 'falta' : 'faltan'}</div><div style="font-size:22px;font-weight:900;color:#111111">${x.dias}</div><div style="font-size:12px;color:#888888">${x.dias === 1 ? 'día' : 'días'}</div>${x.dias === c.martes ? '<div style="padding-top:4px"><span style="background:#FACC15;color:#111111;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:900">🏓 cae en martes</span></div>' : ''}`}</td></tr>`;
  const grupo = (t, l) => (l.length ? `<div style="font-size:13px;font-weight:800;color:#888888;padding:10px 0 2px">${t}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${l.map(fila).join('')}</table>` : '');
  const esta = c.prox.filter(x => x.dias <= c.martes), sigue = c.prox.filter(x => x.dias > c.martes);
  const vacio = !c.prox.length ? (c.sig ? `<div style="font-size:15px;color:#555555;padding:4px 0 2px">No hay cumpleaños en las próximas dos semanas. El que sigue:</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${fila(c.sig)}</table>` : '<div style="font-size:15px;color:#555555">Todavía nadie ha puesto su cumpleaños.</div>') : '';
  const tuyo = !c.con.includes(yo) ? `<div style="font-size:14px;color:#555555;padding-top:10px">¿Y el tuyo? <a href="${esc(ficha)}" style="color:#111111;font-weight:700">Ponlo en tu ficha</a> y te festejamos.</div>` : '';
  return titulo('🎂 Cumpleaños que vienen') + bloque(`<div style="border:2px solid #FACC15;border-radius:14px;padding:6px 14px 12px">${grupo(`ANTES DEL ${esc(c.fMartes.toUpperCase())}`, esta)}${grupo('LA SIGUIENTE SEMANA', sigue)}${vacio}${tuyo}</div>`);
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
    ? mensajePersonal(ctx, d, yo) + titulo(`La tabla general · temporada ${esc(d.temporada)}`) + tablaCarrera(ctx, d, yo)
    : mensajePersonal(ctx, d, yo) + podio(ctx, lista(d.podio), yo)
      + (d.tipo === 'eliminatoria' ? cuadroElim(ctx, d, yo) + tusPartidos(d, yo) + rondasElim(ctx, d, yo) : titulo('Así quedó la tabla') + tablaResultados(ctx, d, yo) + tusPartidos(d, yo))
      + datosNoche(d);
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(asunto(d, yo))}</title><style>@media (min-width:560px){.lx{font-size:14px!important}}</style></head>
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
  ${bloqueCumples(ctx, yo)}
  ${ctx.conPdf ? bloque(`<div style="background:#F5F5F5;border-radius:10px;padding:14px 16px;font-size:15px;line-height:1.5;color:#333333">📎 Va adjunto el <strong>PDF</strong> ${d.tipo === 'ranking' ? 'con los puntos mes por mes' : d.tipo === 'eliminatoria' ? 'con el cuadro completo' : 'con todos los marcadores, quién contra quién'}. Listo para guardarse o imprimirse.</div>`, '26px 18px 0') : ''}
  ${d.tipo === 'ranking' ? tuCarrera(ctx, d, yo) : tusNumeros(ctx, d, yo)}
  <tr><td align="center" style="padding:24px 24px 26px;${F};font-size:13px;line-height:1.6;color:#777777">Lo recibes por ser parte del grupo Ping Pong XTMO.<br><a href="${esc(pref)}" style="color:#111111;font-weight:700">Elegir qué correos quiero recibir</a></td></tr>
</table></td></tr></table></body></html>`;
}

// ---------- versión sencilla (Yahoo, Prodigy y correos viejos) y texto llano ----------
// Los mismos datos, sin fotos ni tablas: lo esencial para cada quien. Va como
// parte de texto en TODOS los correos (el programa que no lee lo completo lo usa)
// y como el correo mismo para los proveedores que muestran mal lo completo.
const SENCILLO = /(^|\.)(yahoo\.[a-z]{2,3}(?:\.[a-z]{2})?|ymail\.com|rocketmail\.com|prodigy\.net\.mx|prodigymovil\.com|infinitummail\.com|telmexmail\.com|terra\.com(\.mx)?|aol\.com|att\.net|sbcglobal\.net|bellsouth\.net|netscape\.net|compuserve\.com)$/i;
export const esSencillo = correo => SENCILLO.test(String(correo || '').split('@').pop());
const llano = s => String(s == null ? '' : s).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const marcador = (p, k) => (p.wo ? 'W.O.' : lista(p.j).map(x => `${num(x[k])}-${num(x[1 - k])}`).join(', '));

// [{ t: título, l: [renglones] }]
function piezasSencillas(d, yo, ctx = {}) {
  const S = [], add = (t, l) => { l = l.filter(Boolean); if (l.length) S.push({ t, l }); };
  const cumples = () => { const l = lineasCumples(ctx, yo); if (l) add('Cumpleaños que vienen', l); };
  if (d.tipo === 'ranking') {
    const l = lista(d.filas), i = l.findIndex(f => f.n === yo), f = l[i];
    add('', i < 0 ? [`${yo}: todavía no tienes puntos esta temporada. Con venir ya sumas 50.`]
      : [`${yo}: vas en ${ord(i + 1)} lugar con ${num(f.total)} puntos.`, f.ult == null ? '' : `Esta noche: ${signo(f.ult)} puntos.`, num(f.def) ? `La próxima noche defiendes ${num(f.def)} puntos. Si faltas, los pierdes.` : '']);
    const ver = new Set([0, 1, 2, 3, 4, i - 1, i, i + 1]);
    add(`La tabla · temporada ${d.temporada}`, l.map((x, k) => (ver.has(k) ? `${ord(k + 1)}  ${x.n}${k === i ? ' (TÚ)' : ''} · ${num(x.total)} puntos` : k === 5 && i > 6 ? '…' : '')));
    const x = numerosCarrera(d, yo);
    if (x) add(llano(x.enc), [...x.cards.map(c => `${llano(c[0])} ${llano(c[1])}`), llano(x.grito), ...x.lineas.map(llano)]);
    cumples();
    return S;
  }
  const orden = d.tipo === 'eliminatoria' ? lista(d.lugares) : lista(d.tabla).map(f => f.n);
  const i = orden.findIndex(n => quienes(n).includes(yo)), f = lista(d.tabla)[i], con = i < 0 ? [] : quienes(orden[i]).filter(n => n !== yo);
  add('', i < 0 ? [`${yo}: esta vez no jugaste. Así quedó la noche.`]
    : [`${yo}: ${i === 0 ? `¡${con.length ? 'ganaron' : 'ganaste'}! Primer lugar.` : `${ord(i + 1)} lugar.`}`, con.length ? `Jugaste con ${juntos(con)}.` : '',
      f ? `${con.length ? 'Ganaron' : 'Ganaste'} ${num(f.g)} de ${plural(num(f.g) + num(f.p), 'partido')}.` : '']);
  add('El podio', lista(d.podio).map((n, k) => `${ord(k + 1)}  ${juntos(quienes(n))}`));
  if (d.tipo === 'eliminatoria') { const fin = lista(d.partidos).find(p => p.r === 'Final'); if (fin) add('La final', [`${etiqueta(num(fin.g) === 1 ? fin.a : fin.b)} le ganó a ${etiqueta(num(fin.g) === 1 ? fin.b : fin.a)}: ${marcador(fin, num(fin.g) === 1 ? 0 : 1)}`]); }
  const mios = misPartidos(d, yo);
  if (d.tipo === 'eliminatoria') mios.reverse();
  add(d.tipo === 'eliminatoria' ? 'Tu camino' : 'Tus partidos', mios.map(p => { const k = quienes(p.a).includes(yo) ? 0 : 1, gane = num(p.g) === k + 1;
    return `${gane ? 'Ganaste' : 'Perdiste'} ${marcador(p, k)} vs ${etiqueta(k ? p.a : p.b)}${p.r && d.tipo === 'eliminatoria' ? ` (${p.r})` : ''}`; }));
  const x = numerosNoche(d, yo);
  if (x) add(llano(x.enc), [...x.cards.map(c => `${llano(c[0])} ${llano(c[1])}`), llano(x.grito), ...x.lineas.map(llano)]);
  cumples();
  return S;
}
function cabezaSencilla(d) {
  const extra = d.tipo === 'eliminatoria' ? (d.handicap ? 'CON HANDICAP' : 'SIN HANDICAP') : String(d.modalidad || '').toUpperCase();
  return ['PING PONG EXTREMO', mayus(fechaLarga(d.fecha)), `${NOMBRE[d.tipo]}${extra ? ` · ${extra}` : ''}`];
}
const LEYENDA = ['Te llegó la versión sencilla.', 'El formato se escoge según varios factores, sobre todo tu proveedor de correo: algunos, como Yahoo o Prodigy, no muestran bien las fotos ni las tablas.', 'Si quieres que el correo mejore, cámbiate a Gmail y cambia tu correo en tu ficha. Ahí te llega completo, con fotos, tablas y el cuadro.'];

export function textoCorreo(d, yo, ctx, sencillo) {
  const pref = `${ctx.form}?l=${ctx.token}&j=${encodeURIComponent((ctx.alias || {})[yo] || yo)}&correos=1`;
  const out = [...cabezaSencilla(d), d.detalle || '', ''];
  piezasSencillas(d, yo, ctx).forEach(s => { if (s.t) out.push(s.t.toUpperCase()); out.push(...s.l, ''); });
  if (ctx.conPdf) out.push('En el PDF adjunto van las tablas completas, listas para guardarse o imprimirse.', '');
  if (sencillo) out.push(...LEYENDA, '');
  out.push(`Cambia tu correo o elige qué correos quieres recibir: ${pref}`);
  return out.join('\n');
}
export function htmlSencillo(d, yo, ctx) {
  const pref = `${ctx.form}?l=${ctx.token}&j=${encodeURIComponent((ctx.alias || {})[yo] || yo)}&correos=1`, [a, b, c] = cabezaSencilla(d);
  const P = (x, s = '') => `<p style="margin:0 0 8px;font-size:17px;line-height:1.5;color:#111111${s}">${x}</p>`;
  const cuerpo = piezasSencillas(d, yo, ctx).map((s, k) => (s.t ? `<p style="margin:22px 0 8px;font-size:14px;font-weight:bold;letter-spacing:1px;color:#8a5a00">${esc(s.t.toUpperCase())}</p>` : '')
    + s.l.map((x, q) => P(esc(x).replace(/\(TÚ\)/, '<b>(TÚ)</b>'), k === 0 && q === 0 ? ';font-size:21px;font-weight:bold' : '')).join('')).join('');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(asunto(d, yo))}</title></head>
<body style="margin:0;padding:0;background:#ffffff"><div style="max-width:600px;margin:0 auto;padding:18px 16px;font-family:Arial,Helvetica,sans-serif">
${P(`<b>${a}</b>`, ';font-size:22px;letter-spacing:1px')}${P(esc(b), ';color:#444444')}${P(`<b>${esc(c)}</b>`)}${d.detalle ? P(esc(d.detalle), ';font-size:15px;color:#666666') : ''}
<hr style="border:0;border-top:2px solid #111111;margin:14px 0 18px">${cuerpo}
${ctx.conPdf ? P('📎 En el PDF adjunto van las tablas completas, listas para guardarse o imprimirse.', ';margin-top:22px') : ''}
<div style="margin-top:24px;padding:14px 16px;border:2px solid #111111;font-size:16px;line-height:1.5;color:#111111">${LEYENDA.map((x, k) => `<p style="margin:0 0 8px">${k === 2 ? `<b>${esc(x)}</b>` : esc(x)}</p>`).join('')}<p style="margin:0"><a href="${esc(pref)}" style="color:#111111;font-weight:bold">Cambiar mi correo o elegir qué correos recibo</a></p></div>
</div></body></html>`;
}

// ---------- validación y envío ----------
export function datosValidos(d) {
  if (!d || typeof d !== 'object' || !TIPOS.includes(d.tipo) || !fechaLarga(d.fecha)) return false;
  if (d.tipo === 'ranking') return lista(d.filas).length > 0;
  return lista(d.podio).length > 0 && lista(d.partidos).length > 0;
}

export async function enviarUno(llave, { para, nombre, llaveNombre, d, pdf, ctx, responderA, prueba, idem, formato }) {
  const baja = `${ctx.base}/api/perfil/${ctx.token}/baja/${encodeURIComponent(llaveNombre || nombre)}?tipo=${d.tipo}`;
  const sencillo = formato ? formato === 'sencillo' : esSencillo(para), c = { ...ctx, conPdf: !!pdf };
  const cuerpo = {
    from: 'Ping Pong XTMO <pingpong@capitaltorreon.com>',
    to: [para],
    reply_to: responderA || undefined,
    subject: (prueba ? '[MUESTRA] ' : '') + asunto(d, nombre),
    html: sencillo ? htmlSencillo(d, nombre, c) : htmlCorreo(d, nombre, c),
    text: textoCorreo(d, nombre, c, sencillo),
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
