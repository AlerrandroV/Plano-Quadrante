// ===================================================================
//  JOGO DA MEMÓRIA — 1 a 4 jogadores, pares de figuras.
//  - Na sua vez, vire duas cartas. Formou par: fica com ele e joga de novo.
//    Não formou: as duas ficam à mostra até o próximo jogador virar uma carta.
//  - Acabaram as cartas: vence quem tiver mais pares.
//  - Sozinho: tente achar todos os pares com o menor número de tentativas.
//  A "view" esconde as figuras das cartas viradas para baixo.
// ===================================================================
import { assignColors, COLOR_ORDER } from '../../ui/colors.js';
import { clone, shuffle, addLog, stamp } from '../state.js';

export const meta = { id: 'memoria', name: 'Jogo da memória', minPlayers: 1, maxPlayers: 4 };
export const ICON_COUNT = 18;

export const OPTIONS = [
  {
    id: 'pares', label: 'Cartas',
    choices: [
      { id: '8', label: '16 cartas', hint: '8 pares, em 4 x 4.' },
      { id: '12', label: '24 cartas', hint: '12 pares, em 6 x 4.' },
      { id: '18', label: '36 cartas', hint: '18 pares, em 6 x 6.' },
    ],
    default: '8',
  },
];

/** Colunas e linhas da mesa para cada quantidade de pares. */
export function gridOf(pairs) {
  return pairs === 18 ? [6, 6] : pairs === 12 ? [6, 4] : [4, 4];
}

export function defaultColors(n) { return COLOR_ORDER.slice(0, n); }

export function setup(list, opts = {}, rnd = Math.random) {
  const o = { pares: '8', ...opts };
  const pairs = [8, 12, 18].includes(Number(o.pares)) ? Number(o.pares) : 8;
  const icons = shuffle([...Array(ICON_COUNT).keys()], rnd).slice(0, pairs);
  const cards = shuffle([...icons, ...icons], rnd).map((icon) => ({ icon, owner: null }));
  const players = assignColors(list.slice(0, 4), defaultColors(list.length)).map(({ id, name, color }) => ({ id, name, color, pairs: 0 }));
  const s = {
    players, opts: o, pairs, cards, up: [], shown: [], revealed: [], turn: 0, moves: 0,
    phase: 'play', startedAt: null, endedAt: null, seq: 0, last: null, log: [],
  };
  addLog(s, players.length > 1 ? `${players[0].name} começa.` : 'Ache todos os pares.');
  return s;
}

export function activePlayers(s) { return s.phase === 'play' ? [s.players[s.turn].id] : []; }

/** Figura visível de cada carta (null = virada para baixo). */
export function faceOf(s, i) {
  const c = s.cards[i];
  return c.owner != null || s.up.includes(i) || s.shown.includes(i) ? c.icon : null;
}

export function view(s) {
  return { ...s, cards: s.cards.map((c, i) => ({ owner: c.owner, icon: faceOf(s, i) })) };
}

export function outcome(s) {
  if (s.phase !== 'over') return null;
  if (s.players.length === 1) return { winners: [s.players[0].id] };
  const best = Math.max(...s.players.map((p) => p.pairs));
  return { winners: s.players.filter((p) => p.pairs === best).map((p) => p.id) };
}

export function act(prev, playerId, a, rnd = Math.random) {
  const idx = prev.players.findIndex((p) => p.id === playerId);
  if (idx < 0 || !a) return null;
  if (a.type === 'restart') {
    if (prev.phase !== 'over') return null;
    return setup(prev.players.map(({ id, name, color }) => ({ id, name, color })), prev.opts, rnd);
  }
  if (a.type !== 'flip' || prev.phase !== 'play' || prev.turn !== idx) return null;
  const i = a.card;
  const c = prev.cards[i];
  if (!c || c.owner != null || prev.up.includes(i)) return null;
  const s = clone(prev);
  const p = s.players[idx];
  s.shown = []; // o par errado anterior volta para baixo
  s.up.push(i);
  s.revealed.push([i, c.icon]);
  if (s.startedAt == null) s.startedAt = Date.now();
  if (s.up.length < 2) {
    stamp(s, { kind: 'flip', by: idx, card: i });
    return s;
  }
  const [x, y] = s.up;
  s.up = [];
  s.moves += 1;
  if (s.cards[x].icon === s.cards[y].icon) {
    s.cards[x].owner = idx;
    s.cards[y].owner = idx;
    p.pairs += 1;
    const left = s.cards.filter((k) => k.owner == null).length;
    if (!left) {
      s.phase = 'over';
      s.endedAt = Date.now();
      if (s.players.length === 1) addLog(s, `Todos os pares em ${s.moves} tentativas!`);
      else {
        const best = Math.max(...s.players.map((q) => q.pairs));
        addLog(s, `Fim! ${s.players.filter((q) => q.pairs === best).map((q) => q.name).join(' e ')} com ${best} pares.`);
      }
    } else addLog(s, s.players.length > 1 ? `${p.name} achou um par e joga de novo.` : `Par! ${left === 2 ? 'Falta 1.' : `Faltam ${left / 2}.`}`);
    stamp(s, { kind: 'match', by: idx, cards: [x, y] });
  } else {
    s.shown = [x, y];
    if (s.players.length > 1) s.turn = (s.turn + 1) % s.players.length;
    addLog(s, s.players.length > 1 ? `Não formou par. Vez de ${s.players[s.turn].name}.` : 'Não formou par.');
    stamp(s, { kind: 'miss', by: idx, cards: [x, y] });
  }
  return s;
}
