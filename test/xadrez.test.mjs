import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as x from '../web/js/games/xadrez/rules.js';

const P = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Beto' }];
const at = (t) => x.sq(Number(t[1]) - 1, 'abcdefgh'.indexOf(t[0]));

/** Estado a partir de uma FEN (só peças, vez, roque e en passant). */
function fen(str) {
  const [rows, turn, cast, ep] = str.split(' ');
  const s = x.setup(P);
  s.board = Array(64).fill(null);
  rows.split('/').forEach((row, k) => {
    let c = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) c += Number(ch);
      else { s.board[x.sq(7 - k, c)] = ch; c++; }
    }
  });
  s.turn = turn;
  s.castling = { K: cast.includes('K'), Q: cast.includes('Q'), k: cast.includes('k'), q: cast.includes('q') };
  s.ep = ep && ep !== '-' ? at(ep) : -1;
  s.seen = {};
  return s;
}
const who = (s) => s.players[x.sideIndex(s, s.turn)].id;
function play(s, ...moves) {
  for (const m of moves) {
    const [a, b, promo] = [m.slice(0, 2), m.slice(2, 4), m[4]];
    const n = x.act(s, who(s), { type: 'move', from: at(a), to: at(b), promo });
    assert.ok(n, `lance ${m} deveria ser legal`);
    s = n;
  }
  return s;
}
function perft(pos, depth) {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of x.legalMoves(pos)) {
    const next = x.makeMove(pos, m);
    next.turn = pos.turn === 'w' ? 'b' : 'w';
    n += depth === 1 ? 1 : perft(next, depth - 1);
  }
  return n;
}

test('posição inicial: 20 lances, brancas começam com o primeiro jogador', () => {
  const s = x.setup(P);
  assert.equal(x.legalMoves(s).length, 20);
  assert.equal(s.turn, 'w');
  assert.equal(s.players[0].side, 'w');
  assert.deepEqual(x.activePlayers(s), ['a']);
});

test('perft: contagem de lances confere com os valores conhecidos', () => {
  assert.equal(perft(x.setup(P), 3), 8902);
  // "Kiwipete": roques, en passant, promoções e cravadas.
  const kiwi = fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -');
  assert.equal(perft(kiwi, 1), 48);
  assert.equal(perft(kiwi, 2), 2039);
  // Posição 3 (en passant que descobre xeque na fileira).
  const p3 = fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -');
  assert.equal(perft(p3, 3), 2812);
});

test('mate do pastor', () => {
  const s = play(x.setup(P), 'e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7');
  assert.equal(s.phase, 'over');
  assert.equal(s.endReason, 'xeque-mate');
  assert.equal(s.winner, 0);
  assert.equal(s.last.san, 'Dxf7#');
  assert.deepEqual(x.outcome(s), { winners: ['a'] });
});

test('lance ilegal (deixa o rei em xeque, peça errada, fora da vez) é recusado', () => {
  const s = x.setup(P);
  assert.equal(x.act(s, 'b', { type: 'move', from: at('e7'), to: at('e5') }), null);
  assert.equal(x.act(s, 'a', { type: 'move', from: at('e2'), to: at('e5') }), null);
  const pin = fen('4k3/4r3/8/8/8/8/4B3/4K3 w - -'); // bispo cravado
  assert.equal(x.act(pin, 'a', { type: 'move', from: at('e2'), to: at('d3') }), null);
});

test('roque: pequeno e grande; proibido em xeque ou passando por casa atacada', () => {
  let s = fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -');
  s = play(s, 'e1g1');
  assert.equal(s.board[at('f1')], 'R');
  assert.equal(s.board[at('g1')], 'K');
  assert.equal(s.last.san, 'O-O');
  s = play(s, 'e8c8');
  assert.equal(s.board[at('d8')], 'r');
  assert.equal(s.board[at('c8')], 'k');
  // Passando por f1 atacada pela torre em f8: só o grande vale.
  const t = fen('5r2/4k3/8/8/8/8/8/R3K2R w KQ -');
  const castles = x.legalMoves(t).filter((m) => m.castle).map((m) => m.castle);
  assert.deepEqual(castles, ['Q']);
  // Em xeque: nenhum roque.
  const c = fen('4r3/3k4/8/8/8/8/8/R3K2R w KQ -');
  assert.equal(x.legalMoves(c).filter((m) => m.castle).length, 0);
  // Depois que a torre mexe, perde o direito daquele lado.
  let r = fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -');
  r = play(r, 'h1h2', 'a8a7', 'h2h1', 'a7a8');
  assert.deepEqual(x.legalMoves(r).filter((m) => m.castle).map((m) => m.castle), ['Q']);
});

test('en passant só no lance seguinte', () => {
  let s = play(x.setup(P), 'e2e4', 'a7a6', 'e4e5', 'd7d5');
  const ep = x.legalMoves(s).find((m) => m.ep);
  assert.ok(ep);
  s = play(s, 'e5d6');
  assert.equal(s.board[at('d5')], null);
  assert.equal(s.last.san, 'exd6');
  let t = play(x.setup(P), 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'h7h6');
  assert.equal(x.legalMoves(t).find((m) => m.ep), undefined);
});

test('promoção: Dama por padrão ou a peça escolhida', () => {
  const s = fen('8/P6k/8/8/8/8/8/K7 w - -');
  const q = x.act(s, 'a', { type: 'move', from: at('a7'), to: at('a8') });
  assert.equal(q.board[at('a8')], 'Q');
  const n = play(s, 'a7a8n');
  assert.equal(n.board[at('a8')], 'N');
  assert.equal(n.last.san, 'a8=C');
});

test('afogamento é empate', () => {
  const s = play(fen('k7/8/3Q4/8/8/8/8/7K w - -'), 'd6c7');
  // Dama em c7 com o rei em a8: sem lances e sem xeque.
  assert.equal(s.phase, 'over');
  assert.equal(s.endReason, 'afogamento');
  assert.equal(s.winner, null);
});

test('repetição tripla é empate', () => {
  let s = x.setup(P);
  s = play(s, 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1');
  assert.equal(s.phase, 'play');
  s = play(s, 'f6g8');
  assert.equal(s.phase, 'over');
  assert.equal(s.endReason, 'repetição tripla');
});

test('material insuficiente e regra dos 50 lances', () => {
  const s = play(fen('k7/8/8/8/8/8/1r6/K6B w - -'), 'a1b2');
  assert.equal(s.endReason, 'material insuficiente');
  assert.ok(x.insufficient(fen('k7/8/8/8/8/8/8/K1BB4 w - -').board) === false); // bispos de cores diferentes
  assert.ok(x.insufficient(fen('k7/8/8/8/8/8/8/KN6 w - -').board));
  const f = fen('k7/8/8/8/8/8/8/KR6 w - -');
  f.halfmove = 99;
  const g = play(f, 'b1b2');
  assert.equal(g.endReason, 'regra dos 50 lances');
});

test('notação com desambiguação e xeque', () => {
  const s = fen('k7/8/8/8/8/8/8/KN3N2 w - -');
  const m = x.legalMoves(s).find((o) => o.from === at('b1') && o.to === at('d2'));
  assert.equal(x.notation(s, m), 'Cbd2');
  const c = play(fen('k7/8/8/8/8/8/8/K6R w - -'), 'h1h8');
  assert.equal(c.last.san, 'Th8+');
  assert.ok(c.check);
});

test('empate por acordo, desistência e revanche trocando as cores', () => {
  let s = x.setup(P);
  s = x.act(s, 'a', { type: 'offer-draw' });
  assert.deepEqual(x.pendingPlayers(s), ['b']);
  assert.equal(x.act(s, 'a', { type: 'answer-draw', accept: true }), null);
  const d = x.act(s, 'b', { type: 'answer-draw', accept: true });
  assert.equal(d.endReason, 'acordo');
  const r = x.act(x.setup(P), 'b', { type: 'resign' });
  assert.equal(r.winner, 0);
  const again = x.act(r, 'b', { type: 'restart' });
  assert.equal(again.players[0].id, 'b');
  assert.equal(again.players[0].side, 'w');
});
