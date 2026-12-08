import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../web/js/games/mentiras/rules.js';
import * as bot from '../web/js/bots/mentiras.js';

const P = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Beto' }, { id: 'c', name: 'Caio' }];
const sym = (id) => M.CARDS[id];
const ofKind = (k) => M.CARDS.map((c, i) => (c === k ? i : -1)).filter((i) => i >= 0);
const who = (s) => s.players[s.turn].id;

/** Estado controlado: mesa Sol, mãos dadas, vez de `turn`. */
function fixed(hands, { mesa = 'sol', turn = 0 } = {}) {
  const s = M.setup(P.slice(0, hands.length));
  s.mesa = mesa;
  s.turn = turn;
  s.pile = [];
  s.players.forEach((p, i) => { p.hand = hands[i]; p.lethal = 5; });
  return s;
}
const SOL = ofKind('sol');
const LUA = ofKind('lua');
const EST = ofKind('estrela');
const CUR = ofKind('curinga');

test('baralho: 6 sóis, 6 luas, 6 estrelas e 2 curingas; 5 cartas para cada', () => {
  assert.equal(M.CARDS.length, 20);
  assert.equal(SOL.length, 6); assert.equal(LUA.length, 6); assert.equal(EST.length, 6); assert.equal(CUR.length, 2);
  const s = M.setup(P);
  assert.ok(s.players.every((p) => p.hand.length === 5 && p.cut.length === 0));
  assert.ok(M.SYMBOLS.includes(s.mesa));
  const all = s.players.flatMap((p) => p.hand);
  assert.equal(new Set(all).size, 15);
});

test('jogar de 1 a 3 cartas da própria mão; a vez passa', () => {
  const s = fixed([[SOL[0], SOL[1], LUA[0], LUA[1], EST[0]], [SOL[2], LUA[2], LUA[3], EST[1], EST[2]], [SOL[3], CUR[0], LUA[4], EST[3], EST[4]]]);
  assert.equal(M.act(s, 'a', { type: 'play', cards: [] }), null);
  assert.equal(M.act(s, 'a', { type: 'play', cards: [SOL[0], SOL[1], LUA[0], LUA[1]] }), null);
  assert.equal(M.act(s, 'a', { type: 'play', cards: [SOL[2]] }), null); // não é dele
  assert.equal(M.act(s, 'b', { type: 'play', cards: [SOL[2]] }), null); // não é a vez
  assert.equal(M.act(s, 'a', { type: 'challenge' }), null); // nada para duvidar
  const n = M.act(s, 'a', { type: 'play', cards: [SOL[0], LUA[0]] });
  assert.equal(n.turn, 1);
  assert.equal(n.players[0].hand.length, 3);
  assert.equal(n.last.n, 2);
});

test('a vista esconde as mãos dos outros e as cartas da mesa', () => {
  let s = fixed([[SOL[0], SOL[1], LUA[0], LUA[1], EST[0]], [SOL[2], LUA[2], LUA[3], EST[1], EST[2]], [SOL[3], CUR[0], LUA[4], EST[3], EST[4]]]);
  s = M.act(s, 'a', { type: 'play', cards: [LUA[0]] });
  const v = M.view(s, 'b');
  assert.deepEqual(v.players[0].hand, []);
  assert.equal(v.players[0].handCount, 4);
  assert.equal(v.players[1].hand.length, 5);
  assert.deepEqual(v.pile, [{ pid: 0, n: 1, cards: [] }]);
  assert.ok(v.players.every((p) => p.lethal == null));
});

test('duvidar de uma mentira: quem mentiu corta o fio; fio seguro = nova rodada começando por ele', () => {
  let s = fixed([[SOL[0], SOL[1], LUA[0], LUA[1], EST[0]], [SOL[2], LUA[2], LUA[3], EST[1], EST[2]], [SOL[3], CUR[0], LUA[4], EST[3], EST[4]]]);
  s = M.act(s, 'a', { type: 'play', cards: [SOL[0], LUA[0]] }); // uma Lua no meio: mentira
  s = M.act(s, 'b', { type: 'challenge' });
  assert.equal(s.phase, 'cut');
  assert.equal(s.duel.lie, true);
  assert.equal(s.cutter, 0);
  assert.deepEqual(M.activePlayers(s), ['a']);
  assert.equal(M.act(s, 'b', { type: 'cut', wire: 0 }), null);
  s = M.act(s, 'a', { type: 'cut', wire: 0 });
  assert.equal(s.duel.boom, false);
  assert.equal(s.phase, 'play');
  assert.equal(s.round, 2);
  assert.equal(s.turn, 0);
  assert.deepEqual(s.players[0].cut, [0]);
  assert.ok(s.players.every((p) => p.hand.length === 5));
  // fio já cortado não pode ser cortado de novo
  s.phase = 'cut'; s.cutter = 0;
  assert.equal(M.act(s, 'a', { type: 'cut', wire: 0 }), null);
});

test('duvidar da verdade (Curinga vale): quem duvidou corta; fio que explode elimina', () => {
  let s = fixed([[SOL[0], CUR[0], LUA[0], LUA[1], EST[0]], [SOL[2], LUA[2], LUA[3], EST[1], EST[2]], [SOL[3], CUR[1], LUA[4], EST[3], EST[4]]]);
  s = M.act(s, 'a', { type: 'play', cards: [SOL[0], CUR[0]] });
  s = M.act(s, 'b', { type: 'challenge' });
  assert.equal(s.duel.lie, false);
  assert.equal(s.cutter, 1);
  s = M.act(s, 'b', { type: 'cut', wire: 5 }); // o fio letal (fixado em 5)
  assert.equal(s.duel.boom, true);
  assert.equal(s.players[1].out, true);
  assert.equal(s.phase, 'play');
  assert.equal(s.turn, 2, 'a nova rodada começa pelo seguinte a quem explodiu');
  assert.deepEqual(s.players[1].hand, []);
});

test('último sobrevivente vence', () => {
  let s = fixed([[SOL[0], CUR[0], LUA[0], LUA[1], EST[0]], [SOL[2], LUA[2], LUA[3], EST[1], EST[2]]]);
  s = M.act(s, 'a', { type: 'play', cards: [LUA[0]] });
  s = M.act(s, 'b', { type: 'challenge' });
  s = M.act(s, 'a', { type: 'cut', wire: 5 });
  assert.equal(s.phase, 'over');
  assert.equal(s.winner, 1);
  assert.deepEqual(M.outcome(s), { winners: ['b'] });
  const again = M.act(s, 'a', { type: 'restart' });
  assert.equal(again.phase, 'play');
  assert.ok(again.players.every((p) => !p.out && p.cut.length === 0));
});

test('mão vazia sem dúvida = imune; o único com cartas é obrigado a duvidar', () => {
  let s = fixed([[SOL[0], SOL[1]], [LUA[0], LUA[1], LUA[2], EST[0], EST[1]], [SOL[2]]]);
  s = M.act(s, 'a', { type: 'play', cards: [SOL[0], SOL[1]] }); // Ana esvazia
  assert.equal(s.turn, 1);
  assert.equal(M.isImmune(s, 0), false, 'ainda pode ser desafiada');
  s = M.act(s, 'b', { type: 'play', cards: [LUA[0]] }); // Beto aceita (não duvida)
  assert.equal(M.isImmune(s, 0), true);
  assert.equal(s.turn, 2, 'pula quem está sem cartas');
  s = M.act(s, 'c', { type: 'play', cards: [SOL[2]] }); // Caio esvazia
  assert.equal(s.turn, 1, 'Ana (imune) é pulada');
  assert.equal(M.mustChallenge(s), true);
  assert.equal(M.act(s, 'b', { type: 'play', cards: [LUA[1]] }), null);
  s = M.act(s, 'b', { type: 'challenge' });
  assert.equal(s.duel.accused, 2);
  assert.equal(s.duel.lie, false);
  assert.equal(s.cutter, 1);
});

test('robô: corta um fio livre, é obrigado a duvidar quando sozinho e sempre joga lances válidos', () => {
  let s = fixed([[SOL[0]], [LUA[0], LUA[1]], []]);
  s.players[2].out = true;
  s = M.act(s, 'a', { type: 'play', cards: [SOL[0]] });
  assert.deepEqual(bot.decide(M.view(s, 'b'), 'b', 'facil'), { type: 'challenge' });
  // Partidas inteiras entre robôs: nenhuma jogada inválida.
  for (const lv of ['facil', 'medio', 'dificil']) {
    for (let g = 0; g < 20; g++) {
      let t = M.setup(P.slice(0, 2 + (g % 2)).concat(g % 3 === 0 ? [{ id: 'd', name: 'Duda' }] : []));
      let steps = 0;
      while (t.phase !== 'over' && steps++ < 2000) {
        const id = M.activePlayers(t)[0];
        const a = bot.decide(M.view(t, id), id, lv);
        const n = M.act(t, id, a);
        assert.ok(n, `${lv}: jogada inválida ${JSON.stringify(a)}`);
        t = n;
      }
      assert.equal(t.phase, 'over');
    }
  }
});

test('robô: contagem de cartas deixa a dúvida mais forte quando as verdadeiras acabam', () => {
  // Bia tem 5 das 8 verdadeiras (4 sóis e 1 curinga): sobram só 3.
  const hands = () => [[LUA[0], LUA[1], LUA[2], LUA[3], EST[0]], [SOL[0], SOL[1], SOL[2], SOL[3], CUR[0]], [EST[1], EST[2], EST[3], EST[4], EST[5]]];
  let s = fixed(hands());
  s = M.act(s, 'a', { type: 'play', cards: [LUA[0]] }); // Ana: "1 Sol" logo de cara
  const cedo = bot.lieChance(M.view(s, 'b'), 1, 5);
  let t = fixed(hands(), { turn: 2 });
  t = M.act(t, 'c', { type: 'play', cards: [EST[1], EST[2]] }); // Caio: "2 Sóis"
  t = M.act(t, 'a', { type: 'play', cards: [LUA[0], LUA[1], LUA[2]] }); // Ana: "3 Sóis" — já seriam 5 anunciadas
  const tarde = bot.lieChance(M.view(t, 'b'), 1, 5);
  assert.ok(tarde > cedo, `${tarde} > ${cedo}`);
  assert.ok(tarde > 0.9);
  assert.equal(bot.decide(M.view(t, 'b'), 'b', 'dificil').type, 'challenge');
});

test('cor e símbolo de cada carta', () => {
  assert.equal(sym(CUR[0]), 'curinga');
  assert.ok(M.isTrue(CUR[0], 'lua'));
  assert.ok(!M.isTrue(SOL[0], 'lua'));
  assert.equal(M.claimText(1, 'sol'), '1 Sol');
  assert.equal(M.claimText(3, 'estrela'), '3 Estrelas');
});

test('na view, as mãos escondidas dos outros contam pelo handCount', () => {
  let s = M.setup([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }]);
  const first = s.players[s.turn].id;
  s = M.act(s, first, { type: 'play', cards: s.players[s.turn].hand.slice(0, 1) });
  const nextId = s.players[s.turn].id;
  const v = M.view(s, nextId);
  assert.equal(M.mustChallenge(v), false);
  v.players.forEach((_, i) => assert.equal(M.isImmune(v, i), false));
  assert.ok(M.canChallenge(v));
});
