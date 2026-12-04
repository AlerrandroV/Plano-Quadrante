// Baralho francês em pixel art, usado pelo Pife, Poker e Solitário.
// Carta "code": 0..51 = naipe * 13 + (valor - 1); 52 = curinga.
// Naipes na ordem da plataforma: Ouros, Paus, Copas, Espadas.
//
// Cada carta é desenhada em 64x92 pixels (o dobro do tamanho em que ela
// aparece na mesa, 32x46): continua pixelada, mas com espaço para naipes
// bem diferentes (paus com três folhas redondas, espadas pontuda), os
// "pips" de verdade nas cartas de número e figuras no Valete, Dama e Rei.
// As mesas usam canvas em 2x (hiCanvas) para aproveitar esse detalhe.
import { PAL, GOLD, mix, roundRect, circle, outlinedText, cacheMap, makeCanvas, FONT } from './gfx.js';

export const CW = 32; // tamanho na mesa (unidades de arte)
export const CH = 46;
export const JOKER = 52;
export const SUITS4 = ['ouros', 'paus', 'copas', 'espadas'];
export const SUIT_NAME = ['Ouros', 'Paus', 'Copas', 'Espadas'];
export const RANK_LABEL = [null, 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const RANK_NAME = [null, 'Ás', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valete', 'Dama', 'Rei'];

export const rankOf = (code) => (code === JOKER ? 0 : (code % 13) + 1);
export const suitOf = (code) => (code === JOKER ? -1 : Math.floor(code / 13));
export const isRed = (code) => suitOf(code) === 0 || suitOf(code) === 2;
export const codeOf = (suit, rank) => suit * 13 + rank - 1;
export function cardLabel(code) {
  if (code === JOKER) return 'Coringa';
  return `${RANK_NAME[rankOf(code)]} de ${SUIT_NAME[suitOf(code)]}`;
}

const RED = ['#ff8a8a', '#d8344f', '#8a1c2c'];
const BLACK = ['#6a7090', '#22253a', '#0e0f18'];
const ramp = (suit) => (suit === 0 || suit === 2 ? RED : BLACK);

// ---------------------------------------------------------- naipes
// Caminhos numa caixa 1x1.
function stemPath(g) {
  g.moveTo(0.44, 0.62);
  g.quadraticCurveTo(0.46, 0.86, 0.3, 0.98);
  g.lineTo(0.7, 0.98);
  g.quadraticCurveTo(0.54, 0.86, 0.56, 0.62);
  g.closePath();
}
const SUIT_PATHS = [
  // Ouros: losango de lados levemente curvos.
  (g) => {
    g.moveTo(0.5, 0.02);
    g.quadraticCurveTo(0.68, 0.3, 0.9, 0.5);
    g.quadraticCurveTo(0.68, 0.7, 0.5, 0.98);
    g.quadraticCurveTo(0.32, 0.7, 0.1, 0.5);
    g.quadraticCurveTo(0.32, 0.3, 0.5, 0.02);
    g.closePath();
  },
  // Paus: três folhas redondas e o cabo.
  (g) => {
    for (const [x, y] of [[0.5, 0.28], [0.27, 0.58], [0.73, 0.58]]) { g.moveTo(x + 0.215, y); g.arc(x, y, 0.215, 0, Math.PI * 2); }
    g.moveTo(0.64, 0.52); g.arc(0.5, 0.52, 0.14, 0, Math.PI * 2);
    stemPath(g);
  },
  // Copas: coração.
  (g) => {
    g.moveTo(0.5, 0.95);
    g.bezierCurveTo(0.3, 0.75, 0.04, 0.58, 0.05, 0.34);
    g.bezierCurveTo(0.06, 0.12, 0.38, 0.04, 0.5, 0.26);
    g.bezierCurveTo(0.62, 0.04, 0.94, 0.12, 0.95, 0.34);
    g.bezierCurveTo(0.96, 0.58, 0.7, 0.75, 0.5, 0.95);
    g.closePath();
  },
  // Espadas: ponta em cima, dois lóbulos embaixo e o cabo.
  (g) => {
    g.moveTo(0.5, 0.03);
    g.bezierCurveTo(0.68, 0.25, 0.96, 0.4, 0.95, 0.6);
    g.bezierCurveTo(0.94, 0.82, 0.62, 0.84, 0.5, 0.66);
    g.bezierCurveTo(0.38, 0.84, 0.06, 0.82, 0.05, 0.6);
    g.bezierCurveTo(0.04, 0.4, 0.32, 0.25, 0.5, 0.03);
    g.closePath();
    stemPath(g);
  },
];

/** Naipe numa caixa de `size` unidades com o canto em (x, y). */
function suitAt(g, x, y, size, suit, color = null, flip = false) {
  const R = ramp(suit);
  g.save();
  g.translate(x, y);
  if (flip) { g.translate(0, size); g.scale(1, -1); }
  g.scale(size, size);
  g.beginPath();
  SUIT_PATHS[suit](g);
  if (color) g.fillStyle = color;
  else {
    const gr = g.createLinearGradient(0, 0, 0.5, 1);
    gr.addColorStop(0, R[0]); gr.addColorStop(0.45, R[1]); gr.addColorStop(1, R[2]);
    g.fillStyle = gr;
  }
  g.fill();
  g.restore();
}

/** Naipe na mesa: 7*scale unidades de lado. */
export function drawSuit4(g, x, y, suit, color = null, scale = 1) {
  suitAt(g, x, y, 7 * scale, suit, color);
}

// ----------------------------------------------------------- cartas
const cardCache = cacheMap();
function cached(key, paint) {
  let c = cardCache.get(key);
  if (!c) {
    c = makeCanvas(CW, CH, '', 5);
    paint(c.getContext('2d'));
    cardCache.set(key, c);
  }
  return c;
}

/** Corpo: cantos arredondados, borda fina, fundo marfim. */
function body(g, fill = '#fdfdf8') {
  roundRect(g, 0.35, 0.35, CW - 0.7, CH - 0.7, 3);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 0.5;
  g.strokeStyle = 'rgba(0,0,0,.4)';
  g.stroke();
}

/** Valor e naipe no canto (o de baixo é o mesmo girado 180°). */
function corner(g, code) {
  const r = rankOf(code);
  const s = suitOf(code);
  const C = ramp(s);
  g.save();
  g.font = `700 ${RANK_LABEL[r] === '10' ? 7.2 : 8}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = C[1];
  g.fillText(RANK_LABEL[r], 5.2, 9.4);
  g.restore();
  suitAt(g, 2.4, 10.8, 5.6, s);
}

// Pips: colunas (E, C, D) e linhas de 0 (topo) a 1 (base).
const L = 10.5;
const M = 16;
const Rr = 21.5;
const PIPS = {
  2: [[M, 0], [M, 1]],
  3: [[M, 0], [M, 0.5], [M, 1]],
  4: [[L, 0], [Rr, 0], [L, 1], [Rr, 1]],
  5: [[L, 0], [Rr, 0], [M, 0.5], [L, 1], [Rr, 1]],
  6: [[L, 0], [Rr, 0], [L, 0.5], [Rr, 0.5], [L, 1], [Rr, 1]],
  7: [[L, 0], [Rr, 0], [M, 0.25], [L, 0.5], [Rr, 0.5], [L, 1], [Rr, 1]],
  8: [[L, 0], [Rr, 0], [M, 0.25], [L, 0.5], [Rr, 0.5], [M, 0.75], [L, 1], [Rr, 1]],
  9: [[L, 0], [Rr, 0], [L, 1 / 3], [Rr, 1 / 3], [M, 0.5], [L, 2 / 3], [Rr, 2 / 3], [L, 1], [Rr, 1]],
  10: [[L, 0], [Rr, 0], [M, 1 / 6], [L, 1 / 3], [Rr, 1 / 3], [L, 2 / 3], [Rr, 2 / 3], [M, 5 / 6], [L, 1], [Rr, 1]],
};
const PIP = 6.6;
const PIP_TOP = 9.5;
const PIP_BOT = 36.5;

/** Figura (Valete, Dama, Rei): moldura, retrato espelhado na metade de baixo. */
function face(g, code) {
  const r = rankOf(code);
  const s = suitOf(code);
  const C = ramp(s);
  const x0 = 6.5; const y0 = 4.5; const w = 19; const h = 37;
  roundRect(g, x0, y0, w, h, 1.6);
  const bg = g.createLinearGradient(0, y0, 0, y0 + h);
  bg.addColorStop(0, '#fff7e0'); bg.addColorStop(1, '#f3e2b8');
  g.fillStyle = bg;
  g.fill();
  g.lineWidth = 0.8;
  g.strokeStyle = C[1];
  g.stroke();
  const half = () => {
    const cx = 16;
    // Roupa.
    g.beginPath();
    g.moveTo(cx - 8, 23); g.quadraticCurveTo(cx - 7, 17.5, cx, 16.8); g.quadraticCurveTo(cx + 7, 17.5, cx + 8, 23); g.closePath();
    const robe = g.createLinearGradient(0, 16, 0, 23);
    robe.addColorStop(0, C[0]); robe.addColorStop(1, C[1]);
    g.fillStyle = robe; g.fill();
    g.strokeStyle = GOLD[3]; g.lineWidth = 0.5; g.stroke();
    // Gola dourada e naipe no peito.
    g.beginPath(); g.moveTo(cx - 3, 17.2); g.lineTo(cx, 19.4); g.lineTo(cx + 3, 17.2); g.strokeStyle = GOLD[2]; g.lineWidth = 0.9; g.stroke();
    suitAt(g, cx - 1.8, 19.6, 3.6, s, '#fff');
    // Rosto.
    circle(g, cx, 13.2, 3.4);
    g.fillStyle = '#f6cfa6'; g.fill();
    g.strokeStyle = '#b07a50'; g.lineWidth = 0.35; g.stroke();
    g.fillStyle = PAL.ink;
    circle(g, cx - 1.2, 12.8, 0.42); g.fill();
    circle(g, cx + 1.2, 12.8, 0.42); g.fill();
    g.strokeStyle = '#b04a4a'; g.lineWidth = 0.4;
    g.beginPath(); g.arc(cx, 14, 0.9, 0.2, Math.PI - 0.2); g.stroke();
    if (r === 13) { // barba do Rei
      g.beginPath(); g.moveTo(cx - 3, 14); g.quadraticCurveTo(cx, 18.2, cx + 3, 14); g.quadraticCurveTo(cx, 15.6, cx - 3, 14);
      g.fillStyle = '#8a5a2a'; g.fill();
    }
    if (r === 12) { // cabelo da Dama
      g.fillStyle = '#c98b3a';
      g.beginPath(); g.ellipse(cx - 3.4, 14.2, 1, 3, 0.2, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 3.4, 14.2, 1, 3, -0.2, 0, Math.PI * 2); g.fill();
    }
    // Coroa (Rei e Dama) ou chapéu (Valete).
    g.beginPath();
    if (r === 11) {
      g.moveTo(cx - 4.2, 10.6); g.quadraticCurveTo(cx - 3, 6.6, cx + 1, 7.2); g.quadraticCurveTo(cx + 4.6, 7.8, cx + 4.2, 10.6); g.closePath();
      g.fillStyle = C[1];
    } else {
      const top = r === 13 ? 6.2 : 6.8;
      g.moveTo(cx - 3.8, 10.4); g.lineTo(cx - 4, top + 1); g.lineTo(cx - 1.9, top + 2.4); g.lineTo(cx, top); g.lineTo(cx + 1.9, top + 2.4); g.lineTo(cx + 4, top + 1); g.lineTo(cx + 3.8, 10.4); g.closePath();
      const gr = g.createLinearGradient(0, top, 0, 10.4);
      gr.addColorStop(0, GOLD[0]); gr.addColorStop(1, GOLD[3]);
      g.fillStyle = gr;
    }
    g.fill();
    g.strokeStyle = GOLD[4]; g.lineWidth = 0.35; g.stroke();
    if (r === 11) { g.fillStyle = GOLD[1]; g.fillRect(cx - 4.2, 9.8, 8.4, 0.9); }
  };
  g.save();
  roundRect(g, x0, y0, w, h, 1.6); g.clip();
  half();
  g.translate(CW, CH); g.rotate(Math.PI); half();
  g.restore();
  // Linha do meio e letra grande nos cantos da moldura.
  g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 0.4;
  g.beginPath(); g.moveTo(x0 + 1, CH / 2); g.lineTo(x0 + w - 1, CH / 2); g.stroke();
}

function paintFace(g, code) {
  if (code === JOKER) return paintJoker(g);
  body(g);
  const r = rankOf(code);
  const s = suitOf(code);
  if (r >= 11) face(g, code);
  else if (r === 1) {
    const big = 15;
    suitAt(g, (CW - big) / 2, (CH - big) / 2, big, s);
  } else {
    for (const [x, f] of PIPS[r]) {
      const y = PIP_TOP + f * (PIP_BOT - PIP_TOP);
      suitAt(g, x - PIP / 2, y - PIP / 2, PIP, s, null, f > 0.5);
    }
  }
  corner(g, code);
  g.save(); g.translate(CW, CH); g.rotate(Math.PI); corner(g, code); g.restore();
}

function paintJoker(g) {
  body(g);
  const cols = ['#d8344f', '#f2b84b', '#38b764', '#3b6fd9', '#7e4fd6'];
  const cx = CW / 2; const cy = CH / 2;
  // Estrela de 5 pontas com as cores.
  g.save();
  g.translate(cx, cy);
  g.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? 4.6 : 11;
    if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
  const gr = g.createLinearGradient(-11, -11, 11, 11);
  cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
  g.fillStyle = gr;
  g.fill();
  g.strokeStyle = PAL.ink; g.lineWidth = 0.6; g.lineJoin = 'round'; g.stroke();
  g.restore();
  outlinedText(g, '★', 5, 6, 6, '#7e4fd6', 'rgba(0,0,0,0)');
  outlinedText(g, '★', CW - 5, CH - 6, 6, '#7e4fd6', 'rgba(0,0,0,0)');
}

function paintBack(g) {
  body(g, '#fdfdf8');
  roundRect(g, 2, 2, CW - 4, CH - 4, 2);
  const gr = g.createLinearGradient(0, 0, CW, CH);
  gr.addColorStop(0, '#d8485e'); gr.addColorStop(1, '#8a2238');
  g.fillStyle = gr;
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,.14)';
  g.lineWidth = 0.5;
  for (let i = -CH; i < CW + CH; i += 3) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + CH, CH); g.stroke();
    g.beginPath(); g.moveTo(i, CH); g.lineTo(i + CH, 0); g.stroke();
  }
  g.restore();
  // Emblema: losango dourado com os 4 naipes.
  g.save();
  g.translate(CW / 2, CH / 2);
  g.beginPath(); g.moveTo(0, -9.5); g.lineTo(8, 0); g.lineTo(0, 9.5); g.lineTo(-8, 0); g.closePath();
  const eg = g.createLinearGradient(0, -9, 0, 9);
  eg.addColorStop(0, GOLD[0]); eg.addColorStop(1, GOLD[2]);
  g.fillStyle = eg; g.fill();
  g.lineWidth = 0.8; g.strokeStyle = '#fff'; g.stroke();
  g.restore();
  for (let s = 0; s < 4; s++) suitAt(g, CW / 2 - 4.2 + (s % 2) * 4.4, CH / 2 - 4.2 + Math.floor(s / 2) * 4.4, 4, s);
}

/**
 * Desenha uma carta (code, ou o verso com back) com o canto em (x, y), no
 * tamanho de mesa (32x46). glow: contorno colorido; dim: apagada.
 */
export function drawCard52(ctx, x, y, code, { back = false, glow = null, dim = false } = {}) {
  const img = back ? cached('back', paintBack) : cached(`c${code}`, (g) => paintFace(g, code));
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 6;
    roundRect(ctx, x - 1.2, y - 1.2, CW + 2.4, CH + 2.4, 4);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (dim) ctx.globalAlpha = 0.5;
  ctx.shadowColor = 'rgba(0,0,0,.3)';
  ctx.shadowBlur = glow ? 0 : 2.5;
  ctx.shadowOffsetY = 0.8;
  ctx.drawImage(img, x, y, CW, CH);
  ctx.restore();
}

/** Lugar vazio (contorno tracejado arredondado), para pilhas e caixas. */
export function drawSlot(ctx, x, y, color = 'rgba(255,255,255,.28)') {
  ctx.save();
  roundRect(ctx, x + 0.5, y + 0.5, CW - 1, CH - 1, 3);
  ctx.setLineDash([2.4, 2]);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}

/** Mesa de feltro lisa (fundo dos jogos de cartas). */
export function felt(g, w, h, base = '#1d4a3a', dark = '#12322a') {
  const gr = g.createRadialGradient(w / 2, h * 0.4, 1, w / 2, h / 2, Math.max(w, h) * 0.75);
  gr.addColorStop(0, mix(base, '#ffffff', 0.12)); gr.addColorStop(0.6, base); gr.addColorStop(1, dark);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}
