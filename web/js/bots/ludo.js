// Robô do Ludo.
//   Fácil: joga o dado e move um peão qualquer.
//   Médio: captura se puder, depois leva ao centro, tira do canto, avança o mais adiantado.
//   Difícil: pesa captura, perigo (peões rivais até 6 casas atrás), casas seguras e avanço.
import { legalMoves, capturesAt, globalOf, SAFE, LAST_MAIN, FINISH } from '../games/ludo/rules.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Quantos peões rivais poderiam cair na casa global g na próxima jogada. */
function threats(s, pi, g) {
  if (g == null || SAFE.includes(g)) return 0;
  let n = 0;
  s.players.forEach((q, qi) => {
    if (qi === pi) return;
    q.tokens.forEach((rel) => {
      const h = globalOf(q.corner, rel);
      if (h == null) return;
      const d = (g - h + 52) % 52;
      if (d >= 1 && d <= 6 && rel + d <= LAST_MAIN) n++;
    });
  });
  return n;
}

function score(s, pi, m) {
  const p = s.players[pi];
  let v = 0;
  const caps = capturesAt(s, pi, m.to);
  for (const c of caps) v += 40 + s.players[c.player].tokens[c.token];
  if (m.to === FINISH) v += 45;
  else if (m.to > LAST_MAIN) v += 25; // reta final: ninguém alcança
  if (m.from < 0) v += 30;
  const gTo = globalOf(p.corner, m.to);
  const gFrom = globalOf(p.corner, m.from);
  if (gTo != null && SAFE.includes(gTo)) v += 12;
  v -= threats(s, pi, gTo) * (14 + m.to * 0.4);
  v += threats(s, pi, gFrom) * (12 + Math.max(0, m.from) * 0.4);
  v += m.to * 0.15;
  return v;
}

export function decide(s, id, level = 'medio') {
  if (s.phase === 'over') return null;
  const pi = s.players.findIndex((p) => p.id === id);
  if (pi < 0 || s.turn !== pi) return null;
  if (s.phase === 'roll') return { type: 'roll' };
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (level === 'facil' || (level === 'medio' && Math.random() < 0.15)) return { type: 'move', token: pick(moves).token };
  if (level === 'medio') {
    const cap = moves.find((m) => capturesAt(s, pi, m.to).length);
    const home = moves.find((m) => m.to === FINISH);
    const out = moves.find((m) => m.from < 0);
    const far = moves.filter((m) => m.from >= 0).sort((a, b) => b.from - a.from)[0];
    return { type: 'move', token: (cap || home || out || far || moves[0]).token };
  }
  let best = null;
  for (const m of moves) {
    const v = score(s, pi, m) + Math.random() * 0.5;
    if (!best || v > best.v) best = { v, m };
  }
  return { type: 'move', token: best.m.token };
}
