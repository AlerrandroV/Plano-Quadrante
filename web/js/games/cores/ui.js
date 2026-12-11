// Interface do Siga as Cores: bolhas coloridas em roda, cada uma com um
// símbolo e uma nota. A mesa toca a sequência; depois é a sua vez.
import { TEAM, FONT, mix, circle, roundRect } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { note } from '../../ui/sound.js';
import { PAD_COLORS } from '../arts-novos.js';
import { CanvasBoard, soundTracker, messagePanel, seatPanels, sfx } from '../kit.js';
import * as R from './rules.js';

const SIZE = 300;
const C = SIZE / 2;
const FREQ = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const GAP = 150;
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, state: null, ctx: null, play: null, flash: [], sounds: soundTracker(), seqSeen: null };

export const RULES = {
  title: 'Siga as Cores',
  items: [
    'A mesa acende uma sequência de cores, uma de cada vez, cada uma com o seu som. Observe!',
    'Depois, toque nas cores na mesma ordem. Acertou tudo? A sequência ganha mais uma cor no final.',
    'Cada cor tem um símbolo (círculo, triângulo, quadrado…), para quem confunde cores.',
    'Sozinho: vá o mais longe que conseguir. Chegou à meta (12 cores com 4, 9 com 6), venceu.',
    'Em grupo: cada um repete a sequência na sua vez e ela cresce a cada acerto. Errou, está fora; o próximo repete a mesma sequência. Vence quem sobrar.',
  ],
};

const stepMs = (len) => Math.max(260, 520 - len * 15);
/** Quanto dura a apresentação da sequência (ms). */
export const playMs = (len) => 650 + len * (stepMs(len) + GAP);

export function pace(state) {
  const k = state.last?.kind;
  if (k === 'round' || (k === 'wrong' && state.phase === 'input')) return playMs(state.sequence.length) + 350;
  return 480;
}

function layout(n) {
  const r = n === 6 ? 92 : 80;
  const pr = n === 6 ? 40 : 50;
  return [...Array(n).keys()].map((i) => {
    const a = -Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0) + (i * 2 * Math.PI) / n;
    return { x: C + Math.cos(a) * r, y: C + Math.sin(a) * r, r: pr };
  });
}

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  ui.state = state;
  ui.ctx = ctx;
  if (!ui.board) {
    ui.board = new CanvasBoard(SIZE, SIZE, 'Siga as Cores', paint);
    ui.board.start();
  }
  track(state, ctx);
  const current = state.players[state.turn];
  const myTurn = state.phase === 'input' && current.id === ctx.me;
  ui.board.onTap = myTurn ? (x, y) => {
    if (playing(performance.now())) return;
    const pads = layout(state.colors);
    const c = pads.findIndex((p) => Math.hypot(x - p.x, y - p.y) <= p.r + 4);
    if (c < 0) return;
    // Acende e toca na hora (sem esperar a volta do estado).
    ui.flash[c] = performance.now();
    note(FREQ[c], 260);
    ui.localPress = true;
    ctx.send({ type: 'press', c });
  } : null;

  const over = state.phase === 'over';
  setTurnColor((over && state.winner != null ? state.players[state.winner] : current).color);
  const controls = controlsPanel(state, ctx, myTurn);
  const { sideA, sideB } = seatPanels(state, ctx, {
    active: over ? -1 : state.turn, controls,
    panel: (i, extra) => panelOf(state, i, extra),
  });
  const lay = tableLayout({ shared: ctx.shared, sideA, sideB, center: ui.board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, SIZE, ui.board, { sides: state.players.length > 1 ? 2 : 1 });
}

const playing = (t) => ui.play && t < ui.play.end;

function startPlayback(s, delay = 0) {
  const now = performance.now() + delay;
  const step = stepMs(s.sequence.length);
  ui.play = { at: now + 500, step, seq: s.sequence.slice(), end: now + playMs(s.sequence.length), notes: [] };
  // As notas tocam por timer (o desenho acompanha pelo relógio).
  s.sequence.forEach((c, k) => {
    ui.play.notes.push(setTimeout(() => note(FREQ[c], step), now - performance.now() + 500 + k * (step + GAP)));
  });
}

function stopPlayback() {
  if (ui.play) ui.play.notes.forEach(clearTimeout);
  ui.play = null;
}

function track(s, ctx) {
  const fresh = ui.seqSeen == null || (s.seq || 0) < ui.seqSeen;
  ui.seqSeen = s.seq || 0;
  if (fresh) { stopPlayback(); if (s.phase === 'input') startPlayback(s, 300); }
  ui.sounds(s, (last) => {
    const now = performance.now();
    // Toque feito neste aparelho: já acendeu e tocou na hora.
    const mine = ui.localPress;
    ui.localPress = false;
    if (last.kind === 'press') {
      if (!mine) { ui.flash[last.c] = now; note(FREQ[last.c], 260); }
    } else if (last.kind === 'round') {
      if (!mine) { ui.flash[last.c] = now; note(FREQ[last.c], 260); }
      setTimeout(() => sfx('points'), 280);
      stopPlayback();
      startPlayback(s, 700);
    } else if (last.kind === 'wrong') {
      ui.wrong = { c: last.c, expected: last.expected, at: now };
      sfx('error');
      if (s.phase === 'over') setTimeout(() => sfx(R.outcome(s).winners.includes(ctx.me) || (ctx.shared && R.outcome(s).winners.length) ? 'win' : 'lose'), 500);
      else { stopPlayback(); startPlayback(s, 900); }
    }
  });
}

function panelOf(state, i, extra) {
  const p = state.players[i];
  const solo = state.players.length === 1;
  const tags = [];
  if (state.phase === 'over' && R.outcome(state).winners.includes(p.id)) tags.push({ text: 'VENCEU', kind: 'win' });
  else if (p.out) tags.push({ text: 'FORA', kind: '' });
  return playerPanel({
    color: p.color, name: p.name, tags, ...extra, out: p.out && state.phase !== 'over',
    turn: !solo && state.phase === 'input' && state.turn === i,
    stats: [{ icon: 'trofeu', label: 'Maior sequência', value: p.best }],
  });
}

function controlsPanel(state, ctx, myTurn) {
  const cur = state.players[state.turn];
  const solo = state.players.length === 1;
  const iPlay = ctx.shared || state.players.some((p) => p.id === ctx.me);
  if (state.phase === 'over') {
    const res = R.outcome(state);
    const p = state.players[0];
    return messagePanel({
      title: solo ? (res.winners.length ? 'Meta batida!' : 'Errou!') : `${state.players[state.winner].name} venceu!`,
      body: solo ? `Você chegou a ${p.best} ${p.best === 1 ? 'cor' : 'cores'} (meta: ${state.goal}).` : 'Foi quem sobrou.',
      buttons: iPlay ? [btn('Jogar de novo', () => ctx.send({ type: 'restart' }), 'primary')] : [],
    });
  }
  const len = state.sequence.length;
  if (!myTurn) return messagePanel({ title: `Vez de ${cur.name}`, body: `Sequência de ${len} ${len === 1 ? 'cor' : 'cores'}.` });
  return messagePanel({
    title: solo ? `${len} ${len === 1 ? 'cor' : 'cores'}` : ctx.shared ? `Vez de ${cur.name}` : 'Sua vez',
    body: 'Observe a sequência e repita tocando nas cores.',
  });
}

// ---------------------------------------------------------------- pintura
function symbol(g, k, x, y, r) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.beginPath();
  if (k === 0) g.arc(0, 0, r, 0, Math.PI * 2);
  else if (k === 1) { g.moveTo(0, -r * 1.1); g.lineTo(r, r * 0.8); g.lineTo(-r, r * 0.8); g.closePath(); }
  else if (k === 2) roundRect(g, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.25);
  else if (k === 3) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r * 1.1; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); }
  else if (k === 4) { g.moveTo(0, -r * 1.1); g.lineTo(r, 0); g.lineTo(0, r * 1.1); g.lineTo(-r, 0); g.closePath(); }
  else { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
  g.fill();
  g.restore();
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  const pads = layout(s.colors);
  // Fundo: mesa redonda escura.
  circle(g, C, C, C - 4); g.fillStyle = '#2f3d36'; g.fill();
  circle(g, C, C, C - 10); g.fillStyle = '#37473f'; g.fill();
  // Qual acende agora (apresentação ou toque).
  let lit = -1;
  const pl = ui.play;
  if (pl && t >= pl.at && t < pl.end) {
    const k = Math.floor((t - pl.at) / (pl.step + GAP));
    const within = (t - pl.at) % (pl.step + GAP);
    if (k < pl.seq.length && within < pl.step) lit = pl.seq[k];
  }
  const w = ui.wrong && t - ui.wrong.at < 1200 ? ui.wrong : null;
  pads.forEach((p, c) => {
    const col = PAD_COLORS[c];
    const f = ui.flash[c] != null ? Math.max(0, 1 - (t - ui.flash[c]) / 280) : 0;
    let on = c === lit ? 1 : f;
    if (w && c === w.expected) on = Math.max(on, 0.5 + 0.5 * Math.sin(t / 90));
    const r = p.r * (1 + on * 0.06);
    if (on > 0) {
      g.save(); g.globalAlpha = 0.5 * on;
      circle(g, p.x, p.y, r + 10); g.fillStyle = col; g.fill(); g.restore();
    }
    circle(g, p.x, p.y + 3, r); g.fillStyle = mix(col, '#000000', 0.35); g.fill();
    circle(g, p.x, p.y, r); g.fillStyle = on > 0 ? mix(col, '#ffffff', 0.35 * on) : mix(col, '#2f3d36', 0.35); g.fill();
    g.save(); g.globalAlpha = 0.3; circle(g, p.x - r * 0.3, p.y - r * 0.35, r * 0.35); g.fillStyle = '#ffffff'; g.fill(); g.restore();
    symbol(g, c, p.x, p.y, r * 0.3);
    if (w && c === w.c && w.c !== w.expected) {
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round';
      const d = r * 0.5;
      g.beginPath(); g.moveTo(p.x - d, p.y - d); g.lineTo(p.x + d, p.y + d); g.moveTo(p.x + d, p.y - d); g.lineTo(p.x - d, p.y + d); g.stroke();
    }
  });
  // Centro: tamanho da sequência e estado.
  circle(g, C, C, s.colors === 6 ? 40 : 34); g.fillStyle = '#22302a'; g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cur = s.players[s.turn];
  g.fillStyle = '#ffffff'; g.font = `700 24px ${FONT}`;
  g.fillText(String(s.phase === 'over' ? Math.max(...s.players.map((p) => p.best)) : s.sequence.length), C, C - 5);
  g.font = `700 9px ${FONT}`;
  const watching = pl && t < pl.end;
  g.fillStyle = watching ? '#f6b21a' : TEAM[cur.color]?.light || '#ffffff';
  g.fillText(s.phase === 'over' ? 'FIM' : watching ? 'OBSERVE' : cur.id === ui.ctx?.me ? 'SUA VEZ' : 'REPITA', C, C + 15);
}
