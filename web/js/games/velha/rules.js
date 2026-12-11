// ===================================================================
//  JOGO DA VELHA — 2 jogadores, tabuleiro 3x3.
//  X sempre começa; a cada partida nova, quem começa troca.
//  Três iguais em linha, coluna ou diagonal vencem; tabuleiro cheio = velha.
// ===================================================================
import { assignColors } from '../../ui/colors.js';
import { clone, addLog, stamp } from '../state.js';

export const meta = { id: 'velha', name: 'Jogo da velha', minPlayers: 2, maxPlayers: 2 };
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const MARK = ['X', 'O'];

export function defaultColors() { return ['azul', 'vermelho']; }

export function setup(list, opts = {}, starter = 0) {
  const players = assignColors(list.slice(0, 2), defaultColors()).map(({ id, name, color }) => ({ id, name, color }));
  const s = {
    players, board: Array(9).fill(null), turn: starter, starter,
    phase: 'play', winner: null, line: null, round: 1, seq: 0, last: null, log: [],
  };
  addLog(s, `${players[starter].name} começa (${MARK[starter]}).`);
  return s;
}

/** Linha vencedora no tabuleiro, ou null. */
export function winLine(board) {
  for (const l of LINES) {
    const [a, b, c] = l;
    if (board[a] != null && board[a] === board[b] && board[a] === board[c]) return l;
  }
  return null;
}

export function activePlayers(s) { return s.phase === 'play' ? [s.players[s.turn].id] : []; }
export function view(s) { return s; }
export function outcome(s) {
  if (s.phase !== 'over') return null;
  return { winners: s.winner != null ? [s.players[s.winner].id] : [] };
}

export function act(prev, playerId, a) {
  const idx = prev.players.findIndex((p) => p.id === playerId);
  if (idx < 0 || !a) return null;
  if (a.type === 'restart') {
    if (prev.phase !== 'over') return null;
    const s = setup(prev.players, {}, 1 - prev.starter);
    s.round = prev.round + 1;
    return s;
  }
  if (a.type !== 'play' || prev.phase !== 'play' || prev.turn !== idx) return null;
  const cell = a.cell;
  if (!Number.isInteger(cell) || cell < 0 || cell > 8 || prev.board[cell] != null) return null;
  const s = clone(prev);
  s.board[cell] = idx;
  stamp(s, { kind: 'play', cell, by: idx });
  const line = winLine(s.board);
  if (line) {
    s.phase = 'over'; s.winner = idx; s.line = line;
    stamp(s, { kind: 'win', cell, by: idx });
    addLog(s, `${s.players[idx].name} fez três em linha e venceu!`);
  } else if (s.board.every((c) => c != null)) {
    s.phase = 'over';
    stamp(s, { kind: 'draw', cell, by: idx });
    addLog(s, 'Deu velha: empate.');
  } else {
    s.turn = 1 - idx;
  }
  return s;
}
