// Desenho das cartas e da bomba do Jogo das Mentiras (vetor, cores sólidas).
// Carta: 32x46 unidades, como as outras cartas da plataforma.
import { roundRect, circle, FONT } from '../../ui/gfx.js';
import { CARDS } from './rules.js';

export const MW = 32;
export const MH = 46;

export const SYM_COLOR = {
  sol: { base: '#f6b21a', line: '#b8760a', soft: '#fff3d1' },
  lua: { base: '#3b7fe0', line: '#1f4f9e', soft: '#e3eeff' },
  estrela: { base: '#ff6fa5', line: '#c43f76', soft: '#ffe6f0' },
  curinga: { base: '#1f9d63', line: '#17804f', soft: '#e3f5ea' },
};

// Cores dos 6 fios (as mesmas dos botões de cortar).
export const WIRE_COLORS = ['#e0403a', '#3b7fe0', '#f6b21a', '#1f9d63', '#ff6fa5', '#f08a24'];

/** Símbolo centrado em (cx, cy), raio r. */
export function drawSymbol(g, sym, cx, cy, r) {
  const c = SYM_COLOR[sym] || SYM_COLOR.sol;
  g.save();
  g.lineJoin = 'round';
  g.lineWidth = Math.max(0.6, r * 0.12);
  g.strokeStyle = c.line;
  g.fillStyle = c.base;
  if (sym === 'sol') {
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const b1 = a - 0.22; const b2 = a + 0.22;
      g.moveTo(cx + Math.cos(b1) * r * 0.62, cy + Math.sin(b1) * r * 0.62);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.lineTo(cx + Math.cos(b2) * r * 0.62, cy + Math.sin(b2) * r * 0.62);
    }
    g.closePath();
    g.fill(); g.stroke();
    circle(g, cx, cy, r * 0.55); g.fill(); g.stroke();
  } else if (sym === 'lua') {
    g.beginPath();
    g.rect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    g.arc(cx + r * 0.5, cy - r * 0.28, r * 0.78, 0, Math.PI * 2, true);
    g.clip('evenodd');
    circle(g, cx, cy, r * 0.9); g.fill(); g.stroke();
  } else if (sym === 'estrela') {
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const rr = k % 2 ? r * 0.44 : r;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + r * 0.06);
    }
    g.closePath();
    g.fill(); g.stroke();
  } else {
    // Curinga: os três símbolos juntos.
    drawSymbol(g, 'sol', cx, cy - r * 0.5, r * 0.5);
    drawSymbol(g, 'lua', cx - r * 0.52, cy + r * 0.42, r * 0.5);
    drawSymbol(g, 'estrela', cx + r * 0.52, cy + r * 0.42, r * 0.5);
  }
  g.restore();
}

/**
 * Carta no canto (x, y). card = id (0-19) ou símbolo ('sol'...).
 * opts: back, glow (cor do contorno), dim, mark ('ok' | 'bad'), lift.
 */
export function drawMCard(g, x, y, card, { back = false, glow = null, dim = false, mark = null } = {}) {
  const sym = typeof card === 'number' ? CARDS[card] : card;
  g.save();
  roundRect(g, x + 0.6, y + 1.4, MW, MH, 4); g.fillStyle = 'rgba(20,60,40,.25)'; g.fill();
  if (glow) {
    roundRect(g, x - 2, y - 2, MW + 4, MH + 4, 6); g.fillStyle = glow; g.fill();
  }
  if (back) {
    roundRect(g, x, y, MW, MH, 4); g.fillStyle = '#17804f'; g.fill();
    roundRect(g, x + 2.5, y + 2.5, MW - 5, MH - 5, 2.5); g.fillStyle = '#1f9d63'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.8;
    g.beginPath();
    for (let k = -4; k < 8; k++) { g.moveTo(x + 2.5 + k * 6, y + 2.5); g.lineTo(x + 2.5 + k * 6 + 41, y + MH - 2.5); }
    g.save(); roundRect(g, x + 2.5, y + 2.5, MW - 5, MH - 5, 2.5); g.clip(); g.stroke(); g.restore();
    circle(g, x + MW / 2, y + MH / 2, 8.5); g.fillStyle = '#ffffff'; g.fill();
    g.font = `700 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#17804f'; g.fillText('?', x + MW / 2, y + MH / 2 + 0.8);
  } else {
    const c = SYM_COLOR[sym];
    roundRect(g, x, y, MW, MH, 4); g.fillStyle = c.line; g.fill();
    roundRect(g, x + 1.2, y + 1.2, MW - 2.4, MH - 2.4, 3); g.fillStyle = '#ffffff'; g.fill();
    roundRect(g, x + 3, y + 3, MW - 6, MH - 6, 2.5); g.fillStyle = c.soft; g.fill();
    drawSymbol(g, sym, x + MW / 2, y + MH / 2, sym === 'curinga' ? 11 : 10);
    if (sym !== 'curinga') {
      drawSymbol(g, sym, x + 7, y + 7.5, 3.4);
      drawSymbol(g, sym, x + MW - 7, y + MH - 7.5, 3.4);
    }
  }
  if (dim) { roundRect(g, x, y, MW, MH, 4); g.fillStyle = 'rgba(243,248,244,.6)'; g.fill(); }
  if (mark) {
    const ok = mark === 'ok';
    circle(g, x + MW - 4, y + 4, 6.5); g.fillStyle = ok ? '#1f9d63' : '#e0403a'; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (ok) { g.moveTo(x + MW - 7, y + 4); g.lineTo(x + MW - 4.6, y + 6.4); g.lineTo(x + MW - 1, y + 1.8); }
    else { g.moveTo(x + MW - 6.5, y + 1.5); g.lineTo(x + MW - 1.5, y + 6.5); g.moveTo(x + MW - 1.5, y + 1.5); g.lineTo(x + MW - 6.5, y + 6.5); }
    g.stroke();
  }
  g.restore();
}

/**
 * Bomba: caixa com 6 fios coloridos na frente. (x, y) = canto; w x h.
 * cut: fios cortados; lethal: fio que explode (só se conhecido); hot: fio
 * recém-cortado (destaque).
 */
export function drawBomb(g, x, y, w, h, { cut = [], lethal = null, hot = null, boom = false } = {}) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Pavio e faísca.
  g.strokeStyle = '#7a5a3c'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x + w - 8, y + 2); g.quadraticCurveTo(x + w - 2, y - 8, x + w + 4, y - 6); g.stroke();
  if (!boom) {
    g.fillStyle = '#f6b21a';
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.beginPath(); g.moveTo(x + w + 4, y - 6); g.lineTo(x + w + 4 + Math.cos(a) * 4, y - 6 + Math.sin(a) * 4); g.lineWidth = 1.2; g.strokeStyle = '#f6b21a'; g.stroke();
    }
  }
  // Corpo.
  roundRect(g, x, y + 1.5, w, h, 6); g.fillStyle = 'rgba(20,40,30,.25)'; g.fill();
  roundRect(g, x, y, w, h, 6); g.fillStyle = '#2f3d36'; g.fill();
  roundRect(g, x + 3, y + 3, w - 6, h - 6, 4); g.fillStyle = '#44554c'; g.fill();
  // Fios: alças verticais lado a lado.
  const n = WIRE_COLORS.length;
  const step = (w - 12) / n;
  for (let i = 0; i < n; i++) {
    const cx = x + 6 + step * (i + 0.5);
    const top = y + 5; const bot = y + h - 5;
    const isCut = cut.includes(i);
    g.lineWidth = Math.max(1.6, step * 0.42);
    g.strokeStyle = WIRE_COLORS[i];
    if (!isCut) {
      g.beginPath(); g.moveTo(cx, top); g.bezierCurveTo(cx - step * 0.35, top + (bot - top) * 0.35, cx + step * 0.35, top + (bot - top) * 0.65, cx, bot); g.stroke();
    } else {
      const mid = (top + bot) / 2;
      g.beginPath(); g.moveTo(cx, top); g.lineTo(cx - 1, mid - 3); g.moveTo(cx + 1, mid + 3); g.lineTo(cx, bot); g.stroke();
    }
    if (hot === i) {
      g.lineWidth = 1.2; g.strokeStyle = '#ffffff';
      circle(g, cx, (top + bot) / 2, step * 0.55); g.stroke();
    }
    if (lethal === i) {
      g.fillStyle = '#e0403a';
      circle(g, cx, bot + 0.5, 2.2); g.fill();
    }
    // Terminais.
    g.fillStyle = '#c9d6cf';
    g.fillRect(cx - step * 0.3, top - 1.5, step * 0.6, 2.4);
    g.fillRect(cx - step * 0.3, bot - 1, step * 0.6, 2.4);
  }
  g.restore();
}

/** Explosão estilizada centrada em (cx, cy). k = 0..1 (crescendo). */
export function drawBlast(g, cx, cy, r, k = 1) {
  g.save();
  const layers = [['#f6b21a', 1], ['#f08a24', 0.72], ['#e0403a', 0.46]];
  for (const [col, f] of layers) {
    g.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rr = r * f * k * (i % 2 ? 0.62 : 1);
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath(); g.fillStyle = col; g.fill();
  }
  g.restore();
}
