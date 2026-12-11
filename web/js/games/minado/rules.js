// ===================================================================
//  CAMPO MINADO — 1 jogador.
//  - Abra todas as casas sem mina. O número diz quantas minas há em volta
//    (nas 8 casas vizinhas). Casa sem número abre as vizinhas sozinha.
//  - A primeira casa aberta nunca tem mina (nem as vizinhas dela).
//  - Bandeira marca onde você acha que tem mina (só um lembrete).
//  - Tocar num número com bandeiras suficientes em volta abre as outras
//    vizinhas de uma vez.
//  A "view" esconde as minas das casas fechadas.
// ===================================================================
import { clone, stamp } from '../state.js';

export const meta = { id: 'minado', name: 'Campo Minado', minPlayers: 1, maxPlayers: 1 };
export const LEVELS = {
  facil: { cols: 9, rows: 9, mines: 10, label: 'Fácil' },
  medio: { cols: 12, rows: 12, mines: 22, label: 'Médio' },
  dificil: { cols: 15, rows: 15, mines: 40, label: 'Difícil' },
};

export const OPTIONS = [
  {
    id: 'nivel', label: 'Nível',
    choices: Object.entries(LEVELS).map(([id, l]) => ({ id, label: l.label, hint: `${l.cols} x ${l.rows}, ${l.mines} minas.` })),
    default: 'facil',
  },
];

export function defaultColors() { return ['azul']; }

export function neighbors(s, i) {
  const c = i % s.cols;
  const r = Math.floor(i / s.cols);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < s.rows && cc >= 0 && cc < s.cols) out.push(rr * s.cols + cc);
    }
  }
  return out;
}

export function setup(list, opts = {}) {
  const nivel = LEVELS[opts.nivel] ? opts.nivel : 'facil';
  const L = LEVELS[nivel];
  const p = list[0];
  const n = L.cols * L.rows;
  return {
    opts: { nivel },
    players: [{ id: p.id, name: p.name, color: p.color || 'azul' }],
    cols: L.cols, rows: L.rows, mines: L.mines,
    mine: null, // gerado no primeiro toque
    open: Array(n).fill(false),
    flag: Array(n).fill(false),
    count: Array(n).fill(0),
    phase: 'play', won: false, boom: null, startedAt: null, endedAt: null, seq: 0, last: null,
  };
}

export function activePlayers(s) { return s.phase === 'play' ? [s.players[0].id] : []; }

/** Esconde minas e números das casas fechadas (até o fim). */
export function view(s) {
  if (s.phase !== 'play' || !s.mine) return { ...s, mine: s.mine && s.phase !== 'play' ? s.mine : null };
  return { ...s, mine: null, count: s.count.map((n, i) => (s.open[i] ? n : 0)) };
}

export function outcome(s) {
  if (s.phase !== 'over') return null;
  return { winners: s.won ? [s.players[0].id] : [] };
}

export function flagsLeft(s) { return s.mines - s.flag.filter(Boolean).length; }

function plant(s, safe, rnd) {
  const n = s.cols * s.rows;
  const keepOut = new Set([safe, ...neighbors(s, safe)]);
  const spots = [...Array(n).keys()].filter((i) => !keepOut.has(i));
  for (let k = spots.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [spots[k], spots[j]] = [spots[j], spots[k]]; }
  s.mine = Array(n).fill(false);
  for (const i of spots.slice(0, s.mines)) s.mine[i] = true;
  s.count = s.mine.map((m, i) => neighbors(s, i).filter((j) => s.mine[j]).length);
}

/** Abre uma casa (e as vizinhas, se for zero). Devolve a lista na ordem em que abriram. */
function flood(s, start) {
  const opened = [];
  const queue = [start];
  while (queue.length) {
    const i = queue.shift();
    if (s.open[i] || s.flag[i]) continue;
    s.open[i] = true;
    opened.push(i);
    if (!s.mine[i] && s.count[i] === 0) for (const j of neighbors(s, i)) if (!s.open[j]) queue.push(j);
  }
  return opened;
}

function settle(s, opened, by) {
  const hit = opened.find((i) => s.mine[i]);
  if (hit != null) {
    s.phase = 'over';
    s.won = false;
    s.boom = hit;
    s.endedAt = Date.now();
    stamp(s, { kind: 'boom', cell: hit, opened, from: by });
    return s;
  }
  const left = s.open.filter((o, i) => !o && !s.mine[i]).length;
  if (!left) {
    s.phase = 'over';
    s.won = true;
    s.endedAt = Date.now();
    s.mine.forEach((m, i) => { if (m) s.flag[i] = true; });
    stamp(s, { kind: 'win', opened, from: by });
    return s;
  }
  stamp(s, { kind: 'open', opened, from: by });
  return s;
}

export function act(prev, playerId, a, rnd = Math.random) {
  if (!a || prev.players[0].id !== playerId) return null;
  if (a.type === 'restart') return setup([prev.players[0]], prev.opts);
  if (prev.phase !== 'play') return null;
  const i = a.cell;
  if (!Number.isInteger(i) || i < 0 || i >= prev.cols * prev.rows) return null;
  const s = clone(prev);
  if (a.type === 'flag') {
    if (s.open[i]) return null;
    s.flag[i] = !s.flag[i];
    stamp(s, { kind: s.flag[i] ? 'flag' : 'unflag', cell: i });
    return s;
  }
  if (a.type === 'open') {
    if (s.flag[i]) return null;
    if (!s.mine) { plant(s, i, rnd); s.startedAt = Date.now(); }
    if (s.open[i]) {
      // Número com bandeiras suficientes em volta: abre as outras vizinhas.
      const around = neighbors(s, i);
      const flags = around.filter((j) => s.flag[j]).length;
      if (!s.count[i] || flags !== s.count[i]) return null;
      const opened = [];
      for (const j of around) if (!s.open[j] && !s.flag[j]) opened.push(...flood(s, j));
      if (!opened.length) return null;
      return settle(s, opened, i);
    }
    return settle(s, flood(s, i), i);
  }
  return null;
}
