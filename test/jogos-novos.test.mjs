// Testes dos jogos novos: Jogo da velha, Ludo, Forca, Jogo da memória, Sudoku,
// Campo Minado, Racha-cuca, Siga as Cores e Encaixe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../web/js/games/velha/rules.js';
import * as L from '../web/js/games/ludo/rules.js';
import * as F from '../web/js/games/forca/rules.js';
import * as M from '../web/js/games/memoria/rules.js';
import * as S from '../web/js/games/sudoku/rules.js';
import * as CM from '../web/js/games/minado/rules.js';
import * as RC from '../web/js/games/rachacuca/rules.js';
import * as SC from '../web/js/games/cores/rules.js';
import * as E from '../web/js/games/encaixe/rules.js';
import { THEMES } from '../web/js/games/forca/words.js';
import * as bv from '../web/js/bots/velha.js';
import * as bl from '../web/js/bots/ludo.js';
import * as bf from '../web/js/bots/forca.js';
import * as bm from '../web/js/bots/memoria.js';
import * as bc from '../web/js/bots/cores.js';

const P1 = [{ id: 'a', name: 'Ana' }];
const P2 = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bia' }];
const P4 = [...P2, { id: 'c', name: 'Caio' }, { id: 'd', name: 'Duda' }];
/** Gerador previsível (para os testes não dependerem da sorte). */
function seeded(seed = 1) {
  let x = seed;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
}

// ------------------------------------------------------------ velha
test('velha: três em linha vence; casa ocupada e fora da vez são recusadas', () => {
  let s = V.setup(P2);
  for (const [who, cell] of [['a', 0], ['b', 3], ['a', 1], ['b', 4]]) s = V.act(s, who, { type: 'play', cell });
  assert.equal(V.act(s, 'a', { type: 'play', cell: 4 }), null);
  assert.equal(V.act(s, 'b', { type: 'play', cell: 2 }), null);
  s = V.act(s, 'a', { type: 'play', cell: 2 });
  assert.equal(s.phase, 'over');
  assert.deepEqual(V.outcome(s).winners, ['a']);
  const again = V.act(s, 'b', { type: 'restart' });
  assert.equal(again.turn, 1); // quem começa troca
});

test('velha: robô difícil nunca perde', () => {
  for (let g = 0; g < 30; g++) {
    let s = V.setup(P2, {}, g % 2);
    const lvl = { a: 'dificil', b: g % 3 ? 'medio' : 'facil' };
    while (s.phase === 'play') {
      const id = s.players[s.turn].id;
      s = V.act(s, id, bv.decide(s, id, lvl[id]));
      assert.ok(s);
    }
    assert.notDeepEqual(V.outcome(s).winners, ['b']);
  }
});

// ------------------------------------------------------------- ludo
test('ludo: só sai do canto com 6; 6 dá outra jogada; três 6 passam a vez', () => {
  let s = L.setup(P2);
  s = L.act(s, 'a', { type: 'roll', die: 3, testing: true });
  assert.equal(s.turn, 1); // sem peão para mover
  s = L.act(s, 'b', { type: 'roll', die: 6, testing: true });
  assert.equal(s.phase, 'move');
  s = L.act(s, 'b', { type: 'move', token: 0 });
  assert.equal(s.players[1].tokens[0], 0);
  assert.equal(s.turn, 1); assert.equal(s.phase, 'roll'); // 6: joga de novo
  s = L.act(s, 'b', { type: 'roll', die: 6, testing: true });
  s = L.act(s, 'b', { type: 'move', token: 0 });
  s = L.act(s, 'b', { type: 'roll', die: 6, testing: true });
  assert.equal(s.turn, 0); // terceiro 6 seguido
});

test('ludo: captura manda de volta ao canto; casa segura protege', () => {
  let s = L.setup(P2);
  // a (canto 3) e b (canto 1): casas globais 39 e 13 são as saídas.
  s.players[0].tokens = [5, -1, -1, -1]; // global (39 + 5) % 52 = 44
  s.players[1].tokens = [29, -1, -1, -1]; // global (13 + 29) % 52 = 42
  s.turn = 1; s.phase = 'move'; s.die = 2;
  const t = L.act(s, 'b', { type: 'move', token: 0 });
  assert.equal(t.players[0].tokens[0], -1);
  assert.equal(t.last.kind, 'capture');
  assert.equal(t.turn, 1); // captura: joga de novo
  // Na estrela (global 47) ninguém é capturado.
  s.players[0].tokens = [8, -1, -1, -1]; // global 47
  s.players[1].tokens = [32, -1, -1, -1]; // global 45
  const u = L.act(s, 'b', { type: 'move', token: 0 });
  assert.equal(u.players[0].tokens[0], 8);
});

test('ludo: chegada exige número exato e vence quem levar todos', () => {
  let s = L.setup(P2, { pecas: '2' });
  s.players[0].tokens = [56, 54];
  s.phase = 'move'; s.die = 3;
  assert.equal(L.legalMoves(s).length, 0);
  s.die = 2;
  s = L.act(s, 'a', { type: 'move', token: 1 });
  assert.equal(s.phase, 'over');
  assert.deepEqual(L.outcome(s).winners, ['a']);
});

test('ludo: robôs terminam partidas de 4 sem jogada ilegal', () => {
  for (let g = 0; g < 10; g++) {
    let s = L.setup(P4);
    const lvl = ['facil', 'medio', 'dificil', 'medio'];
    for (let n = 0; n < 4000 && s.phase !== 'over'; n++) {
      const pi = s.turn;
      s = L.act(s, s.players[pi].id, bl.decide(s, s.players[pi].id, lvl[pi]));
      assert.ok(s);
    }
    assert.equal(s.phase, 'over');
  }
});

// ------------------------------------------------------------- forca
test('forca: acento não importa, letra certa pontua e joga de novo, errada passa', () => {
  let s = F.setup(P2, { word: 'MAÇÃ', theme: 'comidas', rodadas: '3' });
  assert.deepEqual(F.view(s, 'a').mask, [null, null, null, null]);
  assert.equal(F.view(s, 'a').word, null); // a palavra não vaza
  s = F.act(s, 'a', { type: 'letter', letter: 'a' });
  assert.deepEqual(F.view(s, 'a').mask, [null, 'A', null, 'Ã']);
  assert.equal(s.players[0].score, 2); assert.equal(s.turn, 0);
  s = F.act(s, 'a', { type: 'letter', letter: 'Z' });
  assert.equal(s.wrong, 1); assert.equal(s.turn, 1);
  assert.equal(F.act(s, 'b', { type: 'letter', letter: 'Z' }), null); // repetida
  s = F.act(s, 'b', { type: 'letter', letter: 'C' }); // revela o Ç
  s = F.act(s, 'b', { type: 'letter', letter: 'M' }); // última letra: +1 +3
  assert.equal(s.phase, 'round');
  assert.equal(s.players[1].score, 5);
});

test('forca: arriscar certo dá bônus; errado custa duas partes; seis partes enforca', () => {
  let s = F.setup(P2, { word: 'PÃO DE QUEIJO', theme: 'comidas', rodadas: '1' });
  s = F.act(s, 'a', { type: 'solve', word: 'pao de queijo' });
  assert.equal(s.phase, 'over');
  assert.equal(s.players[0].score, 3 + 11); // 11 letras escondidas
  let t = F.setup(P1, { word: 'GATO', rodadas: '1' });
  t = F.act(t, 'a', { type: 'solve', word: 'RATO' });
  assert.equal(t.wrong, 2);
  for (const l of 'BCDE') t = F.act(t, 'a', { type: 'letter', letter: l }); // 2 + 4 = 6 partes
  assert.equal(t.phase, 'over');
  assert.deepEqual(F.outcome(t).winners, []);
});

test('forca: banco sem palavras repetidas e robôs jogam sem ver a palavra', () => {
  for (const th of Object.values(THEMES)) assert.equal(new Set(th.words).size, th.words.length);
  let s = F.setup(P2, { rodadas: '3' });
  for (let n = 0; n < 300 && s.phase !== 'over'; n++) {
    if (s.phase === 'round') { s = F.act(s, 'a', { type: 'next' }); continue; }
    const id = s.players[s.turn].id;
    s = F.act(s, id, bf.decide(F.view(s, id), id, 'dificil'));
    assert.ok(s);
  }
  assert.equal(s.phase, 'over');
});

// ----------------------------------------------------------- memória
test('memória: par fica com quem achou; erro mostra as cartas até a próxima jogada', () => {
  let s = M.setup(P2, { pares: '8' }, seeded(3));
  assert.equal(s.cards.length, 16);
  assert.ok(M.view(s, 'a').cards.every((c) => c.icon === null)); // tudo escondido
  const i = 0;
  const j = s.cards.findIndex((c, k) => k !== i && c.icon === s.cards[i].icon);
  const other = s.cards.findIndex((c, k) => k !== i && c.icon !== s.cards[i].icon);
  s = M.act(s, 'a', { type: 'flip', card: i });
  s = M.act(s, 'a', { type: 'flip', card: other });
  assert.equal(s.turn, 1); assert.deepEqual(s.shown, [i, other]);
  assert.notEqual(M.view(s, 'b').cards[other].icon, null);
  s = M.act(s, 'b', { type: 'flip', card: i });
  assert.deepEqual(s.shown, []);
  s = M.act(s, 'b', { type: 'flip', card: j });
  assert.equal(s.players[1].pairs, 1); assert.equal(s.turn, 1);
  assert.equal(M.act(s, 'b', { type: 'flip', card: i }), null); // já é de alguém
});

test('memória: robôs terminam e quem tem mais pares vence', () => {
  let s = M.setup(P2, { pares: '18' });
  for (let n = 0; n < 2000 && s.phase !== 'over'; n++) {
    const id = s.players[s.turn].id;
    s = M.act(s, id, bm.decide(M.view(s, id), id, n % 2 ? 'dificil' : 'facil'));
    assert.ok(s);
  }
  assert.equal(s.phase, 'over');
  assert.equal(s.players[0].pairs + s.players[1].pairs, 18);
});

// ------------------------------------------------------------ sudoku
test('sudoku: gerador dá solução única e válida em cada nível', () => {
  for (const nivel of ['facil', 'medio', 'dificil']) {
    const { puzzle, solution } = S.generate(nivel, seeded(7));
    assert.equal(S.countSolutions(puzzle.slice(), 2), 1);
    assert.equal(S.conflicts(solution).size, 0);
    assert.ok(puzzle.every((n, i) => !n || n === solution[i]));
    assert.ok(puzzle.filter(Boolean).length <= S.CLUES[nivel] + 4);
  }
});

test('sudoku: números dados não mudam, notas somem, repetidos aparecem e completar vence', () => {
  let s = S.setup(P1, { nivel: 'facil' }, seeded(11));
  const given = s.given.indexOf(true);
  assert.equal(S.act(s, 'a', { type: 'set', cell: given, n: 1 }), null);
  const free = s.given.indexOf(false);
  const peer = S.PEERS[free].find((j) => !s.given[j] && !s.grid[j]);
  const n = s.solution[free];
  s = S.act(s, 'a', { type: 'note', cell: peer, n });
  assert.ok(s.notes[peer] & (1 << n));
  s = S.act(s, 'a', { type: 'set', cell: free, n });
  assert.equal(s.notes[peer] & (1 << n), 0);
  const bad = S.act(s, 'a', { type: 'set', cell: peer, n }); // repete o número da vizinha
  assert.ok(S.conflicts(bad.grid).has(peer));
  for (let i = 0; i < 81; i++) if (s.grid[i] !== s.solution[i]) s = S.act(s, 'a', i % 2 ? { type: 'hint', cell: i } : { type: 'set', cell: i, n: s.solution[i] });
  assert.equal(s.phase, 'over'); assert.ok(s.won); assert.ok(s.hints > 0);
});

// ------------------------------------------------------ campo minado
test('campo minado: primeiro toque é seguro e abre área; mina perde; tudo aberto vence', () => {
  let s = CM.setup(P1, { nivel: 'facil' });
  s = CM.act(s, 'a', { type: 'open', cell: 40 }, seeded(5));
  assert.ok(!s.mine[40] && CM.neighbors(s, 40).every((j) => !s.mine[j]));
  assert.ok(s.open.filter(Boolean).length > 1);
  assert.equal(s.mine.filter(Boolean).length, 10);
  assert.equal(CM.view(s).mine, null); // minas escondidas durante o jogo
  // Bandeira impede abrir.
  const closed = s.open.indexOf(false);
  const f = CM.act(s, 'a', { type: 'flag', cell: closed });
  assert.equal(CM.act(f, 'a', { type: 'open', cell: closed }), null);
  // Abrir uma mina: perdeu.
  const boom = CM.act(s, 'a', { type: 'open', cell: s.mine.indexOf(true) });
  assert.equal(boom.phase, 'over'); assert.equal(boom.won, false);
  // Abrir todas as livres: venceu.
  let w = s;
  for (let i = 0; i < 81; i++) if (!w.mine[i] && !w.open[i]) w = CM.act(w, 'a', { type: 'open', cell: i }) || w;
  assert.equal(w.phase, 'over'); assert.ok(w.won);
});

test('campo minado: número com bandeiras certas abre as vizinhas', () => {
  let s = CM.setup(P1, { nivel: 'facil' });
  s = CM.act(s, 'a', { type: 'open', cell: 0 }, seeded(9));
  const num = s.open.findIndex((o, i) => o && s.count[i] > 0 && CM.neighbors(s, i).some((j) => !s.open[j] && !s.mine[j]));
  if (num < 0) return; // sorteio sem caso útil
  for (const j of CM.neighbors(s, num)) if (s.mine[j]) s = CM.act(s, 'a', { type: 'flag', cell: j });
  const before = s.open.filter(Boolean).length;
  s = CM.act(s, 'a', { type: 'open', cell: num });
  assert.ok(s.open.filter(Boolean).length > before);
});

// -------------------------------------------------------- racha-cuca
test('racha-cuca: embaralhado tem solução, desliza várias peças e monta', () => {
  for (const n of [4, 5, 6]) {
    const t = RC.scramble(n, seeded(n));
    assert.ok(!RC.isSolved(t));
    // Paridade: com largura par conta a linha do espaço.
    const flat = t.filter(Boolean);
    let inv = 0;
    for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) if (flat[i] > flat[j]) inv++;
    const rowFromBottom = n - Math.floor(t.indexOf(0) / n);
    assert.ok(n % 2 ? inv % 2 === 0 : (inv + rowFromBottom) % 2 === 1);
  }
  // Quadro a duas jogadas do fim: 1 2 3 / 4 5 6 / 7 _ 8 ... (4x4)
  const tiles = RC.solved(4);
  [tiles[13], tiles[14], tiles[15]] = [0, 14, 15];
  let s = RC.setup(P1, { tamanho: '4', tiles });
  assert.equal(RC.act(s, 'a', { type: 'move', cell: 0 }), null); // fora da linha/coluna
  s = RC.act(s, 'a', { type: 'move', cell: 15 }); // desliza duas peças
  assert.equal(s.last.moved.length, 2);
  assert.equal(s.phase, 'over'); assert.ok(s.won); assert.equal(s.moves, 1);
});

// ----------------------------------------------------- siga as cores
test('siga as cores: acertar aumenta a sequência; errar sozinho acaba; em grupo elimina', () => {
  let s = SC.setup(P1, { cores: '6' }, seeded(2));
  assert.equal(s.colors, 6);
  s = SC.act(s, 'a', { type: 'press', c: s.sequence[0] }, seeded(4));
  assert.equal(s.sequence.length, 2); assert.equal(s.players[0].best, 1);
  s = SC.act(s, 'a', { type: 'press', c: (s.sequence[0] + 1) % 6 });
  assert.equal(s.phase, 'over'); assert.deepEqual(SC.outcome(s).winners, []);
  let g = SC.setup(P4, { cores: '4' });
  g = SC.act(g, 'a', { type: 'press', c: (g.sequence[0] + 1) % 4 });
  assert.ok(g.players[0].out); assert.equal(g.turn, 1); assert.equal(g.sequence.length, 1);
  assert.equal(SC.act(g, 'a', { type: 'press', c: 0 }), null);
  for (let n = 0; n < 2000 && g.phase !== 'over'; n++) {
    const id = g.players[g.turn].id;
    g = SC.act(g, id, bc.decide(g, id, 'facil'));
    assert.ok(g);
  }
  assert.equal(g.phase, 'over'); assert.equal(SC.outcome(g).winners.length, 1);
});

// ----------------------------------------------------------- encaixe
test('encaixe: peças descem, prendem no tick seguinte ao pouso e linhas completas somem', () => {
  let s = E.setup(P1, {}, seeded(1));
  const k = s.piece.k;
  s = E.act(s, 'a', { type: 'drop' });
  assert.equal(s.pieces, 1);
  assert.ok(s.board.some((c) => c === k));
  // Linha de baixo quase cheia + reta deitada que completa.
  let t = E.setup(P1, {}, seeded(1));
  for (let c = 0; c < 10; c++) if (c < 3 || c > 6) t.board[19 * 10 + c] = 1;
  t.piece = { k: 0, r: 0, x: 3, y: -1 };
  t = E.act(t, 'a', { type: 'drop' });
  assert.equal(t.lines, 1);
  assert.ok(t.board.slice(190).every((c) => c < 0));
  assert.ok(t.score >= 100);
  // Tick: pousa e só prende no seguinte.
  let u = E.setup(P1, {}, seeded(1));
  u.piece = { ...u.piece, y: E.dropY(u.board, u.piece) };
  u = E.act(u, 'a', { type: 'tick' });
  assert.equal(u.landed, true); assert.equal(u.pieces, 0);
  u = E.act(u, 'a', { type: 'tick' });
  assert.equal(u.pieces, 1);
});

test('encaixe: giro com empurrão na parede, pausa e fim quando não cabe', () => {
  let s = E.setup(P1, {}, seeded(3));
  s.piece = { k: 0, r: 1, x: -2, y: 5 }; // reta em pé encostada à esquerda
  assert.ok(E.fits(s.board, s.piece));
  const r = E.act(s, 'a', { type: 'rotate' });
  assert.ok(r && E.fits(r.board, r.piece));
  const p = E.act(s, 'a', { type: 'pause' });
  assert.equal(p.phase, 'paused');
  assert.equal(E.act(p, 'a', { type: 'left' }), null);
  let o = E.setup(P1, {}, seeded(3));
  for (let n = 0; n < 200 && o.phase !== 'over'; n++) o = E.act(o, 'a', { type: 'drop' });
  assert.equal(o.phase, 'over');
  assert.deepEqual(E.outcome(o).winners, []);
});
