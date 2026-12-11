'use strict';
/* QR Directo · Juano Labs · @diegx_xd_gl — el QR se genera en tu navegador. */
const $ = id => document.getElementById(id);
const cv = $('qr'), ctx = cv.getContext('2d');
const ECC = { L: 1, M: 0, Q: 3, H: 2 };

const TIPOS = {
  'Enlace': { icon: '🔗', campos: [['url', 'Enlace', 'https://', 'url']], armar: v => normUrl(v.url) },
  'Instagram': { icon: '📸', campos: [['ig', 'Usuario de Instagram', '@tu_usuario', 'text']], armar: v => { const u = v.ig.replace(/^@/, '').trim(); return u && /^[\w.]{1,30}$/.test(u) ? 'https://www.instagram.com/' + u + '/' : ''; } },
  'WhatsApp': { icon: '💬', campos: [['tel', 'Número con código de país', '593991234567', 'tel'], ['msg', 'Mensaje inicial (opcional)', 'Hola, vi tu QR 👋', 'text']],
    armar: v => { const n = v.tel.replace(/\D/g, ''); return n.length >= 8 ? 'https://wa.me/' + n + (v.msg ? '?text=' + encodeURIComponent(v.msg) : '') : ''; } },
  'Wi-Fi': { icon: '📶', campos: [['ssid', 'Nombre de la red', 'MiCasa', 'text'], ['pass', 'Contraseña', '', 'text']],
    armar: v => { const e = s => s.replace(/([\\;,:"])/g, '\\$1'); return v.ssid ? 'WIFI:T:' + (v.pass ? 'WPA' : 'nopass') + ';S:' + e(v.ssid) + ';P:' + e(v.pass) + ';;' : ''; } },
  'Texto': { icon: '📝', campos: [['txt', 'Texto', 'Escribe lo que quieras', 'textarea']], armar: v => v.txt.trim() }
};
const st = { tipo: 'Enlace', valores: { url: 'https://www.instagram.com/' + 'diegx_xd_gl/' }, estilo: 'redondo', marco: 'ESCANÉAME', logo: null, matriz: null, texto: '' };

function normUrl(s) {
  s = s.trim(); if (!s) return '';
  if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}

/* ---------- UI ---------- */
$('tipos').replaceChildren(...Object.entries(TIPOS).map(([k, t]) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t.icon + ' ' + k; b.setAttribute('aria-pressed', String(k === st.tipo));
  b.onclick = () => { st.tipo = k; $('tipos').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); campos(); actualizar(); };
  return b;
}));
function campos() {
  $('campos').replaceChildren(...TIPOS[st.tipo].campos.map(([id, label, ph, type]) => {
    const w = document.createElement('div'), l = document.createElement('label'), i = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    l.className = 'l'; l.htmlFor = 'f-' + id; l.textContent = label;
    i.id = 'f-' + id; i.className = 'in'; i.placeholder = ph; if (type !== 'textarea') i.type = type; i.maxLength = 900;
    i.value = st.valores[id] || ''; i.oninput = () => { st.valores[id] = i.value; actualizar(); };
    w.append(l, i); return w;
  }));
}
function grupo(id, key) {
  $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st[key] = b.dataset.v; $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); dibujar(); });
}
grupo('estilos', 'estilo'); grupo('marcos', 'marco');
['c1', 'c2', 'bg', 'degradado'].forEach(id => $(id).addEventListener('input', dibujar));
$('logo').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const im = new Image(); im.onload = () => { st.logo = im; $('quitarLogo').hidden = false; actualizar(); }; im.src = URL.createObjectURL(f);
};
$('quitarLogo').onclick = () => { st.logo = null; $('logo').value = ''; $('quitarLogo').hidden = true; actualizar(); };

/* ---------- QR ---------- */
const utf8 = s => unescape(encodeURIComponent(s));
function actualizar() {
  const texto = TIPOS[st.tipo].armar(Object.assign(Object.fromEntries(TIPOS[st.tipo].campos.map(([id]) => [id, ''])), st.valores));
  st.texto = texto;
  if (!texto) { st.matriz = null; $('aviso').textContent = 'Completa los datos para generar tu QR.'; dibujar(); return; }
  try {
    const qr = new globalThis.JuanoQRCode(-1, st.logo ? ECC.H : ECC.Q);
    qr.addData(utf8(texto)); qr.make();
    const n = qr.getModuleCount(); st.matriz = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
    $('aviso').textContent = '';
  } catch { st.matriz = null; $('aviso').textContent = 'Es demasiado largo para un QR. Acórtalo un poco.'; }
  dibujar(); cv.classList.remove('pop'); void cv.offsetWidth; cv.classList.add('pop');
}
const enOjo = (r, c, n) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
const enLogo = (r, c, n) => { if (!st.logo) return false; const a = Math.floor(n * .36), s = Math.floor((n - a) / 2); return r >= s && r < s + a && c >= s && c < s + a; };

function dibujar() {
  const W = cv.width, H = cv.height;
  const c1 = $('c1').value, c2 = $('degradado').checked ? $('c2').value : c1, bg = $('bg').value;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = st.marco ? c1 : bg; JL.rr(ctx, 0, 0, W, H, W * .06); ctx.fill();
  if (!st.matriz) { ctx.fillStyle = bg; JL.rr(ctx, W * .05, W * .05, W * .9, H * (st.marco ? .76 : .9), W * .04); ctx.fill(); return; }
  const marcoH = st.marco ? H * .15 : 0, inner = W * (st.marco ? .82 : .9), ix = (W - inner) / 2, iy = st.marco ? W * .05 : (H - inner) / 2;
  ctx.fillStyle = bg; JL.rr(ctx, ix, iy, inner, inner, W * .045); ctx.fill();
  const n = st.matriz.length, q = inner * .08, m = (inner - q * 2) / n, ox = ix + q, oy = iy + q;
  const g = ctx.createLinearGradient(ox, oy, ox + m * n, oy + m * n); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!st.matriz[r][c] || enOjo(r, c, n) || enLogo(r, c, n)) continue;
    const x = ox + c * m, y = oy + r * m;
    if (st.estilo === 'redondo') { ctx.beginPath(); ctx.arc(x + m / 2, y + m / 2, m * .46, 0, Math.PI * 2); ctx.fill(); }
    else if (st.estilo === 'suave') { JL.rr(ctx, x + m * .06, y + m * .06, m * .88, m * .88, m * .3); ctx.fill(); }
    else ctx.fillRect(x, y, m + .5, m + .5);
  }
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r, c]) => {
    const x = ox + c * m, y = oy + r * m, rad = st.estilo === 'cuadrado' ? 0 : m * 1.8;
    ctx.fillStyle = g; JL.rr(ctx, x, y, 7 * m, 7 * m, rad); ctx.fill();
    ctx.fillStyle = bg; JL.rr(ctx, x + m, y + m, 5 * m, 5 * m, rad * .7); ctx.fill();
    ctx.fillStyle = g; JL.rr(ctx, x + 2 * m, y + 2 * m, 3 * m, 3 * m, rad * .5); ctx.fill();
  });
  if (st.logo) {
    const a = Math.floor(n * .36) * m, lx = ox + (n * m - a) / 2, ly = oy + (n * m - a) / 2, p = m * .9;
    ctx.fillStyle = bg; JL.rr(ctx, lx, ly, a, a, a * .2); ctx.fill();
    const im = st.logo, k = Math.min((a - 2 * p) / im.width, (a - 2 * p) / im.height);
    ctx.save(); JL.rr(ctx, lx + p, ly + p, a - 2 * p, a - 2 * p, a * .14); ctx.clip();
    ctx.drawImage(im, lx + (a - im.width * k) / 2, ly + (a - im.height * k) / 2, im.width * k, im.height * k); ctx.restore();
  }
  if (st.marco) {
    ctx.fillStyle = JL_tinta(c1); ctx.textAlign = 'center'; ctx.font = '900 ' + Math.round(W * .085) + 'px system-ui,sans-serif';
    ctx.fillText(st.marco, W / 2, iy + inner + (H - iy - inner) / 2 + W * .03);
  }
  // avisos de legibilidad
  const ratio = contraste(c1, bg), ratio2 = contraste(c2, bg);
  if (Math.min(ratio, ratio2) < 3) $('aviso').textContent = '⚠️ Poco contraste entre el QR y el fondo: algunos celulares podrían no leerlo.';
  else if (!$('aviso').textContent.startsWith('Es demasiado')) $('aviso').textContent = '';
}
function lum(hex) { const v = parseInt(hex.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255].map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0); }
function contraste(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }
function JL_tinta(hex) { return lum(hex) > .4 ? '#111111' : '#ffffff'; }

/* ---------- exportar ---------- */
$('png').onclick = () => { if (!st.matriz) return JL.toast('Primero completa los datos'); JL.download(cv, 'qr-' + st.tipo.toLowerCase() + '.png'); JL.confetti(60); };
$('compartir').onclick = () => { if (!st.matriz) return JL.toast('Primero completa los datos'); JL.shareImage(cv, 'mi-qr.png', 'Mi QR, hecho con QR Directo'); };
$('svg').onclick = () => {
  if (!st.matriz) return JL.toast('Primero completa los datos');
  const n = st.matriz.length, q = 4, S = n + q * 2, c1 = $('c1').value, c2 = $('degradado').checked ? $('c2').value : c1, bg = $('bg').value;
  let p = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!st.matriz[r][c] || enOjo(r, c, n) || enLogo(r, c, n)) continue;
    const x = c + q, y = r + q;
    p += st.estilo === 'redondo' ? '<circle cx="' + (x + .5) + '" cy="' + (y + .5) + '" r=".46"/>' : st.estilo === 'suave' ? '<rect x="' + (x + .06) + '" y="' + (y + .06) + '" width=".88" height=".88" rx=".3"/>' : '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
  }
  const rad = st.estilo === 'cuadrado' ? 0 : 1.8;
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r, c]) => {
    const x = c + q, y = r + q;
    p += '<path fill-rule="evenodd" d="M' + x + ' ' + y + 'h7v7h-7zM' + (x + 1) + ' ' + (y + 1) + 'v5h5v-5z"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" rx="' + rad * .5 + '"/>';
  });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + S + ' ' + S + '" shape-rendering="geometricPrecision"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="' + S + '" height="' + S + '" fill="' + bg + '"/><g fill="url(#g)">' + p + '</g></svg>';
  JL.download(new Blob([svg], { type: 'image/svg+xml' }), 'qr-' + st.tipo.toLowerCase() + '.svg');
};

campos(); actualizar();
