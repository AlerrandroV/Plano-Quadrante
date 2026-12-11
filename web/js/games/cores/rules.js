// ===================================================================
//  SIGA AS CORES — 1 a 4 jogadores, 4 ou 6 cores.
//  - A mesa acende uma sequência de cores; repita na mesma ordem.
//  - Acertou a sequência inteira: ela ganha mais uma cor.
//  - Sozinho: vá o mais longe que conseguir (vence quem chegar à meta).
//  - Em grupo: cada um repete a sequência na sua vez e ela cresce a cada
//    acerto. Errou, está fora; o próximo repete a mesma sequência.
//    Vence quem sobrar.
// ===================================================================
import { assignColors, COLOR_ORDER } from '../../ui/colors.js';
import { clone, addLog, stamp } from '../state.js';

export const meta = { id: 'cores', name: 'Siga as Cores', minPlayers: 1, maxPlayers: 4 };
export const GOAL = { 4: 12, 6: 9 };

export const OPTIONS = [
  {
    id: 'cores', label: 'Cores',
    choices: [
      { id: '4', label: '4 cores', hint: `Clássico. Meta jogando sozinho: ${GOAL[4]} cores.` },
      { id: '6', label: '6 cores', hint: `Mais difícil. Meta jogando sozinho: ${GOAL[6]} cores.` },
    ],
    default: '4',
  },
];

export function defaultColors(n) { return COLOR_ORDER.slice(0, n); }

export function setup(list, opts = {}, rnd = Math.random) {
  const colors = Number(opts.cores) === 6 ? 6 : 4;
  const players = assignColors(list.slice(0, 4), defaultColors(list.length)).map(({ id, name, color }) => ({ id, name, color, best: 0, out: false }));
  const s = {
    players, opts: { cores: String(colors) }, colors, goal: GOAL[colors],
    sequence: [Math.floor(rnd() * colors)], pos: 0, turn: 0, round: 1,
    phase: 'input', winner: null, seq: 0, last: { seq: 0, kind: 'round', by: 0 }, log: [],
  };
  addLog(s, players.length > 1 ? `${players[0].name} começa. Observe as cores.` : 'Observe as cores e repita.');
  return s;
}

export function activePlayers(s) { return s.phase === 'input' ? [s.players[s.turn].id] : []; }
export function view(s) { return s; }
export function outcome(s) {
  if (s.phase !== 'over') return null;
  if (s.players.length === 1) return { winners: s.players[0].best >= s.goal ? [s.players[0].id] : [] };
  return { winners: s.winner != null ? [s.players[s.winner].id] : [] };
}

function nextAlive(s, from) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (!s.players[i].out) return i;
  }
  return from;
}

export function act(prev, playerId, a, rnd = Math.random) {
  const idx = prev.players.findIndex((p) => p.id === playerId);
  if (idx < 0 || !a) return null;
  if (a.type === 'restart') {
    if (prev.phase !== 'over') return null;
    return setup(prev.players.map(({ id, name, color }) => ({ id, name, color })), prev.opts, rnd);
  }
  if (a.type !== 'press' || prev.phase !== 'input' || prev.turn !== idx) return null;
  const c = a.c;
  if (!Number.isInteger(c) || c < 0 || c >= prev.colors) return null;
  const s = clone(prev);
  const p = s.players[idx];
  const solo = s.players.length === 1;
  if (c === s.sequence[s.pos]) {
    s.pos += 1;
    if (s.pos < s.sequence.length) { stamp(s, { kind: 'press', by: idx, c }); return s; }
    // Sequência completa.
    p.best = Math.max(p.best, s.sequence.length);
    s.sequence.push(Math.floor(rnd() * s.colors));
    s.pos = 0;
    s.round += 1;
    if (!solo) s.turn = nextAlive(s, idx);
    addLog(s, solo ? `${p.best} ${p.best === 1 ? 'cor' : 'cores'}! Agora ${s.sequence.length}.` : `${p.name} acertou ${p.best}. Vez de ${s.players[s.turn].name}: ${s.sequence.length} cores.`);
    stamp(s, { kind: 'round', by: s.turn, c, done: idx });
    return s;
  }
  // Errou.
  const expected = s.sequence[s.pos];
  if (solo) {
    s.phase = 'over';
    addLog(s, p.best >= s.goal ? `Fim: ${p.best} cores. Meta batida!` : `Fim: ${p.best} ${p.best === 1 ? 'cor' : 'cores'}. A meta era ${s.goal}.`);
    stamp(s, { kind: 'wrong', by: idx, c, expected });
    return s;
  }
  p.out = true;
  const alive = s.players.map((q, i) => i).filter((i) => !s.players[i].out);
  if (alive.length <= 1) {
    s.phase = 'over';
    s.winner = alive[0] ?? null;
    addLog(s, `${p.name} errou. ${s.players[s.winner].name} venceu!`);
    stamp(s, { kind: 'wrong', by: idx, c, expected });
    return s;
  }
  s.turn = nextAlive(s, idx);
  s.pos = 0;
  addLog(s, `${p.name} errou e está fora. Vez de ${s.players[s.turn].name}.`);
  stamp(s, { kind: 'wrong', by: idx, c, expected, next: s.turn });
  return s;
}
