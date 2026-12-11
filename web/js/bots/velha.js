// Robô do Jogo da velha.
//   Fácil: ganha se puder; às vezes bloqueia; o resto ao acaso.
//   Médio: ganha, bloqueia, prefere o centro e os cantos; erra de vez em quando.
//   Difícil: minimax completo (nunca perde).
import { winLine } from '../games/velha/rules.js';

const free = (b) => b.map((c, i) => (c == null ? i : -1)).filter((i) => i >= 0);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function finishing(b, who) {
  return free(b).find((i) => { const t = b.slice(); t[i] = who; return winLine(t); });
}

function minimax(b, me, turn, depth) {
  const line = winLine(b);
  if (line) return b[line[0]] === me ? 10 - depth : depth - 10;
  const open = free(b);
  if (!open.length) return 0;
  let best = turn === me ? -Infinity : Infinity;
  for (const i of open) {
    b[i] = turn;
    const v = minimax(b, me, 1 - turn, depth + 1);
    b[i] = null;
    best = turn === me ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}

export function bestMoves(b, me) {
  let best = -Infinity;
  let moves = [];
  for (const i of free(b)) {
    const t = b.slice();
    t[i] = me;
    const v = minimax(t, me, 1 - me, 1);
    if (v > best) { best = v; moves = [i]; } else if (v === best) moves.push(i);
  }
  return moves;
}

export function decide(state, botId, level = 'medio') {
  if (state.phase !== 'play') return null;
  const me = state.players.findIndex((p) => p.id === botId);
  if (me !== state.turn) return null;
  const b = state.board;
  const open = free(b);
  const win = finishing(b, me);
  const block = finishing(b, 1 - me);
  let cell;
  if (level === 'dificil') cell = pick(bestMoves(b, me));
  else if (level === 'medio') {
    if (win != null) cell = win;
    else if (block != null && Math.random() < 0.9) cell = block;
    else if (Math.random() < 0.25) cell = pick(open);
    else cell = b[4] == null ? 4 : pick(open.filter((i) => [0, 2, 6, 8].includes(i)).concat(open).slice(0, 4));
  } else {
    if (win != null && Math.random() < 0.8) cell = win;
    else if (block != null && Math.random() < 0.4) cell = block;
    else cell = pick(open);
  }
  return { type: 'play', cell };
}
