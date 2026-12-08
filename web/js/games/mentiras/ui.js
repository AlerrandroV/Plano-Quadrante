// Interface do Jogo das Mentiras: mesa redonda com a carta da mesa, o monte
// de cartas fechadas e o duelo; embaixo, a sua mão e a sua bomba.
import { h } from '../../ui/dom.js';
import { makeCanvas, PAL, TEAM, drawText, textWidth, layer, tableRound, pill } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, spectatorPanel, btn, logBar } from '../../ui/table.js';
import { sfx } from '../../ui/sound.js';
import { drawMCard, drawBomb, drawBlast, MW, MH, WIRE_COLORS } from './cards.js';
import * as R from './rules.js';

const SIZE = 200;
const RESULT_MS = 2600; // quanto tempo o resultado do corte fica na mesa
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, last: null, snd: null, sel: [], key: '' };

export const RULES = {
  title: 'Jogo das Mentiras',
  items: [
    'Baralho de 20 cartas: 6 Sóis, 6 Luas, 6 Estrelas e 2 Curingas. O Curinga vale como o símbolo da rodada.',
    'Cada jogador tem uma bomba com 6 fios. Um deles explode; os outros são seguros. Ninguém sabe qual é qual.',
    'A cada rodada, todos recebem 5 cartas e é sorteada a carta da mesa (Sol, Lua ou Estrela).',
    'Na sua vez, jogue de 1 a 3 cartas viradas para baixo dizendo que todas são do símbolo da mesa (pode ser verdade ou blefe), ou diga "Mentiroso!" para a jogada de quem jogou logo antes de você.',
    'As cartas desafiadas são reveladas. Se alguma não for do símbolo nem Curinga, quem jogou corta um fio. Se todas forem certas, quem duvidou corta.',
    'Fio seguro: começa uma rodada nova, com cartas novas. Fio que explode: o jogador está fora.',
    'Quem joga a última carta e ninguém duvida fica imune até o fim da rodada. Se só sobrar um jogador com cartas, ele é obrigado a duvidar.',
    'Vence quem sobreviver por último.',
  ],
};

/** Tempo para os robôs: dá para ver a revelação e o corte. */
export function pace(state) {
  if (state.phase === 'cut') return 2300;
  if (state.last && (state.last.kind === 'safe' || state.last.kind === 'boom')) return RESULT_MS;
  return 1100;
}

// ================================================================ render
export function render(root, state, ctx) {
  ui.last = { root, state, ctx };
  if (DEBUG) window.__pq = { state, ctx };
  const meIdx = state.players.findIndex((p) => p.id === ctx.me);
  const me = meIdx >= 0 ? state.players[meIdx] : null;
  const key = `${state.round}:${state.seq}`;
  if (key !== ui.key) { ui.key = key; ui.sel = []; }
  if (me) ui.sel = ui.sel.filter((c) => me.hand.includes(c));

  if (!ui.board) ui.board = new Board();
  ui.board.update(state);
  playSounds(state, meIdx);

  const acting = state.phase === 'cut' ? state.cutter : state.phase === 'play' ? state.turn : state.winner;
  setTurnColor(state.players[acting ?? 0].color);
  const n = state.players.length;
  const start = meIdx >= 0 ? meIdx : 0;
  const others = state.players.map((_, i) => i).filter((i) => i !== meIdx)
    .sort((a, b) => ((a - start + n) % n) - ((b - start + n) % n));
  const sideA = others.map((i) => panel(state, i));
  const controls = controlsPanel(state, ctx, meIdx);
  const sideB = [me ? panel(state, meIdx, { controls, me: true }) : spectatorPanel(controls)];
  const lay = tableLayout({ shared: false, sideA, sideB, center: ui.board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, SIZE, ui.board);
}

function rerender() {
  if (ui.last?.root.isConnected) render(ui.last.root, ui.last.state, ui.last.ctx);
}

function playSounds(state, meIdx) {
  const snd = ui.snd || (ui.snd = { seq: state.seq, ready: false });
  if (!snd.ready || state.seq < snd.seq) { Object.assign(snd, { seq: state.seq, ready: true, turn: state.turn, phase: state.phase }); return; }
  if (state.seq > snd.seq && state.last) {
    const k = state.last.kind;
    if (k === 'play') sfx('card');
    else if (k === 'challenge') { sfx('capture'); setTimeout(() => sfx(state.last.lie ? 'points' : 'error'), 450); }
    else if (k === 'safe') sfx('pass');
    else if (k === 'boom') {
      sfx('dice');
      if (state.phase === 'over') setTimeout(() => sfx(state.winner === meIdx ? 'win' : 'lose'), 500);
      else if (state.last.pid === meIdx) setTimeout(() => sfx('lose'), 400);
    }
  }
  const myMove = (state.phase === 'play' && state.turn === meIdx) || (state.phase === 'cut' && state.cutter === meIdx);
  if (myMove && (state.seq !== snd.seq || snd.turn !== state.turn || snd.phase !== state.phase)) setTimeout(() => sfx('turn'), 300);
  Object.assign(snd, { seq: state.seq, turn: state.turn, phase: state.phase });
}

// ================================================================ painéis
function wiresLeft(p) {
  return p.out ? 0 : R.WIRES - p.cut.length;
}

function panel(state, i, { controls = null, me = false } = {}) {
  const p = state.players[i];
  const tags = [];
  if (p.out) tags.push({ text: 'FORA', kind: 'out' });
  else if (R.isImmune(state, i)) tags.push({ text: 'IMUNE', kind: 'win' });
  if (state.phase === 'cut' && state.cutter === i) tags.push({ text: 'CORTANDO', kind: 'alert' });
  if (state.phase === 'over' && state.winner === i) tags.push({ text: 'VENCEU', kind: 'win' });
  const stats = [
    { icon: 'carta', label: 'Cartas na mão', value: p.handCount ?? p.hand.length },
    { icon: 'bomba', label: 'Fios restantes', value: wiresLeft(p) },
  ];
  return playerPanel({
    color: p.color, name: p.name, me, controls, tags, stats, bare: me, out: p.out,
    turn: (state.phase === 'play' && state.turn === i) || (state.phase === 'cut' && state.cutter === i),
  });
}

function cardButton(id, { selected = false, can = false, onclick = null }) {
  const cv = makeCanvas(MW + 4, MH + 4, 'mt-card');
  drawMCard(cv.getContext('2d'), 2, 2, id, { glow: selected ? PAL.gold : null });
  return h('button', {
    class: 'mt-card-btn' + (selected ? ' sel' : '') + (can ? ' can' : ''),
    disabled: !can, onclick, 'aria-pressed': selected ? 'true' : 'false',
    'aria-label': R.LABEL[R.CARDS[id]],
  }, cv);
}

function controlsPanel(state, ctx, meIdx) {
  const send = (a) => { ui.sel = []; ctx.send(a); };
  const me = meIdx >= 0 ? state.players[meIdx] : null;
  const mesa = R.LABEL[state.mesa];
  let title = '';
  let body = '';
  const buttons = [];
  let wires = null;
  const lp = R.lastPlay(state);
  const myTurn = state.phase === 'play' && state.turn === meIdx;
  const forced = myTurn && R.mustChallenge(state);
  const canPlay = myTurn && !forced && me.hand.length > 0;

  if (state.phase === 'over') {
    const w = state.players[state.winner];
    title = w ? `${w.name} venceu!` : 'Fim de jogo';
    body = w && w.id === ctx.me ? 'Sua bomba aguentou até o fim.' : 'Foi o último a sobreviver.';
    if (me) buttons.push(btn('Jogar de novo', () => send({ type: 'restart' }), 'primary'));
  } else if (state.phase === 'cut') {
    const d = state.duel;
    const cutter = state.players[state.cutter];
    const verdict = d.lie ? `${state.players[d.accused].name} mentiu` : `${state.players[d.accused].name} falou a verdade`;
    if (state.cutter === meIdx) {
      title = 'Corte um fio';
      body = `${verdict}. Um dos ${R.WIRES - me.cut.length} fios explode…`;
      wires = h('div', { class: 'mt-wires' }, WIRE_COLORS.map((col, w) => {
        const b = btn(String(w + 1), () => send({ type: 'cut', wire: w }), 'mt-wire', me.cut.includes(w));
        b.style.setProperty('--wire', col);
        b.setAttribute('aria-label', `Cortar o fio ${w + 1}`);
        return b;
      }));
    } else {
      title = `${cutter.name} vai cortar um fio`;
      body = `${verdict}.`;
    }
  } else if (me?.out) {
    title = 'Sua bomba explodiu';
    body = `Você está fora. Vez de ${state.players[state.turn].name}.`;
  } else if (forced) {
    title = 'Só você tem cartas';
    body = `Você tem que duvidar de ${state.players[lp.pid].name} ("${R.claimText(lp.cards?.length || lp.n, state.mesa)}").`;
    buttons.push(btn('Mentiroso!', () => send({ type: 'challenge' }), 'danger'));
  } else if (myTurn) {
    const n = ui.sel.length;
    title = n ? `Jogar ${n} ${n === 1 ? 'carta' : 'cartas'}` : 'Sua vez';
    body = n ? `Você vai dizer: "${R.claimText(n, state.mesa)}".` : `Mesa: ${mesa}. Escolha de 1 a 3 cartas${lp && R.canChallenge(state) ? ' ou duvide' : ''}.`;
    buttons.push(btn(n ? `Jogar ${n}` : 'Jogar', () => send({ type: 'play', cards: ui.sel.slice() }), 'primary', !n));
    if (R.canChallenge(state)) buttons.push(btn('Mentiroso!', () => send({ type: 'challenge' }), 'danger'));
  } else if (me && R.isImmune(state, meIdx)) {
    title = 'Você está imune';
    body = 'Sem cartas e ninguém duvidou: está a salvo até o fim da rodada.';
  } else {
    const cur = state.players[state.turn];
    title = `Vez de ${cur.name}`;
    body = lp ? `Última jogada: ${state.players[lp.pid].name}, "${R.claimText(lp.n ?? lp.cards.length, state.mesa)}".` : `Mesa: ${mesa}.`;
  }

  let hand = null;
  if (me && !me.out && me.hand.length) {
    const sorted = me.hand.slice().sort((a, b) => a - b);
    hand = h('div', { class: 'mt-hand' }, sorted.map((id) => {
      const selected = ui.sel.includes(id);
      return cardButton(id, {
        selected,
        can: canPlay && (selected || ui.sel.length < R.MAX_PLAY),
        onclick: () => {
          ui.sel = selected ? ui.sel.filter((c) => c !== id) : [...ui.sel, id];
          sfx('select');
          rerender();
        },
      });
    }));
  }
  return h('div', { class: 'pq-controls' }, h('div', { class: 'pq-ctl-inner mt-ctl' },
    hand,
    h('div', { class: 'pq-message' },
      h('strong', { class: 'pq-title' }, title),
      body ? h('p', {}, body) : null,
      wires,
      buttons.length ? h('div', { class: 'pq-buttons' }, buttons) : null)));
}

// ============================================================ mesa
const C = SIZE / 2;

class Board {
  constructor() {
    this.canvas = makeCanvas(SIZE, SIZE, 'pq-board');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Mesa do Jogo das Mentiras');
    this.g = this.canvas.getContext('2d');
    this.state = null;
    this.seq = -1;
    this.since = 0;
    this.pileShown = 0;
    this.dealt = [];
    this.running = false;
  }

  update(state) {
    const now = performance.now();
    if (state.seq !== this.seq) { this.seq = state.seq; this.since = now; }
    if (state.pile.length < this.pileShown) this.pileShown = 0;
    for (let i = this.pileShown; i < state.pile.length; i++) this.dealt[i] = now;
    this.pileShown = state.pile.length;
    this.state = state;
    this.loop();
  }

  loop() {
    if (this.running) return;
    this.running = true;
    const frame = (t) => {
      if (!this.canvas.isConnected && this.attached) { this.running = false; this.attached = false; return; }
      if (this.canvas.isConnected) this.attached = true;
      this.draw(t);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  draw(t) {
    const g = this.g;
    const s = this.state;
    if (!s) return;
    g.clearRect(0, 0, SIZE, SIZE);
    g.drawImage(background(this.canvas._scale), 0, 0, SIZE, SIZE);
    const age = t - this.since;
    const kind = s.last?.kind;
    const showResult = (kind === 'safe' || kind === 'boom') && s.duel && age < RESULT_MS;

    if (s.phase === 'cut' || showResult) this.drawDuel(g, s, age, showResult);
    else this.drawRound(g, s, t);
  }

  /** Rodada normal: carta da mesa, monte e a última afirmação. */
  drawRound(g, s, t) {
    // Carta da mesa.
    const label = 'CARTA DA MESA';
    drawText(g, label, Math.round(C - textWidth(label, 0.8) / 2), 16, 'rgba(255,255,255,.9)', null, 0.8, 700);
    drawMCard(g, C - MW / 2, 25, s.mesa);

    // Monte: cada jogada é um maço pequeno espalhado em volta do centro.
    const lp = R.lastPlay(s);
    s.pile.forEach((pl, i) => {
      const last = i === s.pile.length - 1;
      const k = Math.min(1, (t - (this.dealt[i] || 0)) / 260);
      const a = i * 2.4;
      const rr = last ? 0 : 10 + (i % 3) * 4;
      const x = C - MW / 2 + Math.cos(a) * rr * 1.6;
      const y = 92 + Math.sin(a) * rr * 0.6 + (1 - k) ** 2 * 50;
      const col = TEAM[s.players[pl.pid].color]?.base || PAL.gold;
      for (let c = 0; c < pl.n; c++) {
        drawMCard(g, x + c * 3 - (pl.n - 1) * 1.5, y - c * 2, 0, { back: true, glow: last && c === pl.n - 1 ? col : null });
      }
    });
    if (!s.pile.length) {
      const txt = s.phase === 'over' ? 'Fim de jogo' : 'Mesa vazia';
      drawText(g, txt, Math.round(C - textWidth(txt) / 2), 108, 'rgba(255,255,255,.75)', null);
    }
    if (lp) {
      const p = s.players[lp.pid];
      const col = TEAM[p.color]?.base || PAL.gold;
      pill(g, C, 158, `${p.name}: "${R.claimText(lp.n, s.mesa)}"`, { size: 10, fill: col, stroke: null });
    }
    const info = `Rodada ${s.round}`;
    drawText(g, info, Math.round(C - textWidth(info, 0.8) / 2), 176, 'rgba(255,255,255,.8)', null, 0.8);
  }

  /** Duelo: cartas reveladas, veredito e a bomba de quem perdeu. */
  drawDuel(g, s, age, result) {
    const d = s.duel;
    const n = d.cards.length;
    const accused = s.players[d.accused];
    const title = `${accused.name} disse "${R.claimText(n, d.mesa)}"`;
    drawText(g, title, Math.round(C - textWidth(title, 0.8) / 2), 22, '#ffffff', null, 0.8, 700);
    const gap = 4;
    const x0 = C - (n * MW + (n - 1) * gap) / 2;
    d.cards.forEach((id, i) => {
      // As cartas viram uma a uma.
      const flip = s.phase === 'cut' ? Math.min(1, Math.max(0, (age - i * 220) / 260)) : 1;
      const ok = R.isTrue(id, d.mesa);
      drawMCard(g, x0 + i * (MW + gap), 36, id, { back: flip < 0.5, mark: flip >= 1 ? (ok ? 'ok' : 'bad') : null });
    });
    const shown = s.phase !== 'cut' || age > n * 220 + 200;
    if (shown) pill(g, C, 98, d.lie ? 'MENTIRA!' : 'VERDADE!', { size: 13, fill: d.lie ? '#e0403a' : '#1f9d63', stroke: null });

    const loser = s.players[d.loser];
    const bx = C - 34; const by = 124; const bw = 68; const bh = 34;
    if (!result) {
      drawBomb(g, bx, by, bw, bh, { cut: loser.cut });
      const txt = `${loser.name} corta um fio`;
      if (shown) drawText(g, txt, Math.round(C - textWidth(txt, 0.8) / 2), 166, '#ffffff', null, 0.8, 700);
      return;
    }
    if (d.boom) {
      const k = Math.min(1, age / 350);
      drawBomb(g, bx, by, bw, bh, { cut: loser.cut, lethal: d.wire, hot: d.wire, boom: true });
      drawBlast(g, C, by + bh / 2, 44, k);
      pill(g, C, by + bh / 2, 'BUM!', { size: 15, fill: '#2f3d36', stroke: null });
      const txt = `${loser.name} está fora`;
      drawText(g, txt, Math.round(C - textWidth(txt, 0.8) / 2), 172, '#ffffff', null, 0.8, 700);
    } else {
      drawBomb(g, bx, by, bw, bh, { cut: loser.cut, hot: d.wire });
      const txt = `Fio ${d.wire + 1}: seguro! Nova rodada`;
      drawText(g, txt, Math.round(C - textWidth(txt, 0.8) / 2), 166, '#ffffff', null, 0.8, 700);
    }
  }
}

/** Fundo: mesa redonda verde. */
function background(scale) {
  return layer('mentiras-table', SIZE, SIZE, scale, (g) => tableRound(g, C, C, 98, ['#8fe3bd', '#36b97f', '#279c69']));
}
