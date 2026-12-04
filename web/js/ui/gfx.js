// Gráficos vetoriais da plataforma: peças, dados, dominó e texto desenhados
// com curvas, gradientes e sombras suaves, na resolução real da tela.
//
// Os jogos continuam desenhando em "unidades de mesa" (ex.: tabuleiro de
// 300x300, peão de 24x24). O canvas tem mais pixels que isso (o dobro ou o
// triplo, conforme a tela do aparelho) e uma transformação de escala: as
// formas saem nítidas em qualquer tamanho.

// Paleta base (tema claro, cores sólidas).
export const PAL = {
  ink: '#2d2840',   // contornos e textos escuros
  night: '#ece9f7',
  slate: '#ffffff',
  steel: '#c9c3e3',
  fog: '#77708f',
  white: '#ffffff',
  gold: '#7c5cff',  // destaque (violeta)
  danger: '#f43f5e',
  cyan: '#14b8a6',
  pink: '#ff6fa5',
  mint: '#2ec4a0',
};

// Cada cor de jogador: clara, base, escura e contorno (`edge`).
export const TEAM = {
  azul: { light: '#9ec3ff', base: '#4a8cff', dark: '#2f6fe0' },
  vermelho: { light: '#ffa3b0', base: '#f2546b', dark: '#d63a52' },
  verde: { light: '#9be8bf', base: '#2ec47a', dark: '#20a363' },
  laranja: { light: '#ffc79b', base: '#ff9a4d', dark: '#e57e2e' },
  roxo: { light: '#cbbcff', base: '#9b7bff', dark: '#7c5cff' },
  rosa: { light: '#ffb8d2', base: '#ff6fa5', dark: '#e8508a' },
  amarelo: { light: '#fff0a0', base: '#f2c81f', dark: '#d9ae08' },
  ciano: { light: '#9ff0ea', base: '#22c3c3', dark: '#12a5a5' },
  branco: { light: '#ffffff', base: '#ffffff', dark: '#d6d1e6', edge: '#9a94ae' },
  preto: { light: '#7a7590', base: '#4a4560', dark: '#36324a', edge: '#2d2840' },
};
for (const t of Object.values(TEAM)) t.edge ??= t.dark;

export const FONT = "'Fredoka', 'Nunito', system-ui, sans-serif";
export const FONT_TEXT = "'Nunito', 'Fredoka', system-ui, sans-serif";

// ------------------------------------------------------------- cores
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const A = rgb(a);
  const B = rgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
/** 5 tons + contorno de uma cor de jogador (do mais claro ao mais escuro). */
export function ramp(color) {
  const t = TEAM[color] || TEAM.branco;
  return [mix(t.light, '#ffffff', 0.45), t.light, t.base, mix(t.base, t.dark, 0.55), t.dark, t.edge];
}
// Destaque (coroa, selos, pino do dominó): rosa — nada de dourado.
export const GOLD = ['#ffe1ee', '#ffb3cf', '#ff6fa5', '#e8508a', '#b8306a'];

// ----------------------------------------------------------- canvas
const DPR = () => Math.min(3, Math.max(1, window.devicePixelRatio || 1));

/**
 * Canvas para desenhar em unidades de mesa (w x h). `scale` = pixels reais
 * por unidade; as mesas ajustam a escala ao tamanho na tela (fitBacking).
 */
export function makeCanvas(w, h, className = '', scale = 3) {
  const c = document.createElement('canvas');
  c.className = `vec ${className}`.trim();
  c._lw = w;
  c._lh = h;
  setScale(c, scale);
  return c;
}

/** Muda quantos pixels reais cada unidade tem (e refaz a transformação). */
export function setScale(c, scale) {
  const W = Math.max(1, Math.round(c._lw * scale));
  const H = Math.max(1, Math.round(c._lh * scale));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d');
  g.setTransform(W / c._lw, 0, 0, H / c._lh, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  c._scale = W / c._lw;
}

/** Ajusta a resolução ao tamanho mostrado (cssW x cssH) e à tela do aparelho. */
export function fitBacking(c, cssW, cssH = cssW) {
  if (!c._lw) { c._lw = c.width; c._lh = c.height; }
  const s = Math.max((cssW * DPR()) / c._lw, (cssH * DPR()) / c._lh);
  if (Math.abs((c._scale || 0) - s) > 0.01) setScale(c, s);
}

/** Muda o tamanho em unidades (ex.: mesa do dominó que cresce). */
export function resizeUnits(c, w, h) {
  c._lw = w;
  c._lh = h;
  setScale(c, c._scale || 3);
}

// Camadas em cache (fundos de mesa, cartas): desenhadas uma vez por escala.
const caches = new Set();
export function cacheMap() { const m = new Map(); caches.add(m); return m; }
const layers = cacheMap();
/**
 * Desenha `paint(g)` (em unidades w x h) numa camada guardada para essa
 * escala, e devolve o canvas. Use com ctx.drawImage(img, x, y, w, h).
 */
export function layer(key, w, h, scale, paint) {
  const k = `${key}@${w}x${h}@${Math.round(scale * 4) / 4}`;
  let c = layers.get(k);
  if (!c) {
    c = makeCanvas(w, h, '', Math.round(scale * 4) / 4);
    paint(c.getContext('2d'));
    layers.set(k, c);
  }
  return c;
}
// Quando as fontes terminam de carregar, refaz o que já estava em cache.
if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.ready.then(() => { for (const m of caches) m.clear(); });
  document.fonts.load(`600 20px ${FONT}`).then(() => { for (const m of caches) m.clear(); }).catch(() => {});
}

// ------------------------------------------------------------ formas
export function roundRect(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export function circle(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}

/**
 * Cor de preenchimento a partir de uma lista (claro -> escuro). No tema de
 * cores sólidas, devolve o tom do meio (sem gradiente).
 */
export function litGradient(g, cx, cy, r, colors) {
  return colors[Math.ceil((colors.length - 1) / 2)];
}

/** Sombra suave embaixo das peças. */
export function softShadow(g, cx, cy, rx, ry, alpha = 0.28) {
  alpha *= 0.45; // sombras discretas no tema claro
  g.save();
  g.fillStyle = `rgba(0,0,0,${alpha})`;
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// ------------------------------------------------------------- texto
const measurer = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
const fontPx = (scale) => 10 * scale; // altura das maiúsculas ~ 7 * scale

/**
 * Texto com o canto superior esquerdo em (x, y) e altura de 7 * scale
 * unidades (o mesmo tamanho da antiga fonte 5x7). shadow: cor da sombra.
 */
export function drawText(ctx, text, x, y, color, shadow, scale = 1, weight = 600) {
  const t = String(text);
  ctx.save();
  ctx.font = `${weight} ${fontPx(scale)}px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  const base = y + 7 * scale;
  if (shadow) {
    ctx.fillStyle = shadow;
    const o = Math.max(0.6, scale * 0.55);
    ctx.fillText(t, x + o, base + o);
  }
  ctx.fillStyle = color;
  ctx.fillText(t, x, base);
  ctx.restore();
}

export function textWidth(text, scale = 1, weight = 600) {
  if (!measurer) return String(text).length * 6 * scale;
  measurer.font = `${weight} ${fontPx(scale)}px ${FONT}`;
  return measurer.measureText(String(text)).width;
}

/** Texto centrado em (cx, cy) com contorno (para números sobre peças). */
export function outlinedText(ctx, text, cx, cy, size, fill, stroke, weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.22;
  ctx.strokeStyle = stroke;
  ctx.strokeText(String(text), cx, cy + size * 0.06);
  ctx.fillStyle = fill;
  ctx.fillText(String(text), cx, cy + size * 0.06);
  ctx.restore();
}

/** Selo dourado com um número (nível das peças). */
function levelBadge(ctx, cx, cy, level) {
  ctx.save();
  circle(ctx, cx, cy, 5.2);
  ctx.fillStyle = litGradient(ctx, cx, cy, 5.2, [GOLD[0], GOLD[2], GOLD[3]]);
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = GOLD[4];
  ctx.stroke();
  outlinedText(ctx, level, cx, cy, 7, PAL.ink, 'rgba(255,255,255,0)', 800);
  ctx.restore();
}

// ---------------------------------------------------------------- peão
export const PAWN_W = 24;
export const PAWN_H = 24;

/** Peão (24x24) com o canto superior esquerdo em (x, y). */
export function drawPawn(ctx, x, y, color, { level = 0, ghost = false } = {}) {
  const t = TEAM[color] || TEAM.branco;
  ctx.save();
  ctx.translate(x, y);
  if (ghost) ctx.globalAlpha = 0.45;
  softShadow(ctx, 12, 21.6, 9, 2.2);
  const fill = litGradient(ctx, 12, 12, 13, [mix(t.light, '#fff', 0.35), t.light, t.base, t.dark]);
  ctx.fillStyle = fill;
  ctx.strokeStyle = t.edge;
  ctx.lineWidth = 0.9;
  ctx.lineJoin = 'round';
  // Base.
  ctx.beginPath(); ctx.ellipse(12, 19.6, 8.6, 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Corpo (cone curvo).
  ctx.beginPath();
  ctx.moveTo(9.4, 11.6);
  ctx.bezierCurveTo(9.2, 15, 6.8, 17.4, 5.2, 19.2);
  ctx.lineTo(18.8, 19.2);
  ctx.bezierCurveTo(17.2, 17.4, 14.8, 15, 14.6, 11.6);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Colarinho.
  ctx.beginPath(); ctx.ellipse(12, 11.4, 4.4, 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Cabeça.
  circle(ctx, 12, 6.6, 4.3); ctx.fill(); ctx.stroke();
  // Brilho.
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.ellipse(10.4, 5, 1.4, 1, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (level > 0) levelBadge(ctx, x + 19, y + 17, level);
}

// -------------------------------------------------------------- aranha
export const SPIDER_SIZE = 24;

/** Aranha (24x24) com o canto superior esquerdo em (x, y). */
export function drawSpider(ctx, x, y, color, { level = 0, ghost = false } = {}) {
  const t = TEAM[color] || TEAM.branco;
  ctx.save();
  ctx.translate(x, y);
  if (ghost) ctx.globalAlpha = 0.45;
  softShadow(ctx, 12, 20, 7.5, 2);
  // Patas: 4 de cada lado, articuladas.
  ctx.strokeStyle = t.edge;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.35;
  const legs = [[-1.2, -3.2, -6, -5.6, -9.8, -1.6], [-1.4, -1.2, -6.8, -1.8, -10.6, 3], [-1.4, 1, -6.6, 2.6, -9.6, 7.4], [-1, 2.6, -5, 6.4, -6.6, 10.4]];
  for (const side of [1, -1]) {
    for (const [ax, ay, kx, ky, fx, fy] of legs) {
      ctx.beginPath();
      ctx.moveTo(12 + ax * side, 11.5 + ay);
      ctx.quadraticCurveTo(12 + kx * side, 11.5 + ky - 2.4, 12 + fx * side, 11.5 + fy);
      ctx.stroke();
    }
  }
  // Abdômen e cabeça com luz.
  ctx.lineWidth = 0.8;
  ctx.fillStyle = litGradient(ctx, 12, 14.6, 6.4, [mix(t.light, '#fff', 0.3), t.light, t.base, t.dark]);
  ctx.beginPath(); ctx.ellipse(12, 14.8, 5.1, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = litGradient(ctx, 12, 8, 3.8, [t.light, t.base, t.dark]);
  circle(ctx, 12, 8, 3.4); ctx.fill(); ctx.stroke();
  // Marca nas costas (ampulheta).
  ctx.fillStyle = mix(t.light, '#fff', 0.5);
  ctx.beginPath();
  ctx.moveTo(10.4, 12.2); ctx.lineTo(13.6, 12.2); ctx.lineTo(12, 15); ctx.lineTo(13.6, 17.8); ctx.lineTo(10.4, 17.8); ctx.lineTo(12, 15);
  ctx.closePath(); ctx.fill();
  // Olhos.
  ctx.fillStyle = '#fff';
  circle(ctx, 10.7, 7.2, 1.05); ctx.fill();
  circle(ctx, 13.3, 7.2, 1.05); ctx.fill();
  ctx.fillStyle = PAL.ink;
  circle(ctx, 10.9, 7.4, 0.5); ctx.fill();
  circle(ctx, 13.5, 7.4, 0.5); ctx.fill();
  ctx.restore();
  if (level > 0) levelBadge(ctx, x + 19, y + 18, level);
}

// ----------------------------------------------------- pedra de damas
export const DISC_SIZE = 28;

function crown(ctx, cx, cy, w) {
  const h = w * 0.62;
  ctx.save();
  ctx.translate(cx - w / 2, cy - h / 2);
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.25);
  ctx.lineTo(w * 0.27, h * 0.6);
  ctx.lineTo(w * 0.5, 0);
  ctx.lineTo(w * 0.73, h * 0.6);
  ctx.lineTo(w, h * 0.25);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = GOLD[2];
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = GOLD[4];
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  circle(ctx, w * 0.5, h * 0.72, w * 0.08); ctx.fill();
  ctx.restore();
}

/** Pedra de damas (28x28) com o canto superior esquerdo em (x, y). */
export function drawDisc(ctx, x, y, color, { king = false, ghost = false } = {}) {
  const t = TEAM[color] || TEAM.branco;
  ctx.save();
  ctx.translate(x, y);
  if (ghost) ctx.globalAlpha = 0.4;
  softShadow(ctx, 14.6, 16.4, 12, 10.6, 0.35);
  // Lateral (espessura) e tampo.
  circle(ctx, 14, 15.2, 12.2);
  ctx.fillStyle = t.dark;
  ctx.fill();
  circle(ctx, 14, 13.6, 12.2);
  const dark = color === 'preto';
  ctx.fillStyle = litGradient(ctx, 14, 13.6, 12.2, dark
    ? ['#7a7590', '#4a4560', '#403b55', '#2d2840']
    : [mix(t.light, '#fff', 0.4), t.light, t.base, mix(t.base, t.dark, 0.5)]);
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = t.edge;
  ctx.stroke();
  // Anéis em relevo.
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(0,0,0,.18)';
  circle(ctx, 14, 13.9, 8.4); ctx.stroke();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.35)';
  circle(ctx, 14, 13.4, 8.4); ctx.stroke();
  if (king) crown(ctx, 14, 13.6, 11.5);
  ctx.restore();
}

// -------------------------------------------------------------- dado d8
// Octaedro visto de frente (42x42): 4 faces com luz diferente.
export const DIE_SIZE = 42;

/** Dado com valor (1-4, ou '?') na cor da direção sorteada. */
export function drawDie(ctx, x, y, value, color, { dim = false } = {}) {
  const t = TEAM[color] || TEAM.branco;
  const c = 21;
  const R = 19.5;
  ctx.save();
  ctx.translate(x, y);
  if (dim) ctx.globalAlpha = 0.55;
  softShadow(ctx, c + 1.5, c + 2.5, R * 0.8, R * 0.8, 0.25);
  const top = [c, c - R];
  const right = [c + R, c];
  const bottom = [c, c + R];
  const left = [c - R, c];
  const mid = [c, c];
  const face = (a, b, col) => {
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...mid); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  };
  face(left, top, mix(t.light, '#fff', 0.25));
  face(top, right, t.base);
  face(bottom, left, mix(t.base, t.dark, 0.35));
  face(right, bottom, t.dark);
  // Arestas e contorno arredondado.
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(...left); ctx.lineTo(...right); ctx.moveTo(...top); ctx.lineTo(...bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...top); ctx.lineTo(...right); ctx.lineTo(...bottom); ctx.lineTo(...left); ctx.closePath();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = t.edge;
  ctx.stroke();
  outlinedText(ctx, value, c, c, 17, '#fff', t.edge);
  ctx.restore();
}

// ------------------------------------------------------------- dominó
// Peça 24x48 (em pé) ou 48x24 (deitada).
export const TILE_W = 24;
export const TILE_L = 48;
const PIP_POS = {
  0: [],
  1: [[9, 9]],
  2: [[3, 3], [15, 15]],
  3: [[3, 3], [9, 9], [15, 15]],
  4: [[3, 3], [15, 3], [3, 15], [15, 15]],
  5: [[3, 3], [15, 3], [9, 9], [3, 15], [15, 15]],
  6: [[3, 3], [15, 3], [3, 9], [15, 9], [3, 15], [15, 15]],
};

/**
 * Desenha uma peça. vertical: a em cima, b embaixo; horizontal: a à
 * esquerda, b à direita. back = peça virada (escondida).
 */
export function drawTile(ctx, x, y, vertical, a, b, { back = false, glow = null, dim = false } = {}) {
  const w = vertical ? TILE_W : TILE_L;
  const h = vertical ? TILE_L : TILE_W;
  ctx.save();
  ctx.translate(x, y);
  if (glow) {
    ctx.save();
    roundRect(ctx, -1.6, -1.6, w + 3.2, h + 3.2, 5);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.restore();
  }
  if (dim) ctx.globalAlpha = 0.45;
  // Sombra e corpo.
  ctx.fillStyle = 'rgba(60,40,120,.14)';
  roundRect(ctx, 0.8, 1.4, w, h, 4); ctx.fill();
  roundRect(ctx, 0.3, 0.3, w - 0.6, h - 0.6, 4);
  ctx.fillStyle = back ? '#9b86ff' : '#ffffff';
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = back ? '#7c5cff' : '#cfc8e3';
  ctx.stroke();
  if (back) {
    // Losango no verso.
    ctx.strokeStyle = 'rgba(255,255,255,.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(w / 2, h * 0.25); ctx.lineTo(w * 0.78, h / 2); ctx.lineTo(w / 2, h * 0.75); ctx.lineTo(w * 0.22, h / 2); ctx.closePath(); ctx.stroke();
    ctx.restore();
    return;
  }
  // Divisória e pino.
  ctx.strokeStyle = '#d6d1e6';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  if (vertical) { ctx.moveTo(3.5, 24); ctx.lineTo(20.5, 24); } else { ctx.moveTo(24, 3.5); ctx.lineTo(24, 20.5); }
  ctx.stroke();
  ctx.fillStyle = litGradient(ctx, vertical ? 12 : 24, vertical ? 24 : 12, 1.8, [GOLD[0], GOLD[2], GOLD[3]]);
  circle(ctx, vertical ? 12 : 24, vertical ? 24 : 12, 1.6); ctx.fill();
  const face = (ox, oy, n, rot) => {
    for (const [px, py] of PIP_POS[n] || []) {
      const [qx, qy] = rot ? [py, 18 - px] : [px, py];
      const cx = ox + qx + 2;
      const cy = oy + qy + 2;
      ctx.fillStyle = PAL.ink;
      circle(ctx, cx, cy, 2.05); ctx.fill();
    }
  };
  if (vertical) { face(1, 1, a, false); face(1, 25, b, false); }
  else { face(1, 1, a, true); face(25, 1, b, true); }
  ctx.restore();
}

// ------------------------------------------------------------- mesas
// Mesas lisas: tampo de uma cor só e borda da mesma cor, um tom mais escuro.
// felt = [claro, base, escuro]: o tampo usa a base; a borda, o escuro.

/** Mesa redonda (centro cx, cy; raio externo r). */
export function tableRound(g, cx, cy, r, felt) {
  const rim = r * 0.07;
  g.save();
  circle(g, cx, cy + 2, r); g.fillStyle = 'rgba(60,40,120,.12)'; g.fill();
  circle(g, cx, cy, r); g.fillStyle = felt[2]; g.fill();
  circle(g, cx, cy, r - rim); g.fillStyle = felt[1]; g.fill();
  g.restore();
}

/** Mesa oval. */
export function tableOval(g, cx, cy, rx, ry, felt) {
  const rim = Math.min(rx, ry) * 0.09;
  g.save();
  g.beginPath(); g.ellipse(cx, cy + 2, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(60,40,120,.12)'; g.fill();
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = felt[2]; g.fill();
  g.beginPath(); g.ellipse(cx, cy, rx - rim, ry - rim, 0, 0, Math.PI * 2); g.fillStyle = felt[1]; g.fill();
  g.restore();
}

/** Mesa retangular de cantos arredondados (borda de `rim`). */
export function tableRect(g, x, y, w, h, felt, rim = 8, radius = 10) {
  g.save();
  roundRect(g, x, y + 2, w, h, radius); g.fillStyle = 'rgba(60,40,120,.12)'; g.fill();
  roundRect(g, x, y, w, h, radius); g.fillStyle = felt[2]; g.fill();
  roundRect(g, x + rim, y + rim, w - rim * 2, h - rim * 2, Math.max(2, radius - rim / 2));
  g.fillStyle = felt[1];
  g.fill();
  g.restore();
}

/** Selo arredondado (pílula) com texto, centrado em (cx, cy). */
export function pill(g, cx, cy, text, { size = 12, fill = PAL.danger, color = '#fff', stroke = 'rgba(0,0,0,.35)' } = {}) {
  g.save();
  g.font = `700 ${size}px ${FONT}`;
  const w = g.measureText(String(text)).width + size * 1.1;
  const h = size * 1.45;
  roundRect(g, cx - w / 2, cy - h / 2, w, h, h / 2);
  g.fillStyle = fill;
  g.fill();
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(text), cx, cy + size * 0.05);
  g.restore();
}
