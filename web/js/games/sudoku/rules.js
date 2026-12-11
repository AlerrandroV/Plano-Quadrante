// ===================================================================
//  SUDOKU — 1 jogador. Grade 9x9 com solução única, em três níveis.
//  - Preencha cada linha, coluna e quadrado 3x3 com os números de 1 a 9,
//    sem repetir.
//  - Notas (números pequenos) ajudam a pensar; a dica revela uma casa.
//  - Números repetidos na mesma linha, coluna ou quadrado ficam vermelhos.
// ===================================================================
import { clone, stamp } from '../state.js';

export const meta = { id: 'sudoku', name: 'Sudoku', minPlayers: 1, maxPlayers: 1 };
// Quantas casas ficam preenchidas no começo (aproximado: só tira se a solução continuar única).
export const CLUES = { facil: 40, medio: 32, dificil: 26 };

export const OPTIONS = [
  {
    id: 'nivel', label: 'Nível',
    choices: [
      { id: 'facil', label: 'Fácil', hint: 'Cerca de 40 números já preenchidos.' },
      { id: 'medio', label: 'Médio', hint: 'Cerca de 32 números já preenchidos.' },
      { id: 'dificil', label: 'Difícil', hint: 'Cerca de 26 números já preenchidos.' },
    ],
    default: 'facil',
  },
];

export function defaultColors() { return ['azul']; }

const ROW = (i) => Math.floor(i / 9);
const COL = (i) => i % 9;
const BOX = (i) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
/** Casas que "enxergam" a casa i (mesma linha, coluna ou quadrado). */
export const PEERS = Array.from({ length: 81 }, (_, i) => {
  const out = [];
  for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) out.push(j);
  return out;
});

/** Conta soluções (para no limite). grid: array de 81 (0 = vazio). Altera e restaura a grade. */
export function countSolutions(grid, limit = 2, rnd = null, out = null) {
  let best = -1;
  let bestCands = null;
  for (let i = 0; i < 81; i++) {
    if (grid[i]) continue;
    let used = 0;
    for (const j of PEERS[i]) if (grid[j]) used |= 1 << grid[j];
    const cands = [];
    for (let n = 1; n <= 9; n++) if (!(used & (1 << n))) cands.push(n);
    if (!cands.length) return 0;
    if (!bestCands || cands.length < bestCands.length) { best = i; bestCands = cands; if (cands.length === 1) break; }
  }
  if (best < 0) { if (out) out.push(grid.slice()); return 1; }
  if (rnd) for (let k = bestCands.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [bestCands[k], bestCands[j]] = [bestCands[j], bestCands[k]]; }
  let total = 0;
  for (const n of bestCands) {
    grid[best] = n;
    total += countSolutions(grid, limit - total, rnd, out);
    grid[best] = 0;
    if (total >= limit) break;
  }
  return total;
}

/** Gera { puzzle, solution } com solução única. */
export function generate(level = 'facil', rnd = Math.random) {
  const out = [];
  countSolutions(Array(81).fill(0), 1, rnd, out);
  const solution = out[0];
  const puzzle = solution.slice();
  const order = [...Array(81).keys()];
  for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  const target = CLUES[level] || CLUES.facil;
  let clues = 81;
  for (const i of order) {
    if (clues <= target) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle.slice(), 2) !== 1) puzzle[i] = keep;
    else clues--;
  }
  return { puzzle, solution };
}

export function setup(list, opts = {}, rnd = Math.random) {
  const nivel = CLUES[opts.nivel] ? opts.nivel : 'facil';
  const p = list[0];
  const { puzzle, solution } = opts.puzzle ? { puzzle: opts.puzzle, solution: opts.solution } : generate(nivel, rnd);
  return {
    opts: { nivel },
    players: [{ id: p.id, name: p.name, color: p.color || 'azul' }],
    given: puzzle.map((n) => n > 0),
    grid: puzzle.slice(),
    solution,
    notes: Array(81).fill(0), // bits 1..9
    hints: 0, mistakes: 0,
    phase: 'play', won: false, startedAt: null, endedAt: null, seq: 0, last: null,
  };
}

export function activePlayers(s) { return s.phase === 'play' ? [s.players[0].id] : []; }
export function view(s) { return s; }
export function outcome(s) {
  if (s.phase !== 'over') return null;
  return { winners: s.won ? [s.players[0].id] : [] };
}

/** Casas com número repetido na linha, coluna ou quadrado. */
export function conflicts(grid) {
  const bad = new Set();
  for (let i = 0; i < 81; i++) {
    if (!grid[i]) continue;
    for (const j of PEERS[i]) if (grid[j] === grid[i]) { bad.add(i); bad.add(j); }
  }
  return bad;
}

function finish(s) {
  if (s.grid.every((n, i) => n === s.solution[i])) {
    s.phase = 'over';
    s.won = true;
    s.endedAt = Date.now();
    return true;
  }
  return false;
}

export function act(prev, playerId, a, rnd = Math.random) {
  if (!a || prev.players[0].id !== playerId) return null;
  if (a.type === 'restart') return setup([prev.players[0]], prev.opts, rnd);
  if (prev.phase !== 'play') return null;
  const i = a.cell;
  if (!Number.isInteger(i) || i < 0 || i > 80 || prev.given[i]) return null;
  const s = clone(prev);
  if (s.startedAt == null) s.startedAt = Date.now();
  if (a.type === 'set') {
    const n = a.n | 0;
    if (n < 0 || n > 9 || s.grid[i] === n) return null;
    s.grid[i] = n;
    if (n) {
      s.notes[i] = 0;
      // Tira essa nota das casas vizinhas.
      for (const j of PEERS[i]) s.notes[j] &= ~(1 << n);
      if (n !== s.solution[i]) s.mistakes += 1;
    }
    const done = finish(s);
    stamp(s, { kind: done ? 'win' : n ? 'set' : 'erase', cell: i, n });
    return s;
  }
  if (a.type === 'note') {
    const n = a.n | 0;
    if (n < 1 || n > 9 || s.grid[i]) return null;
    s.notes[i] ^= 1 << n;
    stamp(s, { kind: 'note', cell: i, n });
    return s;
  }
  if (a.type === 'hint') {
    if (s.grid[i] === s.solution[i]) return null;
    s.grid[i] = s.solution[i];
    s.notes[i] = 0;
    for (const j of PEERS[i]) s.notes[j] &= ~(1 << s.grid[i]);
    s.hints += 1;
    const done = finish(s);
    stamp(s, { kind: done ? 'win' : 'hint', cell: i, n: s.grid[i] });
    return s;
  }
  return null;
}
