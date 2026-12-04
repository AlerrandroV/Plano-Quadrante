// Cartas da Última Carta em vetor: 32x46 unidades cada, naipes próprios
// (chama, gota, folha, sol), feitas em código e guardadas em cache na
// resolução da tela.
import { PAL, GOLD, mix, roundRect, circle, outlinedText, cacheMap, makeCanvas } from '../../ui/gfx.js';
import { CARDS } from './rules.js';

export const CARD_W = 32;
export const CARD_H = 46;

// Cores de cada naipe: claro, base, escuro.
export const SUIT_RAMP = {
  chama: ['#ff9a8a', '#e0403a', '#7a1c22'],
  gota: ['#8cc8ff', '#3b74d9', '#1e3478'],
  folha: ['#b4ef7a', '#3aa95a', '#185a3c'],
  sol: ['#ffe27a', '#f29a26', '#8a4a12'],
};
const WILD = ['#4a4e6a', '#25283a', '#121320'];
const KEYS = Object.keys(SUIT_RAMP);

// ------------------------------------------------------------ naipes
// Cada naipe numa caixa de 1x1 (o chamador escala).
const SUIT_PATH = {
  chama(g) {
    g.beginPath();
    g.moveTo(0.5, 0.02);
    g.bezierCurveTo(0.62, 0.22, 0.95, 0.38, 0.92, 0.66);
    g.bezierCurveTo(0.9, 0.88, 0.72, 0.98, 0.5, 0.98);
    g.bezierCurveTo(0.28, 0.98, 0.1, 0.88, 0.08, 0.66);
    g.bezierCurveTo(0.06, 0.48, 0.18, 0.4, 0.26, 0.3);
    g.bezierCurveTo(0.28, 0.42, 0.33, 0.5, 0.4, 0.54);
    g.bezierCurveTo(0.36, 0.34, 0.42, 0.18, 0.5, 0.02);
    g.closePath();
  },
  gota(g) {
    g.beginPath();
    g.moveTo(0.5, 0.02);
    g.bezierCurveTo(0.62, 0.24, 0.9, 0.46, 0.9, 0.66);
    g.bezierCurveTo(0.9, 0.86, 0.72, 0.98, 0.5, 0.98);
    g.bezierCurveTo(0.28, 0.98, 0.1, 0.86, 0.1, 0.66);
    g.bezierCurveTo(0.1, 0.46, 0.38, 0.24, 0.5, 0.02);
    g.closePath();
  },
  folha(g) {
    g.beginPath();
    g.moveTo(0.12, 0.9);
    g.bezierCurveTo(0.02, 0.48, 0.32, 0.08, 0.94, 0.06);
    g.bezierCurveTo(0.92, 0.66, 0.54, 0.98, 0.12, 0.9);
    g.closePath();
  },
  sol(g) {
    g.beginPath();
    const n = 10;
    for (let i = 0; i <= n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 0.5 : 0.36;
      const x = 0.5 + Math.cos(a) * r;
      const y = 0.5 + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  },
};

/**
 * Naipe numa caixa de `size` unidades com o canto em (x, y). Sem `color`,
 * usa as cores do naipe com luz e brilho; com `color`, uma cor só.
 */
export function drawSuit(g, x, y, suit, color = null, size = 9) {
  const [L, B, D] = SUIT_RAMP[suit];
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  SUIT_PATH[suit](g);
  if (color) {
    g.fillStyle = color;
    g.fill();
  } else {
    const gr = g.createLinearGradient(0, 0, 0.6, 1);
    gr.addColorStop(0, L); gr.addColorStop(0.55, B); gr.addColorStop(1, D);
    g.fillStyle = gr;
    g.fill();
    g.lineWidth = 0.06;
    g.strokeStyle = D;
    g.lineJoin = 'round';
    g.stroke();
  }
  // Detalhes de cada naipe.
  const detail = color ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.55)';
  g.fillStyle = detail;
  g.strokeStyle = detail;
  if (suit === 'chama') { g.beginPath(); g.ellipse(0.5, 0.74, 0.16, 0.2, 0, 0, Math.PI * 2); g.fill(); }
  if (suit === 'gota') { g.beginPath(); g.ellipse(0.36, 0.66, 0.08, 0.14, 0.4, 0, Math.PI * 2); g.fill(); }
  if (suit === 'folha') { g.lineWidth = 0.07; g.beginPath(); g.moveTo(0.16, 0.86); g.quadraticCurveTo(0.5, 0.5, 0.86, 0.14); g.stroke(); }
  if (suit === 'sol') { circle(g, 0.5, 0.5, 0.22); g.fillStyle = color ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.45)'; g.fill(); }
  g.restore();
}

/** Símbolo do Pula (círculo cortado), centrado em (cx, cy). */
export function drawSkipIcon(g, cx, cy, size, color, outline = null) {
  g.save();
  g.translate(cx, cy);
  const r = size * 0.4;
  g.lineCap = 'round';
  const paint = (col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    circle(g, 0, 0, r); g.stroke();
    g.beginPath(); g.moveTo(-r * 0.7, r * 0.7); g.lineTo(r * 0.7, -r * 0.7); g.stroke();
  };
  if (outline) paint(outline, size * 0.26);
  paint(color, size * 0.14);
  g.restore();
}

/** Símbolo do Volta (duas setas em círculo); flip = sentido anti-horário. */
export function drawReverseIcon(g, cx, cy, size, color, outline = null, flip = false) {
  g.save();
  g.translate(cx, cy);
  if (flip) g.scale(-1, 1);
  const r = size * 0.34;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const arrow = (a0, col, w) => {
    g.strokeStyle = col;
    g.fillStyle = col;
    g.lineWidth = w;
    g.beginPath(); g.arc(0, 0, r, a0, a0 + Math.PI * 0.72); g.stroke();
    const a1 = a0 + Math.PI * 0.72;
    const tx = Math.cos(a1) * r;
    const ty = Math.sin(a1) * r;
    const h = size * 0.2;
    g.save(); g.translate(tx, ty); g.rotate(a1 + Math.PI / 2);
    g.beginPath(); g.moveTo(h * 0.9, 0); g.lineTo(-h * 0.45, -h * 0.75); g.lineTo(-h * 0.45, h * 0.75); g.closePath(); g.fill();
    g.restore();
  };
  for (const [col, w] of outline ? [[outline, size * 0.24], [color, size * 0.13]] : [[color, size * 0.13]]) {
    arrow(-Math.PI * 0.95, col, w);
    arrow(Math.PI * 0.05, col, w);
  }
  g.restore();
}

// ------------------------------------------------------------ cartas
const cache = cacheMap();
const SCALE = 4; // cartas em cache com 4 pixels por unidade
function cached(key, paint) {
  let c = cache.get(key);
  if (!c) {
    c = makeCanvas(CARD_W, CARD_H, '', SCALE);
    paint(c.getContext('2d'));
    cache.set(key, c);
  }
  return c;
}

/** Corpo: borda branca, miolo com gradiente e o oval inclinado. */
function frame(g, [L, B, D]) {
  roundRect(g, 0.4, 0.4, CARD_W - 0.8, CARD_H - 0.8, 3.6);
  g.fillStyle = '#fbfbff';
  g.fill();
  g.lineWidth = 0.6;
  g.strokeStyle = 'rgba(0,0,0,.35)';
  g.stroke();
  roundRect(g, 2.2, 2.2, CARD_W - 4.4, CARD_H - 4.4, 2.4);
  const gr = g.createLinearGradient(0, 0, CARD_W * 0.6, CARD_H);
  gr.addColorStop(0, L); gr.addColorStop(0.45, B); gr.addColorStop(1, D);
  g.fillStyle = gr;
  g.fill();
}

function oval(g, fill) {
  g.save();
  g.translate(CARD_W / 2, CARD_H / 2);
  g.rotate(-0.35);
  g.beginPath();
  g.ellipse(0, 0, 10.6, 16.2, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  g.restore();
}

function paintFace(g, id) {
  const card = CARDS[id];
  if (card.c == null) return paintWild(g, card.k === 'mais4');
  const R = SUIT_RAMP[card.c];
  frame(g, R);
  oval(g, '#ffffff');
  const label = card.k === 'n' ? String(card.v) : card.k === 'mais2' ? '+2' : null;
  // Cantos: valor (ou símbolo) em branco.
  const corner = (x, y) => {
    if (label) outlinedText(g, label, x, y, 6.5, '#fff', R[2]);
    else if (card.k === 'pula') drawSkipIcon(g, x, y, 6.5, '#fff', R[2]);
    else drawReverseIcon(g, x, y, 6.5, '#fff', R[2]);
  };
  corner(6.5, 7.5);
  g.save(); g.translate(CARD_W, CARD_H); g.rotate(Math.PI); corner(6.5, 7.5); g.restore();
  // Miolo.
  if (label) {
    drawSuit(g, CARD_W / 2 - 4, 9, card.c, null, 8);
    outlinedText(g, label, CARD_W / 2, CARD_H / 2 + 3, label.length > 1 ? 13 : 16, R[1], R[2]);
  } else if (card.k === 'pula') {
    drawSkipIcon(g, CARD_W / 2, CARD_H / 2, 19, R[1], R[2]);
  } else {
    drawReverseIcon(g, CARD_W / 2, CARD_H / 2, 19, R[1], R[2]);
  }
}

function paintWild(g, plus4) {
  frame(g, WILD);
  // Oval dividido nas quatro cores.
  g.save();
  g.translate(CARD_W / 2, CARD_H / 2);
  g.rotate(-0.35);
  g.beginPath(); g.ellipse(0, 0, 10.6, 16.2, 0, 0, Math.PI * 2); g.clip();
  KEYS.forEach((k, i) => {
    g.fillStyle = SUIT_RAMP[k][1];
    g.fillRect(i % 2 ? 0 : -12, i < 2 ? -18 : 0, 12, 18);
  });
  g.restore();
  if (plus4) {
    outlinedText(g, '+4', CARD_W / 2, CARD_H / 2, 14, '#fff', PAL.ink);
    outlinedText(g, '+4', 7, 7.5, 6, '#fff', PAL.ink);
  } else {
    drawSuit(g, 8.5, 14, 'chama', '#fff', 6);
    drawSuit(g, 17.5, 14, 'gota', '#fff', 6);
    drawSuit(g, 8.5, 25, 'sol', '#fff', 6);
    drawSuit(g, 17.5, 25, 'folha', '#fff', 6);
  }
}

function paintBack(g) {
  frame(g, ['#7c5cd0', '#3d2a7a', '#1f1545']);
  // Trama de linhas suaves.
  g.save();
  roundRect(g, 2.2, 2.2, CARD_W - 4.4, CARD_H - 4.4, 2.4); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.07)';
  g.lineWidth = 0.6;
  for (let i = -CARD_H; i < CARD_W + CARD_H; i += 4) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + CARD_H, CARD_H); g.stroke();
    g.beginPath(); g.moveTo(i, CARD_H); g.lineTo(i + CARD_H, 0); g.stroke();
  }
  g.restore();
  // Selo: losango com as quatro cores.
  g.save();
  g.translate(CARD_W / 2, CARD_H / 2);
  g.beginPath(); g.moveTo(0, -11); g.lineTo(9, 0); g.lineTo(0, 11); g.lineTo(-9, 0); g.closePath();
  g.save(); g.clip();
  KEYS.forEach((k, i) => { g.fillStyle = SUIT_RAMP[k][1]; g.fillRect(i % 2 ? 0 : -10, i < 2 ? -12 : 0, 10, 12); });
  g.restore();
  g.lineWidth = 1.2; g.strokeStyle = GOLD[1]; g.stroke();
  circle(g, 0, 0, 2); g.fillStyle = '#fff'; g.fill();
  g.restore();
}

/** Desenha a carta `id` (ou o verso, com back) com o canto em (x, y). */
export function drawCard(ctx, x, y, id, { back = false, glow = null, dim = false } = {}) {
  const img = back ? cached('back', paintBack) : cached(`c${id}`, (g) => paintFace(g, id));
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 6;
    roundRect(ctx, x - 1.2, y - 1.2, CARD_W + 2.4, CARD_H + 2.4, 4.6);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (dim) ctx.globalAlpha = 0.5;
  ctx.shadowColor = 'rgba(0,0,0,.3)';
  ctx.shadowBlur = glow ? 0 : 3;
  ctx.shadowOffsetY = 1;
  ctx.drawImage(img, x, y, CARD_W, CARD_H);
  ctx.restore();
}

export const darken = (hex) => mix(hex, PAL.ink, 0.5);
