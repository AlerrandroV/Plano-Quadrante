// ===================================================================
//  XADREZ — regras oficiais (FIDE)
//
//  - Peças: Rei, Dama, Torre, Bispo, Cavalo e Peão. As brancas começam.
//  - Roque (pequeno e grande): rei e torre sem ter mexido, casas entre
//    eles vazias, e o rei não pode estar em xeque, passar por casa atacada
//    nem terminar em xeque.
//  - En passant: o peão que avança duas casas pode ser capturado como se
//    tivesse avançado uma, só no lance seguinte.
//  - Promoção: o peão que chega à última fileira vira Dama, Torre, Bispo
//    ou Cavalo (à escolha).
//  - Não vale deixar o próprio rei em xeque. Sem lances: xeque-mate (se em
//    xeque, perde) ou afogamento (empate).
//  - Empates: afogamento, 50 lances sem captura nem lance de peão,
//    repetição tripla da posição, material insuficiente ou acordo.
//
//  Casas: índice r*8 + c (r = 0 é a fileira 1 das brancas; c = 0 é a
//  coluna "a"). Peças em letras: maiúscula = branca (K Q R B N P),
//  minúscula = preta.
// ===================================================================
import { assignColors } from '../../ui/colors.js';

export const meta = { id: 'xadrez', name: 'Xadrez', minPlayers: 2, maxPlayers: 2 };

export const sq = (r, c) => r * 8 + c;
export const rowOf = (i) => i >> 3;
export const colOf = (i) => i & 7;
export const isLight = (i) => (rowOf(i) + colOf(i)) % 2 === 1;
export const name = (i) => 'abcdefgh'[colOf(i)] + (rowOf(i) + 1);
export const sideOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
export const typeOf = (p) => (p ? p.toLowerCase() : null);
const other = (s) => (s === 'w' ? 'b' : 'w');
const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

// Nomes em português (notação: R = Rei, D = Dama, T = Torre, B = Bispo, C = Cavalo).
export const PT = { k: 'R', q: 'D', r: 'T', b: 'B', n: 'C', p: '' };
export const PIECE_NAME = { k: 'Rei', q: 'Dama', r: 'Torre', b: 'Bispo', n: 'Cavalo', p: 'Peão' };

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

const clone = (s) => JSON.parse(JSON.stringify(s));
function log(s, text) { s.log = [...s.log.slice(-5), text]; }

export function defaultColors() {
  return ['branco', 'preto'];
}

export function initialBoard() {
  const b = Array(64).fill(null);
  const back = 'rnbqkbnr';
  for (let c = 0; c < 8; c++) {
    b[sq(0, c)] = back[c].toUpperCase();
    b[sq(1, c)] = 'P';
    b[sq(6, c)] = 'p';
    b[sq(7, c)] = back[c];
  }
  return b;
}

/** players[0] joga de brancas (começa); players[1] de pretas. */
export function setup(list) {
  const players = assignColors(list.slice(0, 2), defaultColors())
    .map((p, i) => ({ id: p.id, name: p.name, color: p.color, side: i === 0 ? 'w' : 'b' }));
  const s = {
    players,
    board: initialBoard(),
    turn: 'w',
    castling: { K: true, Q: true, k: true, q: true },
    ep: -1,          // casa de en passant (ou -1)
    halfmove: 0,     // para a regra dos 50 lances
    fullmove: 1,
    seen: {},        // posições já vistas (repetição)
    phase: 'play',
    winner: null,
    endReason: '',
    check: false,
    drawOffer: null,
    last: null,
    moveSeq: 0,
    log: [],
  };
  s.seen[key(s)] = 1;
  log(s, `${players[0].name} começa com as brancas.`);
  return s;
}

export function sideIndex(state, side) {
  return state.players.findIndex((p) => p.side === side);
}

export function activePlayers(state) {
  return state.phase === 'over' ? [] : [state.players[sideIndex(state, state.turn)].id];
}

export function pendingPlayers(state) {
  if (state.phase === 'over') return [];
  if (state.drawOffer != null) return [state.players[1 - state.drawOffer].id];
  return activePlayers(state);
}

export function view(state) {
  return state; // nada é secreto
}

export function outcome(state) {
  if (state.phase !== 'over') return null;
  return { winners: state.winner != null ? [state.players[state.winner].id] : [] };
}

// ------------------------------------------------------ ataques e lances

/** A casa `i` está atacada por peças do lado `by`? */
export function attacked(board, i, by) {
  const r = rowOf(i);
  const c = colOf(i);
  const own = (p, t) => p && sideOf(p) === by && typeOf(p) === t;
  // Peões
  const pr = by === 'w' ? r - 1 : r + 1;
  for (const dc of [-1, 1]) if (inside(pr, c + dc) && own(board[sq(pr, c + dc)], 'p')) return true;
  for (const [dr, dc] of KNIGHT) if (inside(r + dr, c + dc) && own(board[sq(r + dr, c + dc)], 'n')) return true;
  for (const [dr, dc] of KING) if (inside(r + dr, c + dc) && own(board[sq(r + dr, c + dc)], 'k')) return true;
  const slide = (dirs, types) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr; let cc = c + dc;
      while (inside(rr, cc)) {
        const p = board[sq(rr, cc)];
        if (p) { if (sideOf(p) === by && types.includes(typeOf(p))) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  };
  return slide(ROOK, 'rq') || slide(BISHOP, 'bq');
}

export function kingSquare(board, side) {
  const k = side === 'w' ? 'K' : 'k';
  return board.indexOf(k);
}

export function inCheck(board, side) {
  const k = kingSquare(board, side);
  return k >= 0 && attacked(board, k, other(side));
}

/** Lances que seguem o movimento das peças (sem checar o próprio rei). */
function pseudoMoves(pos, side) {
  const { board, castling, ep } = pos;
  const out = [];
  const add = (from, to, extra = {}) => out.push({ from, to, ...extra });
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || sideOf(p) !== side) continue;
    const t = typeOf(p);
    const r = rowOf(i);
    const c = colOf(i);
    if (t === 'p') {
      const dir = side === 'w' ? 1 : -1;
      const start = side === 'w' ? 1 : 6;
      const last = side === 'w' ? 7 : 0;
      const push = (from, to, extra) => {
        if (rowOf(to) === last) for (const promo of ['q', 'r', 'b', 'n']) add(from, to, { ...extra, promo });
        else add(from, to, extra);
      };
      const one = sq(r + dir, c);
      if (inside(r + dir, c) && !board[one]) {
        push(i, one, {});
        const two = sq(r + 2 * dir, c);
        if (r === start && !board[two]) add(i, two, { double: true });
      }
      for (const dc of [-1, 1]) {
        if (!inside(r + dir, c + dc)) continue;
        const to = sq(r + dir, c + dc);
        if (board[to] && sideOf(board[to]) !== side) push(i, to, { capture: true });
        else if (to === ep) add(i, to, { capture: true, ep: true });
      }
    } else if (t === 'n' || t === 'k') {
      for (const [dr, dc] of t === 'n' ? KNIGHT : KING) {
        if (!inside(r + dr, c + dc)) continue;
        const to = sq(r + dr, c + dc);
        if (!board[to]) add(i, to);
        else if (sideOf(board[to]) !== side) add(i, to, { capture: true });
      }
      if (t === 'k') {
        // Roque (as casas atacadas são conferidas em legalMoves).
        const home = side === 'w' ? 4 : 60;
        if (i === home) {
          const K = side === 'w' ? 'K' : 'k';
          const Q = side === 'w' ? 'Q' : 'q';
          const R = side === 'w' ? 'R' : 'r';
          if (castling[K] && !board[home + 1] && !board[home + 2] && board[home + 3] === R) add(i, home + 2, { castle: 'K' });
          if (castling[Q] && !board[home - 1] && !board[home - 2] && !board[home - 3] && board[home - 4] === R) add(i, home - 2, { castle: 'Q' });
        }
      }
    } else {
      const dirs = t === 'r' ? ROOK : t === 'b' ? BISHOP : [...ROOK, ...BISHOP];
      for (const [dr, dc] of dirs) {
        let rr = r + dr; let cc = c + dc;
        while (inside(rr, cc)) {
          const to = sq(rr, cc);
          if (!board[to]) add(i, to);
          else { if (sideOf(board[to]) !== side) add(i, to, { capture: true }); break; }
          rr += dr; cc += dc;
        }
      }
    }
  }
  return out;
}

/** Aplica um lance numa posição { board, castling, ep } e devolve a nova. */
export function makeMove(pos, m) {
  const board = pos.board.slice();
  const castling = { ...pos.castling };
  const p = board[m.from];
  const side = sideOf(p);
  board[m.from] = null;
  if (m.ep) board[m.to + (side === 'w' ? -8 : 8)] = null;
  board[m.to] = m.promo ? (side === 'w' ? m.promo.toUpperCase() : m.promo) : p;
  if (m.castle) {
    const home = side === 'w' ? 4 : 60;
    if (m.castle === 'K') { board[home + 1] = board[home + 3]; board[home + 3] = null; }
    else { board[home - 1] = board[home - 4]; board[home - 4] = null; }
  }
  // Direitos de roque: rei ou torre mexeu, ou torre foi capturada no canto.
  if (p === 'K') { castling.K = false; castling.Q = false; }
  if (p === 'k') { castling.k = false; castling.q = false; }
  for (const [corner, right] of [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']]) {
    if (m.from === corner || m.to === corner) castling[right] = false;
  }
  const ep = m.double ? (m.from + m.to) / 2 : -1;
  return { board, castling, ep };
}

/** Lances legais do lado (ou da vez): { from, to, promo?, capture?, castle?, ep? } */
export function legalMoves(pos, side = pos.turn) {
  const enemy = other(side);
  return pseudoMoves(pos, side).filter((m) => {
    if (m.castle) {
      // Não pode estar em xeque nem passar por casa atacada.
      const step = m.castle === 'K' ? 1 : -1;
      if (attacked(pos.board, m.from, enemy) || attacked(pos.board, m.from + step, enemy)) return false;
    }
    const next = makeMove(pos, m);
    return !inCheck(next.board, side);
  });
}

/** Chave da posição (para a repetição tripla). */
function key(s) {
  const c = s.castling;
  return `${s.board.map((p) => p || '.').join('')}${s.turn}${c.K ? 'K' : ''}${c.Q ? 'Q' : ''}${c.k ? 'k' : ''}${c.q ? 'q' : ''}${s.ep}`;
}

/** Material insuficiente para dar mate (os dois lados). */
export function insufficient(board) {
  const pieces = board.map((p, i) => (p ? { t: typeOf(p), i } : null)).filter((x) => x && x.t !== 'k');
  if (!pieces.length) return true;
  if (pieces.length === 1 && (pieces[0].t === 'b' || pieces[0].t === 'n')) return true;
  // Só bispos, todos em casas da mesma cor.
  if (pieces.every((x) => x.t === 'b')) return new Set(pieces.map((x) => isLight(x.i))).size === 1;
  return false;
}

/** Notação em português do lance (ex.: Cf3, exd5, O-O, e8=D+). */
export function notation(pos, m) {
  const p = pos.board[m.from];
  const t = typeOf(p);
  let s;
  if (m.castle) s = m.castle === 'K' ? 'O-O' : 'O-O-O';
  else if (t === 'p') {
    s = (m.capture ? `${'abcdefgh'[colOf(m.from)]}x` : '') + name(m.to) + (m.promo ? `=${PT[m.promo]}` : '');
  } else {
    // Desambiguação: outra peça igual pode ir para a mesma casa?
    const rivals = legalMoves(pos, sideOf(p)).filter((o) => o.to === m.to && o.from !== m.from && pos.board[o.from] === p);
    let dis = '';
    if (rivals.length) {
      if (rivals.every((o) => colOf(o.from) !== colOf(m.from))) dis = 'abcdefgh'[colOf(m.from)];
      else if (rivals.every((o) => rowOf(o.from) !== rowOf(m.from))) dis = String(rowOf(m.from) + 1);
      else dis = name(m.from);
    }
    s = PT[t] + dis + (m.capture ? 'x' : '') + name(m.to);
  }
  return s;
}

// ---------------------------------------------------------------- act

export function act(prev, playerId, action) {
  if (!action || typeof action !== 'object') return null;
  const me = prev.players.findIndex((p) => p.id === playerId);
  if (me < 0) return null;
  if (action.type === 'restart') {
    if (prev.phase !== 'over') return null;
    return setup([prev.players[1], prev.players[0]]); // troca as cores
  }
  if (prev.phase === 'over') return null;
  const s = clone(prev);
  const player = s.players[me];
  const opp = 1 - me;

  switch (action.type) {
    case 'resign':
      log(s, `${player.name} desistiu.`);
      finish(s, opp, 'desistência');
      return s;
    case 'offer-draw':
      if (s.drawOffer != null) return null;
      s.drawOffer = me;
      log(s, `${player.name} propôs empate.`);
      return s;
    case 'answer-draw':
      if (s.drawOffer == null || s.drawOffer === me) return null;
      if (action.accept) { log(s, 'Empate combinado.'); finish(s, null, 'acordo'); }
      else { log(s, `${player.name} recusou o empate.`); s.drawOffer = null; }
      return s;
    case 'move': {
      if (player.side !== s.turn) return null;
      const promo = action.promo || null;
      const mv = legalMoves(s).find((m) => m.from === action.from && m.to === action.to && (m.promo || null) === (m.promo ? promo || 'q' : null));
      if (!mv) return null;
      const text = notation(s, mv);
      const moved = s.board[mv.from];
      const victimAt = mv.ep ? mv.to + (s.turn === 'w' ? -8 : 8) : mv.to;
      const victim = mv.capture ? typeOf(s.board[victimAt]) : null;
      const next = makeMove(s, mv);
      s.board = next.board;
      s.castling = next.castling;
      s.ep = next.ep;
      s.halfmove = typeOf(moved) === 'p' || mv.capture ? 0 : s.halfmove + 1;
      if (s.turn === 'b') s.fullmove += 1;
      s.turn = other(s.turn);
      s.drawOffer = null;
      s.check = inCheck(s.board, s.turn);
      const replies = legalMoves(s);
      const mate = s.check && !replies.length;
      s.last = { from: mv.from, to: mv.to, capture: !!mv.capture, castle: mv.castle || null, promo: mv.promo || null, seq: ++s.moveSeq, piece: moved, victim, victimAt, san: text + (mate ? '#' : s.check ? '+' : '') };
      log(s, `${player.name}: ${s.last.san}`);
      const k = key(s);
      s.seen[k] = (s.seen[k] || 0) + 1;
      if (!replies.length) {
        if (s.check) { log(s, 'Xeque-mate!'); finish(s, me, 'xeque-mate'); }
        else { log(s, 'Afogamento.'); finish(s, null, 'afogamento'); }
      } else if (s.halfmove >= 100) {
        finish(s, null, 'regra dos 50 lances');
      } else if (s.seen[k] >= 3) {
        finish(s, null, 'repetição tripla');
      } else if (insufficient(s.board)) {
        finish(s, null, 'material insuficiente');
      }
      return s;
    }
    default:
      return null;
  }
}

function finish(s, winner, reason) {
  s.phase = 'over';
  s.winner = winner;
  s.endReason = reason;
  s.drawOffer = null;
  log(s, winner != null ? `${s.players[winner].name} venceu (${reason})!` : `Empate (${reason}).`);
}

/** Material capturado de cada lado (para o painel). */
export function captured(state, side) {
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const now = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const p of state.board) if (p && sideOf(p) === side && typeOf(p) !== 'k') now[typeOf(p)] += 1;
  return Object.fromEntries(Object.keys(start).map((t) => [t, Math.max(0, start[t] - now[t])]));
}
