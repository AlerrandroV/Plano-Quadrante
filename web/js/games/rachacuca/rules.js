// ===================================================================
//  RACHA-CUCA — 1 jogador. Peças numeradas num quadro com um espaço vazio.
//  - Toque numa peça na mesma linha ou coluna do espaço: ela (e as que
//    estiverem no caminho) deslizam para lá.
//  - Coloque as peças em ordem (1, 2, 3...) com o espaço no último canto.
//  - 4x4, 5x5 ou 6x6. O embaralhamento sempre tem solução.
// ===================================================================
import { clone, stamp } from '../state.js';

export const meta = { id: 'rachacuca', name: 'Racha-cuca', minPlayers: 1, maxPlayers: 1 };

export const OPTIONS = [
  {
    id: 'tamanho', label: 'Tamanho',
    choices: [
      { id: '4', label: '4 x 4', hint: '15 peças.' },
      { id: '5', label: '5 x 5', hint: '24 peças.' },
      { id: '6', label: '6 x 6', hint: '35 peças.' },
    ],
    default: '4',
  },
];

export function defaultColors() { return ['azul']; }

export const solved = (n) => [...Array(n * n - 1).keys()].map((k) => k + 1).concat(0);
export const isSolved = (tiles) => tiles.every((v, i) => v === (i === tiles.length - 1 ? 0 : i + 1));

/** Embaralha com movimentos válidos a partir do quadro montado (sempre tem solução). */
export function scramble(n, rnd = Math.random) {
  const t = solved(n);
  let blank = n * n - 1;
  let prev = -1;
  const steps = 300 + n * n * 30;
  for (let k = 0; k < steps || isSolved(t); k++) {
    const r = Math.floor(blank / n);
    const c = blank % n;
    const opts = [];
    if (r > 0) opts.push(blank - n);
    if (r < n - 1) opts.push(blank + n);
    if (c > 0) opts.push(blank - 1);
    if (c < n - 1) opts.push(blank + 1);
    const choices = opts.filter((o) => o !== prev);
    const j = choices[Math.floor(rnd() * choices.length)];
    t[blank] = t[j];
    t[j] = 0;
    prev = blank;
    blank = j;
  }
  return t;
}

export function setup(list, opts = {}, rnd = Math.random) {
  const n = [4, 5, 6].includes(Number(opts.tamanho)) ? Number(opts.tamanho) : 4;
  const p = list[0];
  return {
    opts: { tamanho: String(n) },
    players: [{ id: p.id, name: p.name, color: p.color || 'azul' }],
    n, tiles: opts.tiles || scramble(n, rnd), moves: 0, slides: 0,
    phase: 'play', won: false, startedAt: null, endedAt: null, seq: 0, last: null,
  };
}

export function activePlayers(s) { return s.phase === 'play' ? [s.players[0].id] : []; }
export function view(s) { return s; }
export function outcome(s) {
  if (s.phase !== 'over') return null;
  return { winners: s.won ? [s.players[0].id] : [] };
}

/** Peças que andam se tocar na casa `cell` (da mais perto do espaço para a mais longe), ou null. */
export function slidePath(s, cell) {
  const { n, tiles } = s;
  const blank = tiles.indexOf(0);
  if (cell === blank || cell < 0 || cell >= n * n) return null;
  const br = Math.floor(blank / n);
  const bc = blank % n;
  const r = Math.floor(cell / n);
  const c = cell % n;
  if (r !== br && c !== bc) return null;
  const step = r === br ? (c > bc ? 1 : -1) : (r > br ? n : -n);
  const path = [];
  for (let k = blank + step; ; k += step) { path.push(k); if (k === cell) break; }
  return path;
}

export function act(prev, playerId, a, rnd = Math.random) {
  if (!a || prev.players[0].id !== playerId) return null;
  if (a.type === 'restart') return setup([prev.players[0]], prev.opts, rnd);
  if (a.type !== 'move' || prev.phase !== 'play') return null;
  const path = slidePath(prev, a.cell);
  if (!path) return null;
  const s = clone(prev);
  if (s.startedAt == null) s.startedAt = Date.now();
  let blank = s.tiles.indexOf(0);
  const moved = [];
  for (const k of path) {
    moved.push({ tile: s.tiles[k], from: k, to: blank });
    s.tiles[blank] = s.tiles[k];
    s.tiles[k] = 0;
    blank = k;
  }
  s.moves += 1;
  s.slides += path.length;
  if (isSolved(s.tiles)) {
    s.phase = 'over';
    s.won = true;
    s.endedAt = Date.now();
  }
  stamp(s, { kind: s.won ? 'win' : 'move', moved });
  return s;
}
