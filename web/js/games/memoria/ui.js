// Interface do Jogo da memória: cartas que viram com animação, figuras em vetor.
import { PAL, TEAM, mix, roundRect, circle } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { CanvasBoard, soundTracker, messagePanel, seatPanels, sfx, clock } from '../kit.js';
import { ICONS } from './icons.js';
import * as R from './rules.js';

const TILE = 50;
const GAP = 6;
const FLIP_MS = 280;
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, dims: '', state: null, ctx: null, face: [], prev: [], flipAt: [], matchAt: new Map(), sounds: soundTracker(), seq: null };

export const RULES = {
  title: 'Jogo da memória',
  items: [
    'As cartas começam viradas para baixo. Cada figura aparece em duas cartas.',
    'Na sua vez, vire duas cartas. Se forem iguais, o par é seu e você joga de novo.',
    'Se forem diferentes, elas ficam à mostra até o próximo jogador virar uma carta. Preste atenção!',
    'Quando acabarem as cartas, vence quem tiver mais pares.',
    'Sozinho: ache todos os pares com o menor número de tentativas.',
  ],
};

export function pace(state) {
  const k = state.last?.kind;
  if (k === 'miss') return 1400;
  if (k === 'match') return 900;
  return 750;
}

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  ui.state = state;
  ui.ctx = ctx;
  const [cols, rows] = R.gridOf(state.pairs);
  const W = cols * TILE + (cols + 1) * GAP;
  const H = rows * TILE + (rows + 1) * GAP;
  const dims = `${cols}x${rows}`;
  if (!ui.board || ui.dims !== dims) {
    ui.board = new CanvasBoard(W, H, 'Cartas do jogo da memória', paint);
    ui.board.start();
    ui.dims = dims;
    ui.face = [];
  }
  track(state);
  const current = state.players[state.turn];
  const myTurn = state.phase === 'play' && current.id === ctx.me;
  ui.board.onTap = myTurn ? (x, y) => {
    const c = Math.floor((x - GAP / 2) / (TILE + GAP));
    const r = Math.floor((y - GAP / 2) / (TILE + GAP));
    if (c < 0 || c >= cols || r < 0 || r >= rows) return;
    const i = r * cols + c;
    const card = state.cards[i];
    if (card.owner != null || state.up.includes(i)) return;
    ctx.send({ type: 'flip', card: i });
  } : null;

  const over = state.phase === 'over';
  setTurnColor((over ? state.players.reduce((a, b) => (b.pairs > a.pairs ? b : a)) : current).color);
  const controls = controlsPanel(state, ctx, myTurn);
  const { sideA, sideB } = seatPanels(state, ctx, {
    active: over ? -1 : state.turn, controls,
    panel: (i, extra) => panelOf(state, i, extra),
  });
  const lay = tableLayout({ shared: ctx.shared, sideA, sideB, center: ui.board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, W, ui.board, { aspect: H / W, sides: state.players.length > 1 ? 2 : 1 });
}

function track(s) {
  const now = performance.now();
  const fresh = ui.seq == null || (s.seq || 0) < ui.seq || !ui.face.length;
  s.cards.forEach((c, i) => {
    const f = c.icon;
    if (fresh) { ui.face[i] = f; ui.prev[i] = f; ui.flipAt[i] = -1e9; return; }
    if (ui.face[i] !== f) { ui.prev[i] = ui.face[i]; ui.face[i] = f; ui.flipAt[i] = now; }
  });
  if (fresh) ui.matchAt.clear();
  ui.seq = s.seq || 0;
  ui.sounds(s, (last) => {
    if (last.kind === 'flip') sfx('card');
    else if (last.kind === 'match') {
      sfx('card');
      for (const i of last.cards) ui.matchAt.set(i, now + 120);
      setTimeout(() => sfx(s.phase === 'over' ? 'win' : 'points'), 220);
    } else if (last.kind === 'miss') { sfx('card'); setTimeout(() => sfx('pass'), 300); }
  });
}

function panelOf(state, i, extra) {
  const p = state.players[i];
  const tags = [];
  const solo = state.players.length === 1;
  if (state.phase === 'over' && !solo && R.outcome(state).winners.includes(p.id)) tags.push({ text: 'VENCEU', kind: 'win' });
  const stats = [{ icon: 'trofeu', label: 'Pares', value: p.pairs }];
  if (solo) stats.push({ icon: 'board', label: 'Tentativas', value: state.moves });
  return playerPanel({ color: p.color, name: p.name, tags, ...extra, turn: !solo && state.phase === 'play' && state.turn === i, stats });
}

function controlsPanel(state, ctx, myTurn) {
  const cur = state.players[state.turn];
  const solo = state.players.length === 1;
  const iPlay = ctx.shared || state.players.some((p) => p.id === ctx.me);
  if (state.phase === 'over') {
    const res = R.outcome(state);
    const names = state.players.filter((p) => res.winners.includes(p.id)).map((p) => p.name);
    const time = state.startedAt && state.endedAt ? clock(state.endedAt - state.startedAt) : '';
    return messagePanel({
      title: solo ? 'Todos os pares!' : names.length > 1 ? `Empate: ${names.join(' e ')}` : `${names[0]} venceu!`,
      body: solo ? `${state.moves} tentativas${time ? ` em ${time}` : ''}.` : `${Math.max(...state.players.map((p) => p.pairs))} pares.`,
      buttons: iPlay ? [btn('Jogar de novo', () => ctx.send({ type: 'restart' }), 'primary')] : [],
    });
  }
  if (!myTurn) return messagePanel({ title: `Vez de ${cur.name}`, body: state.up.length ? 'Virando a segunda carta…' : 'Escolhendo uma carta…' });
  return messagePanel({
    title: solo ? 'Ache os pares' : ctx.shared ? `Vez de ${cur.name}` : 'Sua vez',
    body: state.up.length ? 'Vire mais uma carta.' : 'Vire duas cartas.',
  });
}

// ---------------------------------------------------------------- pintura
function paintBack(g, x, y, w, h) {
  roundRect(g, x, y, w, h, 9); g.fillStyle = PAL.gold; g.fill();
  g.save();
  roundRect(g, x + 4, y + 4, w - 8, h - 8, 6); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2;
  for (let k = -h; k < w + h; k += 9) {
    g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k - h, y + h); g.stroke();
    g.beginPath(); g.moveTo(x + k - h, y); g.lineTo(x + k, y + h); g.stroke();
  }
  g.restore();
  circle(g, x + w / 2, y + h / 2, 8); g.fillStyle = '#ffffff'; g.fill();
  circle(g, x + w / 2, y + h / 2, 4); g.fillStyle = PAL.gold; g.fill();
}

function paintFace(g, x, y, w, h, icon, border, tint) {
  roundRect(g, x, y, w, h, 9); g.fillStyle = tint || '#ffffff'; g.fill();
  g.lineWidth = border ? 3 : 1.5; g.strokeStyle = border || '#c4e2d3'; g.stroke();
  if (icon == null || !ICONS[icon]) return;
  g.save(); g.translate(x + w / 2, y + h / 2); g.scale(1.25, 1.25);
  g.lineJoin = 'round';
  ICONS[icon](g);
  g.restore();
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  const [cols] = R.gridOf(s.pairs);
  const cur = TEAM[s.players[s.turn].color];
  s.cards.forEach((c, i) => {
    const x = GAP + (i % cols) * (TILE + GAP);
    const y = GAP + Math.floor(i / cols) * (TILE + GAP);
    const p = Math.min(1, (t - (ui.flipAt[i] ?? -1e9)) / FLIP_MS);
    const face = p < 0.5 ? ui.prev[i] : ui.face[i];
    const sx = Math.max(0.04, Math.abs(Math.cos(p * Math.PI)));
    const m = ui.matchAt.get(i);
    const pop = m != null && t > m && t - m < 360 ? 1 + Math.sin(((t - m) / 360) * Math.PI) * 0.12 : 1;
    g.save();
    g.translate(x + TILE / 2, y + TILE / 2);
    g.scale(sx * pop, pop);
    g.translate(-TILE / 2, -TILE / 2);
    if (face == null) paintBack(g, 0, 0, TILE, TILE);
    else {
      let border = null;
      let tint = null;
      if (c.owner != null) { const o = TEAM[s.players[c.owner].color]; border = o?.base; tint = mix(o?.light || '#ffffff', '#ffffff', 0.65); }
      else if (s.up.includes(i)) border = cur?.dark || PAL.ink;
      else if (s.shown.includes(i)) border = PAL.danger;
      paintFace(g, 0, 0, TILE, TILE, face, border, tint);
    }
    g.restore();
  });
}
