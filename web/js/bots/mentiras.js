// ROBÔ DO JOGO DAS MENTIRAS
//
// O robô só vê a própria mão (a "view" de jogador). Ele estima a chance
// de a jogada anterior ser mentira contando as cartas "verdadeiras" (8 por
// rodada: 6 do símbolo da mesa + 2 Curingas) que ainda podem estar com os
// outros, e compara com o risco de jogar.
//
//   Fácil   -> quase não conta cartas: duvida e blefa meio no palpite.
//   Médio   -> conta as cartas verdadeiras e as já "anunciadas" na mesa.
//   Difícil -> também pesa o próprio risco (fios que restam, se vai ter
//              que blefar) e quem está para ficar imune.
import * as R from '../games/mentiras/rules.js';

export const LEVELS = {
  facil: { counting: 0.2, noise: 0.25, bluffMax: 3 },
  medio: { counting: 1, noise: 0.08, bluffMax: 2 },
  dificil: { counting: 1, noise: 0, bluffMax: 1, careful: true },
};

const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** Decide o que o robô `botId` faz agora (ou null se não é com ele). */
export function decide(state, botId, level = 'medio') {
  const me = state.players.findIndex((p) => p.id === botId);
  if (me < 0) return null;
  const cfg = LEVELS[level] || LEVELS.medio;

  if (state.phase === 'cut') {
    if (state.cutter !== me) return null;
    const free = [...Array(R.WIRES).keys()].filter((w) => !state.players[me].cut.includes(w));
    return { type: 'cut', wire: pick(free) };
  }
  if (state.phase !== 'play' || state.turn !== me) return null;
  if (R.mustChallenge(state)) return { type: 'challenge' };

  const p = state.players[me];
  const hand = p.hand;
  const truth = hand.filter((c) => R.isTrue(c, state.mesa));
  const lies = hand.filter((c) => !R.isTrue(c, state.mesa));

  if (R.canChallenge(state)) {
    const pl = lieChance(state, me, truth.length, cfg);
    // Risco de jogar: sem carta verdadeira, vou ter que blefar.
    let bar = truth.length ? 0.62 : 0.45;
    if (cfg.careful) {
      const wiresLeft = R.WIRES - p.cut.length;
      if (wiresLeft <= 2) bar += truth.length ? 0.1 : -0.05; // perder um duelo agora é muito perigoso
      const lp = R.lastPlay(state);
      if (state.players[lp.pid].handCount === 0) bar -= 0.1; // senão ele fica imune
    }
    if (pl + (Math.random() - 0.5) * 2 * cfg.noise > bar) return { type: 'challenge' };
  }

  // Jogar: verdade quando dá; blefe pequeno quando não dá.
  if (truth.length) {
    let n;
    if (truth.length === hand.length && hand.length <= R.MAX_PLAY) n = hand.length; // esvazia a mão na verdade
    else n = Math.min(truth.length, R.MAX_PLAY, Math.random() < 0.5 ? 1 : 2);
    let cards = truth.slice(0, n);
    // Fácil às vezes mistura uma carta errada (e fica exposto).
    if (level === 'facil' && lies.length && cards.length < R.MAX_PLAY && Math.random() < 0.3) cards = [...cards, lies[0]];
    return { type: 'play', cards };
  }
  const n = Math.max(1, Math.min(lies.length, R.MAX_PLAY, 1 + Math.floor(Math.random() * cfg.bluffMax)));
  return { type: 'play', cards: lies.slice(0, n) };
}

/**
 * Chance estimada de a jogada anterior ser mentira, contando cartas:
 * das 8 verdadeiras, tiro as minhas; as jogadas anteriores dos outros
 * também "gastaram" parte delas (supondo que muitas foram verdade).
 */
export function lieChance(state, me, mineTrue, cfg = LEVELS.medio) {
  const lp = R.lastPlay(state);
  if (!lp) return 0;
  const before = state.pile.slice(0, -1).filter((pl) => pl.pid !== me).reduce((t, pl) => t + pl.n, 0);
  const avail = R.TRUE_TOTAL - mineTrue - before * 0.6 * cfg.counting;
  const holder = state.players[lp.pid];
  const handBefore = (holder.handCount ?? 0) + lp.n; // cartas que ele tinha antes de jogar
  if (cfg.counting >= 1 && lp.n > R.TRUE_TOTAL - mineTrue) return 1; // impossível ser verdade
  // Chance de um jogador ter pelo menos n cartas verdadeiras numa mão desse
  // tamanho, com `avail` verdadeiras entre as cartas que eu não vejo.
  const unseen = Math.max(1, 20 - state.players[me].hand.length - countPlayedBy(state, me));
  const frac = Math.max(0, Math.min(1, avail / unseen));
  const honest = probAtLeast(handBefore, frac, lp.n);
  return Math.max(0, Math.min(1, 1 - honest));
}

function countPlayedBy(state, me) {
  return state.pile.filter((pl) => pl.pid === me).reduce((t, pl) => t + pl.n, 0);
}

/** P(X >= k) com X ~ Binomial(n, p). */
function probAtLeast(n, p, k) {
  let total = 0;
  for (let x = k; x <= n; x++) total += binom(n, x) * p ** x * (1 - p) ** (n - x);
  return total;
}
function binom(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i;
  return r;
}
