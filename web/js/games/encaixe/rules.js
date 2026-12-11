// ===================================================================
//  ENCAIXE — 1 jogador. Blocos de quatro quadradinhos caem num poço de
//  10 x 20. Mova e gire cada bloco para completar linhas inteiras, que
//  somem e dão pontos. Os blocos caem cada vez mais rápido.
//  - A tela manda 'tick' no ritmo da queda; o resto vem dos botões:
//    left, right, rotate, soft (desce uma casa), drop (desce de uma vez),
//    pause.
//  - Bloco que não consegue descer no tick seguinte ao pouso fica preso.
//  - Pontos por linhas de uma vez: 100, 300, 500, 800 (x nível); descer de
//    uma vez: 2 por casa. Nível sobe a cada 10 linhas.
//  - Acaba quando um bloco novo não cabe. Vence (para o placar) quem
//    fizer pelo menos 20 linhas.
// ===================================================================
import { clone, stamp } from '../state.js';

export const meta = { id: 'encaixe', name: 'Encaixe', minPlayers: 1, maxPlayers: 1 };
export const COLS = 10;
export const ROWS = 20;
export const GOAL_LINES = 20;
export const OPTIONS = [
  {
    id: 'nivel', label: 'Começar no nível',
    choices: [
      { id: '1', label: '1', hint: 'Começa devagar.' },
      { id: '4', label: '4', hint: 'Começa mais rápido.' },
      { id: '8', label: '8', hint: 'Começa bem rápido.' },
    ],
    default: '1',
  },
];

// Formas (quadradinhos [coluna, linha] na posição de giro 0, numa caixa n x n).
export const SHAPES = [
  { n: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] }, // reta
  { n: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] }, // quadrado
  { n: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] }, // T
  { n: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] }, // S
  { n: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] }, // Z
  { n: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] }, // J
  { n: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }, // L
];

export function defaultColors() { return ['azul']; }

/** Quadradinhos de uma peça {k, r, x, y} no poço. */
export function cellsOf(p) {
  const { n, cells } = SHAPES[p.k];
  return cells.map(([c, r]) => {
    let cc = c;
    let rr = r;
    for (let i = 0; i < p.r; i++) [cc, rr] = [n - 1 - rr, cc];
    return [p.x + cc, p.y + rr];
  });
}

export function fits(board, p) {
  return cellsOf(p).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || board[y * COLS + x] < 0));
}

function refill(s, rnd) {
  while (s.queue.length < 7) {
    const bag = [0, 1, 2, 3, 4, 5, 6];
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    s.queue.push(...bag);
  }
}

function spawn(s, rnd) {
  refill(s, rnd);
  const k = s.queue.shift();
  refill(s, rnd);
  const n = SHAPES[k].n;
  s.piece = { k, r: 0, x: Math.floor((COLS - n) / 2), y: k === 0 ? -1 : 0 };
  s.landed = false;
  if (!fits(s.board, s.piece)) {
    s.phase = 'over';
    s.endedAt = Date.now();
    return false;
  }
  return true;
}

export function setup(list, opts = {}, rnd = Math.random) {
  const start = [1, 4, 8].includes(Number(opts.nivel)) ? Number(opts.nivel) : 1;
  const p = list[0];
  const s = {
    opts: { nivel: String(start) },
    players: [{ id: p.id, name: p.name, color: p.color || 'azul' }],
    board: Array(COLS * ROWS).fill(-1), queue: [], piece: null, landed: false,
    score: 0, lines: 0, startLevel: start, level: start, pieces: 0,
    phase: 'play', startedAt: Date.now(), endedAt: null, seq: 0, last: null,
  };
  spawn(s, rnd);
  return s;
}

export function activePlayers(s) { return s.phase === 'over' ? [] : [s.players[0].id]; }
export function view(s) { return s; }
export function outcome(s) {
  if (s.phase !== 'over') return null;
  return { winners: s.lines >= GOAL_LINES ? [s.players[0].id] : [] };
}

/** Intervalo da queda (ms) para o nível. */
export function gravityMs(level) {
  return Math.max(70, Math.round(800 * 0.86 ** (level - 1)));
}

/** Onde a peça pararia se caísse agora (linha y). */
export function dropY(board, p) {
  let y = p.y;
  while (fits(board, { ...p, y: y + 1 })) y++;
  return y;
}

function lock(s, rnd, how) {
  const cells = cellsOf(s.piece);
  for (const [x, y] of cells) if (y >= 0) s.board[y * COLS + x] = s.piece.k;
  const above = cells.some(([, y]) => y < 0);
  const full = [];
  for (let r = 0; r < ROWS; r++) {
    let ok = true;
    for (let c = 0; c < COLS; c++) if (s.board[r * COLS + c] < 0) { ok = false; break; }
    if (ok) full.push(r);
  }
  if (full.length) {
    const kept = [];
    for (let r = 0; r < ROWS; r++) if (!full.includes(r)) kept.push(s.board.slice(r * COLS, (r + 1) * COLS));
    s.board = [...Array(full.length).fill(null).flatMap(() => Array(COLS).fill(-1)), ...kept.flat()];
    s.score += [0, 100, 300, 500, 800][full.length] * s.level;
    s.lines += full.length;
    s.level = Math.max(s.startLevel, 1 + Math.floor(s.lines / 10));
  }
  s.pieces += 1;
  const placed = { k: s.piece.k, cells };
  if (above) { s.phase = 'over'; s.endedAt = Date.now(); }
  else spawn(s, rnd);
  stamp(s, { kind: s.phase === 'over' ? 'over' : full.length ? 'clear' : 'lock', rows: full, placed, how });
}

export function act(prev, playerId, a, rnd = Math.random) {
  if (!a || prev.players[0].id !== playerId) return null;
  if (a.type === 'restart') return prev.phase === 'over' || a.force ? setup([prev.players[0]], prev.opts, rnd) : null;
  if (a.type === 'pause') {
    if (prev.phase === 'over') return null;
    const s = clone(prev);
    s.phase = s.phase === 'paused' ? 'play' : 'paused';
    stamp(s, { kind: s.phase === 'paused' ? 'pause' : 'resume' });
    return s;
  }
  if (prev.phase !== 'play') return null;
  const s = clone(prev);
  const p = s.piece;
  const tryMove = (dx, dy, dr = 0) => {
    const q = { ...p, x: p.x + dx, y: p.y + dy, r: (p.r + dr + 4) % 4 };
    if (!fits(s.board, q)) return false;
    s.piece = q;
    return true;
  };
  switch (a.type) {
    case 'left':
    case 'right':
      if (!tryMove(a.type === 'left' ? -1 : 1, 0)) return null;
      s.landed = !fits(s.board, { ...s.piece, y: s.piece.y + 1 });
      stamp(s, { kind: 'shift' });
      return s;
    case 'rotate': {
      // Gira; se bater, tenta empurrar para os lados (ou um pouco para cima).
      const kicks = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]];
      const dr = a.dir === -1 ? -1 : 1;
      if (!kicks.some(([dx, dy]) => tryMove(dx, dy, dr))) return null;
      s.landed = !fits(s.board, { ...s.piece, y: s.piece.y + 1 });
      stamp(s, { kind: 'rotate' });
      return s;
    }
    case 'tick':
    case 'soft':
      if (tryMove(0, 1)) {
        s.landed = false;
        stamp(s, { kind: a.type === 'soft' ? 'soft' : 'fall' });
        return s;
      }
      if (a.type === 'tick' && !s.landed) { s.landed = true; stamp(s, { kind: 'land' }); return s; }
      lock(s, rnd, a.type);
      return s;
    case 'drop': {
      const y = dropY(s.board, p);
      s.score += 2 * (y - p.y);
      s.piece = { ...p, y };
      lock(s, rnd, 'drop');
      return s;
    }
    default:
      return null;
  }
}
