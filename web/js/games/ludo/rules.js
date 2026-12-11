// ===================================================================
//  LUDO — 2 a 4 jogadores, um dado.
//
//  Posição de cada peão (relativa à saída do dono):
//    -1       no canto (base)
//    0..50    na trilha comum (52 casas; 0 = casa de saída)
//    51..55   na reta final, só dele
//    56       chegou ao centro
//  - Sai do canto com 6 (ou com 1 ou 6, se escolhido).
//  - Tirar 6, capturar ou chegar ao centro: joga de novo. Três 6 seguidos:
//    passa a vez.
//  - Cair numa casa com peão adversário (fora das casas seguras) manda
//    esse peão de volta ao canto. Casas seguras: as 4 saídas e as 4 estrelas.
//  - Para chegar ao centro, o número tem que ser exato.
//  - Vence quem levar todos os peões ao centro primeiro.
// ===================================================================
import { assignColors } from '../../ui/colors.js';
import { clone, addLog, stamp } from '../state.js';

export const meta = { id: 'ludo', name: 'Ludo', minPlayers: 2, maxPlayers: 4 };
export const TRACK = 52;
export const LAST_MAIN = 50;
export const FINISH = 56;
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47]; // casas da trilha (globais)

export const OPTIONS = [
  {
    id: 'saida', label: 'Sair do canto',
    choices: [
      { id: '6', label: 'Com 6', hint: 'Só o 6 tira um peão do canto.' },
      { id: '16', label: 'Com 1 ou 6', hint: 'O 1 também tira peão do canto (partida mais rápida).' },
    ],
    default: '6',
  },
  {
    id: 'pecas', label: 'Peões',
    choices: [
      { id: '4', label: '4 peões', hint: 'Partida completa.' },
      { id: '2', label: '2 peões', hint: 'Partida rápida.' },
    ],
    default: '4',
  },
];

export function defaultColors() { return ['azul', 'vermelho', 'verde', 'laranja']; }

/** Cantos do tabuleiro (0 = alto-esquerda, 1 = alto-direita, 2 = baixo-direita, 3 = baixo-esquerda) na ordem da vez. */
export function cornersFor(n) {
  return n === 2 ? [3, 1] : [3, 0, 1, 2].slice(0, n);
}

/** Casa global da trilha para a posição `rel` de quem está no canto `corner` (ou null fora da trilha). */
export function globalOf(corner, rel) {
  if (rel < 0 || rel > LAST_MAIN) return null;
  return (corner * 13 + rel) % TRACK;
}

export function setup(list, opts = {}) {
  const o = { saida: '6', pecas: '4', ...opts };
  const n = Math.min(4, Math.max(2, list.length));
  const corners = cornersFor(n);
  const players = assignColors(list.slice(0, n), defaultColors()).map(({ id, name, color }, i) => ({
    id, name, color, corner: corners[i], tokens: Array(Number(o.pecas) === 2 ? 2 : 4).fill(-1),
  }));
  const s = {
    players, opts: o, turn: 0, phase: 'roll', die: null, sixes: 0,
    winner: null, seq: 0, last: null, log: [],
  };
  addLog(s, `${players[0].name} começa. Tire ${o.saida === '16' ? '1 ou 6' : '6'} para sair do canto.`);
  return s;
}

const canLeave = (s, die) => die === 6 || (s.opts.saida === '16' && die === 1);

/** Peões que podem andar com o dado atual: [{ token, from, to }]. */
export function legalMoves(s) {
  if (s.phase !== 'move' || s.die == null) return [];
  const p = s.players[s.turn];
  const out = [];
  p.tokens.forEach((rel, k) => {
    if (rel === FINISH) return;
    if (rel < 0) { if (canLeave(s, s.die)) out.push({ token: k, from: -1, to: 0 }); return; }
    const to = rel + s.die;
    if (to <= FINISH) out.push({ token: k, from: rel, to });
  });
  // Dois peões no mesmo lugar com o mesmo destino: basta um.
  const seen = new Set();
  return out.filter((m) => { const key = `${m.from}>${m.to}`; if (seen.has(key)) return false; seen.add(key); return true; });
}

/** Peões adversários que seriam capturados ao chegar em `to`. */
export function capturesAt(s, pi, to) {
  const g = globalOf(s.players[pi].corner, to);
  if (g == null || SAFE.includes(g)) return [];
  const hits = [];
  s.players.forEach((q, qi) => {
    if (qi === pi) return;
    q.tokens.forEach((rel, k) => { if (globalOf(q.corner, rel) === g) hits.push({ player: qi, token: k }); });
  });
  return hits;
}

export function activePlayers(s) { return s.phase === 'over' ? [] : [s.players[s.turn].id]; }
export function view(s) { return s; }
export function outcome(s) {
  if (s.phase !== 'over') return null;
  return { winners: s.winner != null ? [s.players[s.winner].id] : [] };
}

function nextTurn(s) {
  s.turn = (s.turn + 1) % s.players.length;
  s.phase = 'roll';
  s.die = null;
  s.sixes = 0;
}

export function act(prev, playerId, a) {
  const idx = prev.players.findIndex((p) => p.id === playerId);
  if (idx < 0 || !a) return null;
  if (a.type === 'restart') {
    if (prev.phase !== 'over') return null;
    return setup(prev.players.map(({ id, name, color }) => ({ id, name, color })), prev.opts);
  }
  if (prev.turn !== idx) return null;
  const s = clone(prev);
  const p = s.players[idx];

  if (a.type === 'roll') {
    if (s.phase !== 'roll') return null;
    const die = Number.isInteger(a.die) && a.testing ? a.die : 1 + Math.floor(Math.random() * 6);
    s.die = die;
    s.sixes = die === 6 ? s.sixes + 1 : 0;
    stamp(s, { kind: 'roll', by: idx, die });
    if (s.sixes === 3) {
      addLog(s, `${p.name} tirou três 6 seguidos e passa a vez.`);
      stamp(s, { kind: 'pass', by: idx, die, reason: 'tres6' });
      nextTurn(s);
      return s;
    }
    s.phase = 'move';
    if (!legalMoves(s).length) {
      if (die === 6) {
        addLog(s, `${p.name} tirou 6, mas não tem peão para mover. Joga de novo.`);
        s.phase = 'roll';
        s.die = null;
      } else {
        addLog(s, `${p.name} tirou ${die} e não pode mover.`);
        stamp(s, { kind: 'pass', by: idx, die });
        nextTurn(s);
      }
    }
    return s;
  }

  if (a.type === 'move') {
    if (s.phase !== 'move') return null;
    const m = legalMoves(s).find((x) => x.token === a.token)
      || legalMoves(s).find((x) => x.from === p.tokens[a.token]);
    if (!m) return null;
    const token = p.tokens[a.token] === m.from ? a.token : m.token;
    const caps = capturesAt(s, idx, m.to);
    p.tokens[token] = m.to;
    for (const c of caps) s.players[c.player].tokens[c.token] = -1;
    const home = m.to === FINISH;
    stamp(s, { kind: caps.length ? 'capture' : home ? 'home' : 'move', by: idx, token, from: m.from, to: m.to, die: s.die, caps });
    if (caps.length) addLog(s, `${p.name} capturou ${[...new Set(caps.map((c) => s.players[c.player].name))].join(' e ')}!`);
    else if (home) addLog(s, `${p.name} levou um peão ao centro.`);
    else if (m.from < 0) addLog(s, `${p.name} tirou um peão do canto.`);
    if (p.tokens.every((r) => r === FINISH)) {
      s.phase = 'over';
      s.winner = idx;
      s.die = null;
      addLog(s, `${p.name} levou todos os peões ao centro e venceu!`);
      return s;
    }
    if (s.die === 6 || caps.length || home) {
      s.phase = 'roll';
      s.die = null;
      if (caps.length || home) s.sixes = 0;
    } else nextTurn(s);
    return s;
  }
  return null;
}
