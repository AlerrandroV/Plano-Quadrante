// ROBÔ DE XADREZ
//
// Busca minimax com poda alfa-beta (negamax), igual ao robô de damas.
// O nível é, principalmente, quantos meios-lances ele enxerga:
//
//   Fácil   -> 1 meio-lance + capturas imediatas, com bastante "ruído" e
//              lances ao acaso de vez em quando (deixa peças penduradas).
//   Médio   -> 3 meios-lances, pouco ruído.
//   Difícil -> aprofundamento iterativo até 6 meios-lances com limite de
//              tempo, sem ruído.
//
// No fim da busca, continua só com as capturas (busca "quieta"), para não
// avaliar uma posição no meio de uma troca.
import * as X from '../games/xadrez/rules.js';

export const LEVELS = {
  facil: { depth: 1, noise: 160, blunder: 0.15, qdepth: 2 },
  medio: { depth: 3, noise: 25, blunder: 0.02, qdepth: 4 },
  dificil: { depth: 6, noise: 0, blunder: 0, qdepth: 6, timeMs: 1500 },
};

const WIN = 100000;
const VALUE = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };

/** Decide o que o robô `botId` faz agora (ou null se não é com ele). */
export function decide(state, botId, level = 'medio', opts = {}) {
  if (state.phase !== 'play') return null;
  const me = state.players.findIndex((p) => p.id === botId);
  if (me < 0) return null;
  const side = state.players[me].side;
  const cfg = { ...LEVELS[level] || LEVELS.medio, ...opts };

  // Proposta de empate: aceita se estiver perdendo (ou a partida travou).
  if (state.drawOffer != null && state.drawOffer !== me) {
    return { type: 'answer-draw', accept: evaluate(state.board, side) < -250 || state.halfmove >= 60 };
  }
  if (state.turn !== side) return null;

  const pos = { board: state.board, castling: state.castling, ep: state.ep, turn: side };
  const moves = X.legalMoves(pos);
  if (!moves.length) return null;
  if (moves.length > 1 && Math.random() < cfg.blunder) return toAction(moves[Math.floor(Math.random() * moves.length)]);
  return toAction(moves.length === 1 ? moves[0] : search(pos, moves, cfg, state.seen || {}));
}

function toAction(m) {
  return { type: 'move', from: m.from, to: m.to, ...(m.promo ? { promo: m.promo } : {}) };
}

const other = (s) => (s === 'w' ? 'b' : 'w');
function next(pos, m) {
  const n = X.makeMove(pos, m);
  n.turn = other(pos.turn);
  return n;
}

// ------------------------------------------------------------- busca
function search(pos, rootMoves, cfg, seen) {
  const deadline = cfg.timeMs ? Date.now() + cfg.timeMs : Infinity;
  const ctx = { deadline, nodes: 0, aborted: false, qdepth: cfg.qdepth };
  order(rootMoves, pos.board);
  let scored = rootMoves.map((m) => ({ m, score: 0 }));
  const startDepth = cfg.timeMs ? 1 : cfg.depth;
  for (let depth = startDepth; depth <= cfg.depth; depth++) {
    const round = [];
    let alpha = -Infinity;
    for (const { m } of scored) {
      const child = next(pos, m);
      // Evita repetir posição quando está ganhando (e busca quando perde).
      let score = -negamax(child, depth - 1, -Infinity, -alpha, ctx, 1);
      if (ctx.aborted) break;
      if (seen[keyOf(child)]) score = score > 0 ? score - 60 : score + 20;
      round.push({ m, score });
      if (score > alpha) alpha = score;
    }
    if (ctx.aborted && round.length < scored.length) {
      // Rodada incompleta: usa o que já foi visto se achou algo melhor.
      if (round.length && round[0].score >= scored[0].score) scored = [...round.sort((a, b) => b.score - a.score)];
      break;
    }
    scored = round.sort((a, b) => b.score - a.score);
    if (Math.abs(scored[0].score) >= WIN - 100) break;
    if (Date.now() > deadline) break;
  }
  // Ruído só nas posições comuns: mate encontrado é sempre jogado (o mais curto).
  const noisy = scored.map(({ m, score }) => ({ m, score: Math.abs(score) >= WIN - 100 ? score * 10 : score + (Math.random() - 0.5) * 2 * cfg.noise }));
  noisy.sort((a, b) => b.score - a.score);
  return noisy[0].m;
}

function keyOf(p) {
  const c = p.castling;
  return `${p.board.map((x) => x || '.').join('')}${p.turn}${c.K ? 'K' : ''}${c.Q ? 'Q' : ''}${c.k ? 'k' : ''}${c.q ? 'q' : ''}${p.ep}`;
}

function negamax(pos, depth, alpha, beta, ctx, ply) {
  if ((++ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) ctx.aborted = true;
  if (ctx.aborted) return 0;
  const moves = X.legalMoves(pos);
  if (!moves.length) return X.inCheck(pos.board, pos.turn) ? -(WIN - ply) : 0;
  if (depth <= 0) return quiesce(pos, alpha, beta, ctx, 0, moves);
  order(moves, pos.board);
  let best = -Infinity;
  for (const m of moves) {
    const score = -negamax(next(pos, m), depth - 1, -beta, -alpha, ctx, ply + 1);
    if (ctx.aborted) return 0;
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

/** Busca só com capturas (e promoções) até a posição ficar calma. */
function quiesce(pos, alpha, beta, ctx, q, moves = null) {
  if ((++ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) ctx.aborted = true;
  if (ctx.aborted) return 0;
  const stand = evaluate(pos.board, pos.turn);
  if (stand >= beta) return stand;
  if (stand > alpha) alpha = stand;
  if (q >= ctx.qdepth) return stand;
  const all = moves || X.legalMoves(pos);
  if (!all.length) return X.inCheck(pos.board, pos.turn) ? -(WIN - 50) : 0;
  const noisy = all.filter((m) => m.capture || m.promo === 'q');
  order(noisy, pos.board);
  for (const m of noisy) {
    const score = -quiesce(next(pos, m), -beta, -alpha, ctx, q + 1);
    if (ctx.aborted) return 0;
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

// Capturas de peça valiosa com peça barata primeiro (MVV-LVA), promoções.
function order(moves, board) {
  const key = (m) => {
    let k = 0;
    if (m.capture) k += 10 * (VALUE[X.typeOf(board[m.to])] || 100) - VALUE[X.typeOf(board[m.from])] / 10 + 1000;
    if (m.promo) k += VALUE[m.promo];
    if (m.castle) k += 50;
    return k;
  };
  moves.sort((a, b) => key(b) - key(a));
}

// ---------------------------------------------------------- avaliação
// Material + tabelas de posição simples (centro para cavalos e peões,
// diagonais longas para bispos, rei protegido no meio-jogo e ativo no
// final). Positivo = bom para `side`.
const CENTER = [0, 1, 2, 3, 3, 2, 1, 0];
export function evaluate(board, side) {
  let score = 0;
  let material = 0;
  for (const p of board) if (p && X.typeOf(p) !== 'k' && X.typeOf(p) !== 'p') material += VALUE[X.typeOf(p)];
  const endgame = material <= 2600;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const t = X.typeOf(p);
    const s = X.sideOf(p);
    const r = X.rowOf(i);
    const c = X.colOf(i);
    const rank = s === 'w' ? r : 7 - r; // 0 = fileira de origem
    const center = CENTER[r] + CENTER[c];
    let v = VALUE[t];
    if (t === 'p') {
      v += rank * rank * (endgame ? 4 : 1.5);
      if (c >= 3 && c <= 4) v += rank >= 2 && rank <= 4 ? 12 : 0;
    } else if (t === 'n') v += center * 6 - (rank === 0 ? 10 : 0);
    else if (t === 'b') v += center * 3 - (rank === 0 ? 10 : 0);
    else if (t === 'r') v += rank === 6 ? 20 : 0;
    else if (t === 'q') v += center * 2;
    else if (t === 'k') {
      if (endgame) v += center * 8;
      else v += (rank === 0 ? 15 : -20 * rank) + (c === 2 || c === 6 || c === 1 ? 20 : 0);
    }
    score += s === side ? v : -v;
  }
  return score;
}
