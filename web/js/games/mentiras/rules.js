// ===================================================================
//  JOGO DAS MENTIRAS — blefe e eliminação (2 a 4 jogadores)
//
//  Inspirado na mecânica de "Festa das Mentiras" / Liar's Deck; nome,
//  cartas e visual são próprios da plataforma.
//
//  - Baralho de 20 cartas: 6 Sóis, 6 Luas, 6 Estrelas e 2 Curingas (o
//    Curinga vale como o símbolo da rodada).
//  - Cada jogador tem uma BOMBA com 6 fios: 1 explode, 5 são seguros
//    (ninguém sabe qual é qual). A cada duelo perdido, corta um fio.
//  - Rodada: embaralha, 5 cartas para cada um e sorteia a CARTA DA MESA
//    (Sol, Lua ou Estrela): o símbolo "verdadeiro" da rodada.
//  - Na vez: JOGAR de 1 a 3 cartas viradas para baixo, dizendo que todas
//    são do símbolo da mesa (verdade ou blefe), OU DUVIDAR ("Mentiroso!")
//    da jogada do jogador anterior.
//  - Duvidou: as cartas são reveladas. Alguma carta não é do símbolo
//    nem Curinga -> quem jogou mentiu e corta um fio. Todas certas ->
//    quem duvidou corta um fio. Fio seguro: nova rodada. Fio que explode:
//    eliminado. A nova rodada começa por quem perdeu o duelo (ou pelo
//    seguinte, se ele explodiu).
//  - Quem baixa a última carta e ninguém duvida fica IMUNE até o fim da
//    rodada. Se só um jogador ainda tem cartas, ele é obrigado a duvidar
//    da última jogada.
//  - Vence o último sobrevivente.
// ===================================================================
import { assignColors } from '../../ui/colors.js';

export const meta = { id: 'mentiras', name: 'Jogo das Mentiras', minPlayers: 2, maxPlayers: 4 };
export const HAND = 5;
export const WIRES = 6;
export const MAX_PLAY = 3;
export const SYMBOLS = ['sol', 'lua', 'estrela'];
export const LABEL = { sol: 'Sol', lua: 'Lua', estrela: 'Estrela', curinga: 'Curinga' };
export const PLURAL = { sol: 'Sóis', lua: 'Luas', estrela: 'Estrelas', curinga: 'Curingas' };

// Cartas: id 0-19 -> símbolo.
export const CARDS = [
  ...Array(6).fill('sol'), ...Array(6).fill('lua'), ...Array(6).fill('estrela'), 'curinga', 'curinga',
];
/** Quantas cartas "verdadeiras" existem numa rodada (6 do símbolo + 2 Curingas). */
export const TRUE_TOTAL = 8;

export const isTrue = (id, mesa) => CARDS[id] === mesa || CARDS[id] === 'curinga';
/** "2 Sóis", "1 Lua". */
export const claimText = (n, mesa) => `${n} ${n === 1 ? LABEL[mesa] : PLURAL[mesa]}`;

const clone = (s) => JSON.parse(JSON.stringify(s));
function log(s, text) { s.log = [...s.log.slice(-7), text]; }
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function defaultColors() {
  return ['azul', 'vermelho', 'verde', 'laranja'];
}

export function setup(list) {
  const players = assignColors(list.slice(0, meta.maxPlayers), defaultColors())
    .map((p) => ({
      id: p.id, name: p.name, color: p.color,
      hand: [], cut: [], lethal: Math.floor(Math.random() * WIRES), out: false,
    }));
  const s = {
    players, phase: 'play', mesa: 'sol', round: 0, turn: 0,
    pile: [],        // jogadas da rodada: [{ pid, cards }] (fechadas)
    duel: null,      // último duelo: { accuser, accused, cards, lie, loser, wire, boom }
    cutter: null,    // quem precisa cortar um fio agora (fase 'cut')
    winner: null, seq: 0, last: null, log: [],
  };
  newRound(s, Math.floor(Math.random() * players.length));
  return s;
}

/** Cartas na mão (na "view" de outro jogador, a mão vem vazia e o total em handCount). */
const cardsOf = (p) => p.handCount ?? p.hand.length;
const alive = (s) => s.players.map((_, i) => i).filter((i) => !s.players[i].out);
/** Próximo jogador vivo e com cartas depois de `i` (ou -1). */
function nextWithCards(s, i) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const j = (i + k) % n;
    if (!s.players[j].out && s.players[j].hand.length) return j;
  }
  return -1;
}
function nextAlive(s, i) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!s.players[j].out) return j; }
  return -1;
}

function newRound(s, starter) {
  s.round += 1;
  s.phase = 'play';
  s.mesa = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  s.pile = [];
  s.cutter = null;
  const deck = shuffle(CARDS.map((_, i) => i));
  for (const i of alive(s)) s.players[i].hand = deck.splice(0, HAND);
  for (const p of s.players) if (p.out) p.hand = [];
  s.turn = s.players[starter].out ? nextAlive(s, starter) : starter;
  log(s, `Rodada ${s.round}: a carta da mesa é ${LABEL[s.mesa].toUpperCase()}.`);
}

/** Última jogada da mesa (a que pode ser desafiada), ou null. */
export function lastPlay(state) {
  return state.pile.length ? state.pile[state.pile.length - 1] : null;
}

/** Quem está na vez tem que duvidar (é o único que ainda tem cartas)? */
export function mustChallenge(state) {
  if (state.phase !== 'play' || !lastPlay(state)) return false;
  return alive(state).filter((i) => cardsOf(state.players[i]) > 0).length === 1;
}

/** Pode duvidar agora? (só da jogada imediatamente anterior, de outro jogador) */
export function canChallenge(state) {
  const lp = lastPlay(state);
  return state.phase === 'play' && !!lp && lp.pid !== state.turn;
}

/** Jogadores imunes nesta rodada (sem cartas e sem jogada pendente). */
export function isImmune(state, i) {
  const p = state.players[i];
  if (p.out || cardsOf(p) || state.phase === 'over') return false;
  const lp = lastPlay(state);
  return !(lp && lp.pid === i);
}

export function activePlayers(state) {
  if (state.phase === 'play') return [state.players[state.turn].id];
  if (state.phase === 'cut') return [state.players[state.cutter].id];
  return [];
}

export function pendingPlayers(state) {
  return activePlayers(state);
}

/** Cada um vê a própria mão; as cartas da mesa ficam fechadas (menos as do duelo). */
export function view(state, playerId) {
  const v = clone(state);
  const over = state.phase === 'over';
  v.players.forEach((p) => {
    p.handCount = p.hand.length;
    if (!over && p.id !== playerId) p.hand = [];
    // O fio que explode só aparece depois que explodiu (ou no fim).
    if (!over && !p.out) p.lethal = null;
  });
  v.pile = state.pile.map((pl) => ({ pid: pl.pid, n: pl.cards.length, cards: [] }));
  return v;
}

export function outcome(state) {
  if (state.phase !== 'over') return null;
  return { winners: state.winner != null ? [state.players[state.winner].id] : [] };
}

// ---------------------------------------------------------------- act

export function act(prev, playerId, action) {
  if (!action || typeof action !== 'object') return null;
  const idx = prev.players.findIndex((p) => p.id === playerId);
  if (idx < 0) return null;
  if (action.type === 'restart') {
    if (prev.phase !== 'over') return null;
    return setup(prev.players.map(({ id, name, color }) => ({ id, name, color })));
  }
  const s = clone(prev);
  const me = s.players[idx];

  if (action.type === 'cut') {
    if (s.phase !== 'cut' || s.cutter !== idx) return null;
    const free = [...Array(WIRES).keys()].filter((w) => !me.cut.includes(w));
    const wire = action.wire == null ? free[Math.floor(Math.random() * free.length)] : action.wire;
    if (!free.includes(wire)) return null;
    me.cut.push(wire);
    const boom = wire === me.lethal;
    s.duel = { ...s.duel, wire, boom };
    s.last = { seq: ++s.seq, kind: boom ? 'boom' : 'safe', pid: idx, wire };
    if (boom) {
      me.out = true;
      me.hand = [];
      log(s, `BUM! A bomba de ${me.name} explodiu. ${me.name} está fora.`);
      const rest = alive(s);
      if (rest.length === 1) {
        s.phase = 'over';
        s.winner = rest[0];
        s.cutter = null;
        log(s, `${s.players[rest[0]].name} sobreviveu e venceu!`);
        return s;
      }
      newRound(s, nextAlive(s, idx));
    } else {
      log(s, `${me.name} cortou um fio: seguro! (${WIRES - me.cut.length} restantes)`);
      newRound(s, idx);
    }
    return s;
  }

  if (s.phase !== 'play' || s.turn !== idx) return null;

  if (action.type === 'challenge') {
    if (!canChallenge(s)) return null;
    const lp = lastPlay(s);
    const accused = s.players[lp.pid];
    const lie = lp.cards.some((c) => !isTrue(c, s.mesa));
    const loser = lie ? lp.pid : idx;
    s.duel = { accuser: idx, accused: lp.pid, cards: lp.cards.slice(), mesa: s.mesa, lie, loser, wire: null, boom: null };
    s.phase = 'cut';
    s.cutter = loser;
    s.last = { seq: ++s.seq, kind: 'challenge', pid: idx, accused: lp.pid, lie };
    log(s, `${me.name}: "Mentiroso!" — ${accused.name} ${lie ? 'MENTIU' : 'falou a VERDADE'}.`);
    log(s, `${s.players[loser].name} vai cortar um fio.`);
    return s;
  }

  if (action.type === 'play') {
    if (mustChallenge(s)) return null;
    const ids = Array.isArray(action.cards) ? action.cards : [];
    if (ids.length < 1 || ids.length > MAX_PLAY || new Set(ids).size !== ids.length) return null;
    if (!ids.every((c) => me.hand.includes(c))) return null;
    me.hand = me.hand.filter((c) => !ids.includes(c));
    s.pile.push({ pid: idx, cards: ids.slice() });
    s.duel = null;
    s.last = { seq: ++s.seq, kind: 'play', pid: idx, n: ids.length };
    log(s, `${me.name} jogou: "${claimText(ids.length, s.mesa)}".${me.hand.length ? '' : ' (sem cartas)'}`);
    const next = nextWithCards(s, idx);
    // Ninguém mais tem cartas (nem quem jogou): o próximo vivo é obrigado
    // a duvidar dessa última jogada.
    s.turn = next >= 0 ? next : nextAlive(s, idx);
    return s;
  }

  return null;
}
