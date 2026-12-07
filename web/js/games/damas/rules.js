// ===================================================================
//  DAMAS — regras de vários países (opção "regras")
//
//  Brasileira (padrão; damas olímpicas, 8x8):
//  - 12 pedras para cada lado, nas casas escuras; a casa a1 é escura.
//  - As BRANCAS começam.
//  - Pedra anda 1 casa na diagonal para frente; captura para frente e
//    para trás.
//  - Dama anda e captura em qualquer distância na diagonal ("voadora"),
//    podendo parar em qualquer casa livre depois da peça capturada.
//  - Captura é obrigatória e vale a LEI DA MAIORIA: é obrigatório o lance
//    que captura mais peças (pedra e dama valem o mesmo).
//  - Num lance com várias capturas, as peças só saem do tabuleiro no fim,
//    e nenhuma peça pode ser saltada duas vezes.
//  - A pedra só vira dama se TERMINAR o lance na última fileira.
//  - Perde quem fica sem peças ou sem lances. Empate: 20 lances seguidos
//    de cada lado só com damas, sem captura, ou acordo.
//
//  Outras regras (mudam só o que está indicado):
//  - Internacional (FMJD): tabuleiro 10x10, 20 pedras para cada lado.
//  - Americana / inglesa (checkers): pedra só captura para frente; dama
//    anda e captura só uma casa (não é voadora); captura obrigatória mas
//    de livre escolha (sem lei da maioria). (Lá, as peças escuras começam;
//    aqui cada um escolhe a cor, então quem começa é o primeiro jogador.)
//  - Russa: captura de livre escolha; a pedra que chega à última fileira
//    no meio de uma captura vira dama na hora e continua capturando como dama.
//  - Espanhola / portuguesa: pedra só captura para frente; lei da maioria.
//
//  Casas: índice r*n + c, com r = 0 a fileira das brancas e c = 0 a coluna "a".
// ===================================================================
import { assignColors } from '../../ui/colors.js';

export const meta = { id: 'damas', name: 'Damas', minPlayers: 2, maxPlayers: 2 };

export const VARIANTS = {
  brasileira: { label: 'Brasileira', n: 8, rows: 3, back: true, flying: true, majority: true, first: 'w', midPromo: false },
  internacional: { label: 'Internacional', n: 10, rows: 4, back: true, flying: true, majority: true, first: 'w', midPromo: false },
  americana: { label: 'Americana', n: 8, rows: 3, back: false, flying: false, majority: false, first: 'w', midPromo: false },
  russa: { label: 'Russa', n: 8, rows: 3, back: true, flying: true, majority: false, first: 'w', midPromo: true },
  espanhola: { label: 'Espanhola', n: 8, rows: 3, back: false, flying: true, majority: true, first: 'w', midPromo: false },
};

export const OPTIONS = [
  {
    id: 'regras', label: 'Regras',
    choices: [
      { id: 'brasileira', label: 'Brasil', hint: '8x8; pedra captura para trás; dama voadora; lei da maioria.' },
      { id: 'internacional', label: 'Internac.', hint: '10x10, 20 pedras; dama voadora; lei da maioria.' },
      { id: 'americana', label: 'EUA', hint: 'Pedra só captura para frente; dama anda 1 casa; captura livre.' },
      { id: 'russa', label: 'Rússia', hint: 'Dama voadora; captura livre; vira dama no meio da captura.' },
      { id: 'espanhola', label: 'Espanha', hint: 'Pedra só captura para frente; dama voadora; lei da maioria.' },
    ],
    default: 'brasileira',
  },
];

export const N = 8; // tamanho padrão (brasileira)
const DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const DRAW_PLIES = 40; // 20 lances de cada lado

/** Tamanho do tabuleiro da partida. */
export const size = (state) => state?.n || N;
export const rulesOf = (state) => VARIANTS[state?.variant] || VARIANTS.brasileira;
// Só 8 ou 10 valem como tamanho (assim, usar estas funções em .map() não
// confunde o índice do array com o tamanho do tabuleiro).
const nn = (n) => (n === 10 ? 10 : N);
export const sq = (r, c, n = N) => r * nn(n) + c;
export const rowOf = (i, n = N) => Math.floor(i / nn(n));
export const colOf = (i, n = N) => i % nn(n);
export const isDark = (i, n = N) => (rowOf(i, n) + colOf(i, n)) % 2 === 0;
const inside = (r, c, n) => r >= 0 && r < n && c >= 0 && c < n;
export const name = (i, n = N) => 'abcdefghij'[colOf(i, n)] + (rowOf(i, n) + 1);

const clone = (s) => JSON.parse(JSON.stringify(s));
function log(s, text) { s.log = [...s.log.slice(-5), text]; }

// --------------------------------------------------------------- setup

export function defaultColors() {
  return ['branco', 'preto'];
}

/**
 * players[0] começa: com as brancas (ou com as pretas, nas regras
 * americanas, em que as pretas começam); players[1] fica com o outro lado.
 */
export function setup(list, opts = {}) {
  const variant = VARIANTS[opts.regras] ? opts.regras : 'brasileira';
  const R = VARIANTS[variant];
  const n = R.n;
  const firstSide = R.first;
  const players = assignColors(list.slice(0, 2), firstSide === 'w' ? ['branco', 'preto'] : ['preto', 'branco'])
    .map((p, i) => ({ id: p.id, name: p.name, color: p.color, side: (i === 0) === (firstSide === 'w') ? 'w' : 'b' }));
  const board = Array(n * n).fill(null);
  for (let i = 0; i < n * n; i++) {
    if (!isDark(i, n)) continue;
    if (rowOf(i, n) < R.rows) board[i] = { s: 'w', k: false };
    else if (rowOf(i, n) >= n - R.rows) board[i] = { s: 'b', k: false };
  }
  const s = {
    variant, n, opts: { regras: variant },
    players,
    board,
    turn: firstSide,
    phase: 'play',     // play | over
    winner: null,      // índice em players, ou null (empate)
    endReason: '',
    quiet: 0,          // meios-lances seguidos só de damas, sem captura
    drawOffer: null,   // índice de quem propôs empate
    last: null,        // { from, path, captures } (para destacar e animar)
    moveSeq: 0,
    log: [],
  };
  log(s, `Regras: ${R.label}. ${players[0].name} começa com as ${firstSide === 'w' ? 'brancas' : 'pretas'}.`);
  return s;
}

export function sideIndex(state, side) {
  return state.players.findIndex((p) => p.side === side);
}

export function activePlayers(state) {
  return state.phase === 'over' ? [] : [state.players[sideIndex(state, state.turn)].id];
}

/** Quem precisa agir agora (inclui quem deve responder a uma proposta de empate). */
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

// --------------------------------------------------- lances possíveis

/**
 * Todos os lances legais do lado da vez:
 *   { from, path: [casas onde a peça para], captures: [casas capturadas] }
 * Se houver captura, só valem os lances com o MAIOR número de capturas.
 */
export function legalMoves(state, side = state.turn) {
  const { board } = state;
  const n = size(state);
  const R = rulesOf(state);
  let captures = [];
  for (let i = 0; i < n * n; i++) {
    const p = board[i];
    if (p && p.s === side) captures.push(...captureSequences(board, i, p, n, R));
  }
  if (captures.length) {
    if (!R.majority) return captures; // captura obrigatória, mas de livre escolha
    const max = Math.max(...captures.map((m) => m.captures.length));
    return captures.filter((m) => m.captures.length === max);
  }
  const moves = [];
  for (let i = 0; i < n * n; i++) {
    const p = board[i];
    if (!p || p.s !== side) continue;
    const r = rowOf(i, n);
    const c = colOf(i, n);
    for (const [dr, dc] of DIRS) {
      if (!p.k) {
        const fwd = p.s === 'w' ? 1 : -1;
        if (dr !== fwd) continue;
        if (inside(r + dr, c + dc, n) && !board[sq(r + dr, c + dc, n)]) moves.push({ from: i, path: [sq(r + dr, c + dc, n)], captures: [] });
      } else {
        let rr = r + dr;
        let cc = c + dc;
        while (inside(rr, cc, n) && !board[sq(rr, cc, n)]) {
          moves.push({ from: i, path: [sq(rr, cc, n)], captures: [] });
          if (!R.flying) break; // dama curta: uma casa só
          rr += dr; cc += dc;
        }
      }
    }
  }
  return moves;
}

function captureSequences(board, from, piece, n, R) {
  const out = [];
  const lastRow = piece.s === 'w' ? n - 1 : 0;
  // `taken`: peças já capturadas neste lance (continuam no tabuleiro até o fim,
  // bloqueiam a passagem e não podem ser saltadas de novo). `king`: a peça já
  // é dama (ou virou dama no meio da captura, na regra russa).
  const walk = (pos, path, taken, king, promo) => {
    let extended = false;
    const r = rowOf(pos, n);
    const c = colOf(pos, n);
    const free = (i) => !board[i] || i === from;
    for (const [dr, dc] of DIRS) {
      if (!king) {
        const fwd = piece.s === 'w' ? 1 : -1;
        if (!R.back && dr !== fwd) continue; // pedra só captura para frente
        const mr = r + dr; const mc = c + dc;
        const lr = r + 2 * dr; const lc = c + 2 * dc;
        if (!inside(lr, lc, n)) continue;
        const mid = sq(mr, mc, n); const land = sq(lr, lc, n);
        const mp = board[mid];
        if (!mp || mp.s === piece.s || taken.includes(mid)) continue;
        if (!free(land)) continue;
        extended = true;
        const becomes = R.midPromo && rowOf(land, n) === lastRow;
        walk(land, [...path, land], [...taken, mid], becomes, promo || becomes);
      } else if (!R.flying) {
        // Dama curta: salta só a peça vizinha.
        const mr = r + dr; const mc = c + dc;
        const lr = r + 2 * dr; const lc = c + 2 * dc;
        if (!inside(lr, lc, n)) continue;
        const mid = sq(mr, mc, n); const land = sq(lr, lc, n);
        const mp = board[mid];
        if (!mp || mp.s === piece.s || taken.includes(mid) || !free(land)) continue;
        extended = true;
        walk(land, [...path, land], [...taken, mid], true, promo);
      } else {
        let rr = r + dr; let cc = c + dc;
        while (inside(rr, cc, n) && free(sq(rr, cc, n))) { rr += dr; cc += dc; }
        if (!inside(rr, cc, n)) continue;
        const mid = sq(rr, cc, n);
        const mp = board[mid];
        if (mp.s === piece.s || taken.includes(mid)) continue;
        rr += dr; cc += dc;
        while (inside(rr, cc, n) && free(sq(rr, cc, n))) {
          const land = sq(rr, cc, n);
          extended = true;
          walk(land, [...path, land], [...taken, mid], true, promo);
          rr += dr; cc += dc;
        }
      }
    }
    if (!extended && taken.length) out.push(promo ? { from, path, captures: taken, promoted: true } : { from, path, captures: taken });
  };
  walk(from, [], [], piece.k, false);
  return out;
}

const sameMove = (a, b) => a.from === b.from && a.path.length === b.path.length && a.path.every((x, i) => x === b.path[i]);

// ---------------------------------------------------------------- act

export function act(prev, playerId, action) {
  if (!action || typeof action !== 'object') return null;
  const me = prev.players.findIndex((p) => p.id === playerId);
  if (me < 0) return null;

  if (action.type === 'restart') {
    if (prev.phase !== 'over') return null;
    // Nova partida trocando os lados: quem jogou de pretas agora começa.
    return setup([prev.players[1], prev.players[0]], prev.opts);
  }
  if (prev.phase === 'over') return null;
  const s = clone(prev);
  const player = s.players[me];
  const other = 1 - me;

  switch (action.type) {
    case 'resign':
      log(s, `${player.name} desistiu.`);
      finish(s, other, 'desistência');
      return s;

    case 'offer-draw':
      if (s.drawOffer != null) return null;
      s.drawOffer = me;
      log(s, `${player.name} propôs empate.`);
      return s;

    case 'answer-draw':
      if (s.drawOffer == null || s.drawOffer === me) return null;
      if (action.accept) {
        log(s, 'Empate combinado.');
        finish(s, null, 'acordo');
      } else {
        log(s, `${player.name} recusou o empate.`);
        s.drawOffer = null;
      }
      return s;

    case 'move': {
      if (player.side !== s.turn) return null;
      const mv = legalMoves(s).find((m) => sameMove(m, { from: action.from, path: action.path || [] }));
      if (!mv) return null;
      const piece = s.board[mv.from];
      const wasKing = piece.k;
      s.board[mv.from] = null;
      for (const cap of mv.captures) s.board[cap] = null;
      const to = mv.path[mv.path.length - 1];
      const n = size(s);
      const lastRow = piece.s === 'w' ? n - 1 : 0;
      const promoted = !piece.k && (rowOf(to, n) === lastRow || !!mv.promoted);
      s.board[to] = { s: piece.s, k: piece.k || promoted };
      s.last = { from: mv.from, path: mv.path, captures: mv.captures, side: piece.s, king: wasKing, seq: ++s.moveSeq };
      s.drawOffer = null;
      s.quiet = wasKing && !mv.captures.length ? s.quiet + 1 : 0;
      const sep = mv.captures.length ? 'x' : '-';
      log(s, `${player.name}: ${[mv.from, ...mv.path].map((i) => name(i, n)).join(sep)}`
        + (mv.captures.length ? ` (capturou ${mv.captures.length})` : '') + (promoted ? ' e virou dama!' : ''));
      s.turn = s.turn === 'w' ? 'b' : 'w';

      const hasPieces = s.board.some((p) => p && p.s === s.turn);
      if (!hasPieces || !legalMoves(s).length) {
        finish(s, me, hasPieces ? 'sem lances' : 'sem peças');
      } else if (s.quiet >= DRAW_PLIES) {
        log(s, '20 lances só com damas, sem captura.');
        finish(s, null, 'regra dos 20 lances');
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
  log(s, winner != null ? `${s.players[winner].name} venceu!` : 'Empate!');
}

export function count(state, side) {
  let men = 0; let kings = 0;
  for (const p of state.board) if (p && p.s === side) { if (p.k) kings++; else men++; }
  return { men, kings, total: men + kings };
}
