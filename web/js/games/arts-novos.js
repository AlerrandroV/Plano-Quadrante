// Ilustrações do catálogo (128x80) dos jogos novos: Jogo da velha, Ludo,
// Forca, Jogo da memória, Sudoku, Campo Minado, Racha-cuca, Siga as Cores
// e Encaixe. Mesmo estilo das outras: cores sólidas, formas simples.
import { TEAM, roundRect, circle, drawPawn } from '../ui/gfx.js';

const W = 128;
const H = 80;
const bg = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };

export function artVelha(g) {
  bg(g, '#f2f9f4');
  g.lineCap = 'round';
  g.strokeStyle = '#a9d9bb'; g.lineWidth = 3;
  g.beginPath();
  for (const x of [52, 76]) { g.moveTo(x, 8); g.lineTo(x, 72); }
  for (const y of [30, 52]) { g.moveTo(30, y); g.lineTo(98, y); }
  g.stroke();
  const X = (cx, cy) => { g.strokeStyle = TEAM.azul.base; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.moveTo(cx + 6, cy - 6); g.lineTo(cx - 6, cy + 6); g.stroke(); };
  const O = (cx, cy) => { g.strokeStyle = TEAM.vermelho.base; g.lineWidth = 4; circle(g, cx, cy, 7); g.stroke(); };
  X(41, 19); O(64, 19); X(64, 41); O(87, 41); X(87, 63); O(41, 63);
  g.strokeStyle = 'rgba(40,64,52,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(35, 13); g.lineTo(93, 69); g.stroke();
}

export function artLudo(g) {
  bg(g, '#ffffff');
  const cs = [TEAM.vermelho.base, TEAM.verde.base, TEAM.laranja.base, TEAM.azul.base];
  const s = 34;
  [[0, 0], [W - s, 0], [W - s, H - s], [0, H - s]].forEach(([x, y], i) => {
    roundRect(g, x + 2, y + 2, s - 4, s - 4, 6); g.fillStyle = cs[i]; g.fill();
    roundRect(g, x + 8, y + 8, s - 16, s - 16, 4); g.fillStyle = '#ffffff'; g.fill();
  });
  // Cruz central com as casas.
  g.fillStyle = '#e5f0e9';
  g.fillRect(s, H / 2 - 7, W - 2 * s, 14);
  g.fillRect(W / 2 - 7, 0, 14, H);
  g.fillStyle = '#ffffff';
  for (let x = s + 2; x < W - s; x += 10) g.fillRect(x, H / 2 - 5, 8, 10);
  g.beginPath(); g.moveTo(W / 2, H / 2 - 9); g.lineTo(W / 2 + 9, H / 2); g.lineTo(W / 2, H / 2 + 9); g.lineTo(W / 2 - 9, H / 2); g.closePath(); g.fillStyle = '#f6b21a'; g.fill();
  drawPawn(g, 5, 5, 'vermelho');
  drawPawn(g, W - 29, H - 29, 'azul');
  drawPawn(g, 40, H / 2 - 15, 'verde');
  drawPawn(g, 74, H / 2 - 15, 'laranja');
}

export function artForca(g) {
  bg(g, '#f2f9f4');
  g.strokeStyle = '#7a5a3c'; g.lineWidth = 3.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(10, 74); g.lineTo(44, 74); g.moveTo(20, 74); g.lineTo(20, 8); g.lineTo(46, 8); g.lineTo(46, 16); g.stroke();
  g.strokeStyle = '#284034'; g.lineWidth = 2.5;
  circle(g, 46, 23, 7); g.stroke();
  g.beginPath(); g.moveTo(46, 30); g.lineTo(46, 50); g.moveTo(46, 36); g.lineTo(38, 44); g.moveTo(46, 36); g.lineTo(54, 44); g.stroke();
  // Palavra com letras e espaços.
  const word = ['G', 'A', '', 'O'];
  word.forEach((ch, i) => {
    const x = 66 + i * 15;
    g.fillStyle = '#284034'; g.fillRect(x, 58, 11, 2.5);
    if (ch) { g.font = '700 14px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillStyle = TEAM.azul.base; g.fillText(ch, x + 5.5, 54); }
  });
  g.font = '700 11px Fredoka, sans-serif'; g.fillStyle = TEAM.vermelho.base; g.textAlign = 'left'; g.fillText('X  R  M', 68, 24);
}

export function artMemoria(g) {
  bg(g, '#e3f5ea');
  const pos = [[6, 6], [36, 6], [66, 6], [96, 6], [6, 44], [36, 44], [66, 44], [96, 44]];
  pos.forEach(([x, y], i) => {
    roundRect(g, x, y, 26, 30, 5);
    const open = i === 1 || i === 6;
    g.fillStyle = open ? '#ffffff' : '#1f9d63'; g.fill();
    if (open) {
      g.fillStyle = '#e0403a';
      g.beginPath(); g.moveTo(x + 13, y + 23); g.bezierCurveTo(x + 2, y + 14, x + 6, y + 5, x + 13, y + 11); g.bezierCurveTo(x + 20, y + 5, x + 24, y + 14, x + 13, y + 23); g.fill();
    } else {
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 14px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText('?', x + 13, y + 20);
    }
  });
}

export function artSudoku(g) {
  bg(g, '#ffffff');
  const x0 = 28; const c = 8; const y0 = 4;
  const nums = '5 3 . . 7 . . . . 6 . . 1 9 5 . . . . 9 8 . . . . 6 . 8 . . . 6 . . . 3 4 . . 8 . 3 . . 1 7 . . . 2 . . . 6 . 6 . . . . 2 8 . . . . 4 1 9 . . 5 . . . . 8 . . 7 9'.split(' ');
  g.font = '600 6.5px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let r = 0; r < 9; r++) {
    for (let k = 0; k < 9; k++) {
      if ((Math.floor(r / 3) + Math.floor(k / 3)) % 2 === 0) { g.fillStyle = '#eef8f1'; g.fillRect(x0 + k * c, y0 + r * c, c, c); }
      const n = nums[r * 9 + k];
      if (n !== '.') { g.fillStyle = r === 4 && k === 4 ? TEAM.azul.base : '#284034'; g.fillText(n, x0 + k * c + c / 2, y0 + r * c + c / 2 + 0.5); }
    }
  }
  g.strokeStyle = '#c3e4cf'; g.lineWidth = 0.6;
  g.beginPath(); for (let k = 0; k <= 9; k++) { g.moveTo(x0 + k * c, y0); g.lineTo(x0 + k * c, y0 + 9 * c); g.moveTo(x0, y0 + k * c); g.lineTo(x0 + 9 * c, y0 + k * c); } g.stroke();
  g.strokeStyle = '#1f9d63'; g.lineWidth = 1.4;
  g.beginPath(); for (let k = 0; k <= 9; k += 3) { g.moveTo(x0 + k * c, y0); g.lineTo(x0 + k * c, y0 + 9 * c); g.moveTo(x0, y0 + k * c); g.lineTo(x0 + 9 * c, y0 + k * c); } g.stroke();
}

export function artMinado(g) {
  bg(g, '#f2f9f4');
  const c = 14; const x0 = 8; const y0 = 5;
  const grid = [
    '..1#',
    '.12#',
    '12x#',
    '#f##',
    '####',
  ];
  const nCol = { 1: '#3b7fe0', 2: '#1f9d63', 3: '#e0403a' };
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 8; k++) {
      const ch = (grid[r] || '')[k] || '#';
      const x = x0 + k * c; const y = y0 + r * c;
      roundRect(g, x + 0.8, y + 0.8, c - 1.6, c - 1.6, 3);
      g.fillStyle = ch === '#' || ch === 'f' ? '#8fd3ab' : '#ffffff'; g.fill();
      if (nCol[ch]) { g.font = '700 9px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = nCol[ch]; g.fillText(ch, x + c / 2, y + c / 2 + 0.5); }
      if (ch === 'x') { g.fillStyle = '#2f3d36'; circle(g, x + c / 2, y + c / 2, 4); g.fill(); }
      if (ch === 'f') { g.fillStyle = '#e0403a'; g.beginPath(); g.moveTo(x + 5, y + 3); g.lineTo(x + 11, y + 5.5); g.lineTo(x + 5, y + 8); g.fill(); g.fillStyle = '#284034'; g.fillRect(x + 4.5, y + 3, 1.2, 8); }
    }
  }
}

export function artRachaCuca(g) {
  bg(g, '#e3f5ea');
  const c = 18; const x0 = 28; const y0 = 4;
  const order = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0];
  const cols = [TEAM.azul.base, TEAM.verde.base, TEAM.laranja.base, TEAM.vermelho.base];
  order.forEach((n, i) => {
    if (!n) return;
    const x = x0 + (i % 4) * c; const y = y0 + Math.floor(i / 4) * c;
    roundRect(g, x + 1, y + 1, c - 2, c - 2, 4); g.fillStyle = cols[Math.floor((n - 1) / 4)]; g.fill();
    g.font = '700 9px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(String(n), x + c / 2, y + c / 2 + 0.5);
  });
}

export const PAD_COLORS = ['#e0403a', '#3b7fe0', '#f6b21a', '#1f9d63', '#ff6fa5', '#f08a24'];

export function artCores(g) {
  bg(g, '#2f3d36');
  const pos = [[30, 22], [64, 14], [98, 22], [30, 58], [64, 66], [98, 58]];
  pos.forEach(([x, y], i) => {
    circle(g, x, y, 12); g.fillStyle = PAD_COLORS[i]; g.globalAlpha = i === 1 ? 1 : 0.55; g.fill(); g.globalAlpha = 1;
    if (i === 1) { circle(g, x, y, 15); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.stroke(); }
  });
  circle(g, 64, 40, 9); g.fillStyle = '#44554c'; g.fill();
  g.fillStyle = '#fff'; g.font = '700 10px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', 64, 40.5);
}

export const BLOCK_COLORS = ['#3b7fe0', '#f6b21a', '#1f9d63', '#e0403a', '#ff6fa5', '#f08a24', '#22b8c9'];

/** Bloco arredondado com brilho (estilo próprio do Encaixe). */
export function drawBlock(g, x, y, s, color, { ghost = false } = {}) {
  if (ghost) {
    roundRect(g, x + 1, y + 1, s - 2, s - 2, s * 0.28);
    g.strokeStyle = color; g.globalAlpha = 0.55; g.lineWidth = Math.max(0.8, s * 0.1); g.stroke(); g.globalAlpha = 1;
    return;
  }
  roundRect(g, x + 0.5, y + 0.5, s - 1, s - 1, s * 0.3); g.fillStyle = color; g.fill();
  circle(g, x + s * 0.34, y + s * 0.32, s * 0.14); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
}

export function artEncaixe(g) {
  bg(g, '#2f3d36');
  const s = 10; const x0 = 34;
  const cells = [
    [0, 7, 3], [1, 7, 3], [2, 7, 2], [3, 7, 2], [4, 7, 5], [5, 7, 5], [7, 7, 0], [8, 7, 0], [9, 7, 1],
    [0, 6, 3], [1, 6, 6], [2, 6, 2], [3, 6, 2], [5, 6, 5], [6, 6, 5], [7, 6, 0], [8, 6, 1], [9, 6, 1],
    [0, 5, 6], [1, 5, 6], [8, 5, 1],
    [4, 1, 4], [5, 1, 4], [5, 2, 4], [6, 2, 4],
  ];
  g.fillStyle = '#3a4a42'; g.fillRect(x0 - 2, 0, 10 * s + 4, H);
  for (const [c, r, k] of cells) drawBlock(g, x0 + c * s, r * s, s, BLOCK_COLORS[k]);
  for (const [c, r] of [[4, 4], [5, 4], [5, 5], [6, 5]]) drawBlock(g, x0 + c * s, r * s, s, BLOCK_COLORS[4], { ghost: true });
}
