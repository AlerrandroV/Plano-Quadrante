// Interface de Damas: tabuleiro preto e branco em pixel art, mesma
// "mesa" dos outros jogos (ui/table.js).
import { h } from '../../ui/dom.js';
import { PAL, drawDisc, makeCanvas, layer, tableRect, roundRect, circle, softShadow, DISC_SIZE } from '../../ui/gfx.js';
import {
  tableLayout, fitTable, setTurnColor, playerPanel, spectatorPanel, btn, logBar,
} from '../../ui/table.js';
import * as D from './rules.js';
import { ask } from '../../ui/modal.js';
import { sfx } from '../../ui/sound.js';

const M = 14; // tabuleiro de 316 unidades
const BW = 8 * 36 + 2 * M;
// Casas: 8x8 (36 unidades) ou 10x10 (internacional, 28,8): o tabuleiro tem
// sempre o mesmo tamanho; casas e pedras se ajustam.
let NN = 8;
let CELL = 36;
function setSize(n) { NN = n; CELL = (BW - 2 * M) / n; }
/** Pedra na casa com o canto em (x, y): escalada ao tamanho da casa. */
function discAt(g, x, y, color, opts) {
  const k = CELL / 36;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  drawDisc(g, 4, 4, color, opts);
  g.restore();
}
const LIGHT = '#e8e8ee';
const DARK = '#25262f';
const SEG_MS = 190;
const DEBUG = new URLSearchParams(location.search).has('debug');

const ui = { board: null, sel: null, key: '', last: null };

export const RULES = {
  title: 'Damas',
  items: [
    'BRASILEIRA (padrão): tabuleiro 8x8; joga-se só nas casas escuras. As brancas começam.',
    'A pedra anda uma casa na diagonal, para frente. Para capturar, salta por cima da peça adversária, para frente ou para trás.',
    'Captura é obrigatória. Se houver mais de um jeito, é obrigatório o que captura MAIS peças (lei da maioria).',
    'Numa captura em sequência, toque em cada casa onde a peça vai pousando.',
    'A pedra que TERMINA o lance na última fileira vira dama. A dama anda e captura em qualquer distância na diagonal.',
    'Perde quem fica sem peças ou sem lances. 20 lances seguidos de cada lado só com damas, sem captura, é empate.',
    'INTERNACIONAL: igual, mas num tabuleiro 10x10 com 20 pedras de cada lado.',
    'AMERICANA (checkers): pedra só captura para frente; dama anda e captura só uma casa; captura livre (sem lei da maioria).',
    'RUSSA: captura livre (sem lei da maioria); a pedra que chega à última fileira no meio de uma captura vira dama na hora e continua capturando.',
    'ESPANHOLA/PORTUGUESA: pedra só captura para frente; dama voadora; lei da maioria.',
  ],
};

// ================================================================ render
export function render(root, state, ctx) {
  ui.last = { root, state, ctx };
  setSize(D.size(state));
  if (DEBUG) window.__pq = { state, ctx, cellCenter };
  const key = `${state.moveSeq}:${state.turn}:${state.phase}`;
  if (key !== ui.key) { ui.key = key; ui.sel = null; }

  const meIdx = state.players.findIndex((p) => p.id === ctx.me);
  const current = state.players[D.sideIndex(state, state.turn)];
  const myTurn = state.phase === 'play' && current.id === ctx.me;
  // Quem joga de pretas vê o tabuleiro girado (as próprias peças embaixo).
  const flip = !ctx.shared && meIdx >= 0 && state.players[meIdx].side === 'b';

  if (!ui.board) ui.board = new Board();
  const board = ui.board;
  const legal = myTurn ? D.legalMoves(state) : [];
  autoSelect(legal);
  board.update(state, flip, myTurn ? marksFor(state, legal) : [], (i) => onTap(state, ctx, legal, i));
  if (state.last) board.animate(state.last);
  playSounds(state, ctx);

  setTurnColor(current.color);
  const controls = controlsPanel(state, ctx, { myTurn, legal, meIdx });
  const panelOf = (i, extra = {}) => damasPanel(state, i, extra);
  const white = D.sideIndex(state, 'w');
  const black = D.sideIndex(state, 'b');

  let sideA;
  let sideB;
  if (ctx.shared) {
    // Os controles ficam no painel de quem está na vez; uma proposta de
    // empate aparece no painel de quem precisa responder.
    const cur = state.drawOffer != null ? 1 - state.drawOffer : D.sideIndex(state, state.turn);
    sideA = [panelOf(black, { flipped: true, controls: cur === black ? controls : null })];
    sideB = [panelOf(white, { controls: cur === white ? controls : null })];
  } else if (meIdx >= 0) {
    sideA = [panelOf(1 - meIdx)];
    sideB = [panelOf(meIdx, { controls, me: true, bare: true })];
  } else {
    sideA = [panelOf(flip ? white : black)];
    sideB = [panelOf(flip ? black : white), spectatorPanel(controls)];
  }

  const layout = tableLayout({ shared: ctx.shared, sideA, sideB, center: board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(layout);
  fitTable(layout, board.canvas, BW, board);
}

// Efeitos sonoros: tocam quando algo NOVO acontece no estado.
function playSounds(state, ctx) {
  const snd = ui.snd || (ui.snd = { seq: state.moveSeq, phase: state.phase, ready: false });
  if (!snd.ready || state.moveSeq < snd.seq) { Object.assign(snd, { seq: state.moveSeq, phase: state.phase, ready: true }); return; }
  if (state.moveSeq > snd.seq && state.last) {
    const l = state.last;
    const steps = l.path.length;
    // Um "toc" por pouso; captura no último salto; coroa se virou dama.
    for (let i = 0; i < steps; i++) setTimeout(() => sfx(l.captures.length ? 'capture' : 'move'), i * 190 + 120);
    const to = l.path[steps - 1];
    if (!l.king && state.board[to]?.k) setTimeout(() => sfx('king'), steps * 190 + 200);
    snd.seq = state.moveSeq;
  }
  if (state.phase !== snd.phase) {
    if (state.phase === 'over') {
      const me = state.players.findIndex((p) => p.id === ctx.me);
      const won = state.winner != null && (ctx.shared || state.winner === me);
      setTimeout(() => sfx(state.winner == null ? 'pass' : won ? 'win' : 'lose'), 600);
    }
    snd.phase = state.phase;
  }
}

function rerender() {
  if (ui.last?.root.isConnected) render(ui.last.root, ui.last.state, ui.last.ctx);
}

// Se só uma peça pode jogar e é captura, já deixa selecionada.
function autoSelect(legal) {
  if (ui.sel || !legal.length || !legal[0].captures.length) return;
  const froms = new Set(legal.map((m) => m.from));
  if (froms.size === 1) ui.sel = { from: legal[0].from, path: [] };
}

function candidates(legal) {
  if (!ui.sel) return [];
  const { from, path } = ui.sel;
  return legal.filter((m) => m.from === from && path.every((x, i) => m.path[i] === x));
}

function marksFor(state, legal) {
  const marks = [];
  if (ui.sel) {
    const cands = candidates(legal);
    const at = ui.sel.path.length ? ui.sel.path[ui.sel.path.length - 1] : ui.sel.from;
    marks.push({ i: at, kind: 'selected' });
    const next = new Set(cands.map((m) => m.path[ui.sel.path.length]).filter((x) => x != null));
    for (const i of next) marks.push({ i, kind: 'target' });
    // Peças que já serão capturadas no caminho escolhido.
    const n = ui.sel.path.length;
    if (cands[0]) for (const c of cands[0].captures.slice(0, n)) marks.push({ i: c, kind: 'capture' });
  } else {
    for (const f of new Set(legal.map((m) => m.from))) marks.push({ i: f, kind: 'movable' });
  }
  return marks;
}

function onTap(state, ctx, legal, i) {
  if (!legal.length) return;
  if (ui.sel) {
    const cands = candidates(legal);
    const step = ui.sel.path.length;
    if (cands.some((m) => m.path[step] === i)) {
      ui.sel = { from: ui.sel.from, path: [...ui.sel.path, i] };
      const done = candidates(legal).filter((m) => m.path.length === ui.sel.path.length);
      if (done.length) {
        const mv = done[0];
        ui.sel = null;
        return ctx.send({ type: 'move', from: mv.from, path: mv.path });
      }
      return rerender();
    }
  }
  const p = state.board[i];
  if (p && p.s === state.turn && legal.some((m) => m.from === i)) {
    ui.sel = { from: i, path: [] };
  } else {
    ui.sel = null;
  }
  rerender();
}

// ================================================================ painéis
function damasPanel(state, i, { controls = null, flipped = false, me = false, bare = false } = {}) {
  const p = state.players[i];
  const mine = D.count(state, p.side);
  const theirs = D.count(state, p.side === 'w' ? 'b' : 'w');
  const tags = [{ text: p.side === 'w' ? 'BRANCAS' : 'PRETAS', kind: 'side' }];
  if (state.phase === 'over' && state.winner === i) tags.push({ text: 'VENCEU', kind: 'win' });
  return playerPanel({
    color: p.color, name: p.name, me, flipped, controls, tags, bare,
    turn: state.phase === 'play' && state.turn === p.side,
    icon: discIcon(p.color),
    stats: [
      { icon: 'pedra', label: 'Pedras', value: mine.men },
      { icon: 'dama', label: 'Damas', value: mine.kings },
      { icon: 'cativeiro', label: 'Peças capturadas', value: (D.rulesOf(state).rows * D.size(state)) / 2 - theirs.total },
    ],
  });
}

function discIcon(color) {
  const c = makeCanvas(DISC_SIZE, DISC_SIZE, 'pq-disc-icon');
  drawDisc(c.getContext('2d'), 0, 0, color);
  return c;
}

function controlsPanel(state, ctx, { myTurn, legal, meIdx }) {
  const send = (a) => ctx.send(a);
  const current = state.players[D.sideIndex(state, state.turn)];
  let title = '';
  let body = '';
  const buttons = [];
  const playing = meIdx >= 0;

  if (state.phase === 'over') {
    const w = state.winner != null ? state.players[state.winner] : null;
    title = w ? `${w.name} venceu!` : 'Empate!';
    body = `Fim: ${state.endReason}.`;
    if (playing || ctx.shared) buttons.push(btn('Jogar de novo', () => send({ type: 'restart' }), 'primary'));
  } else if (state.drawOffer != null && ctx.bots?.has(state.players[1 - state.drawOffer].id)) {
    title = 'Empate?';
    body = `${state.players[1 - state.drawOffer].name} está pensando…`;
  } else if (state.drawOffer != null && (ctx.shared || (playing && state.drawOffer !== meIdx))) {
    const who = state.players[state.drawOffer];
    // Na mesma tela, quem responde é o outro jogador (não quem está na vez).
    const as = state.players[1 - state.drawOffer].id;
    title = 'Empate?';
    body = `${who.name} propôs empate.`;
    buttons.push(btn('Aceitar', () => ctx.send({ type: 'answer-draw', accept: true }, as), 'primary'));
    buttons.push(btn('Recusar', () => ctx.send({ type: 'answer-draw', accept: false }, as)));
  } else if (myTurn) {
    const caps = legal[0]?.captures.length || 0;
    title = caps ? `Captura obrigatória! (${caps})` : 'Sua vez';
    body = ui.sel ? 'Toque na casa marcada.' : 'Toque numa peça com seta.';
    if (ui.sel && legal.some((m) => m.from !== ui.sel.from || ui.sel.path.length)) {
      buttons.push(btn('Cancelar', () => { ui.sel = null; rerender(); }));
    }
  } else {
    title = `Vez de ${current.name}`;
    body = state.drawOffer === meIdx ? 'Empate proposto. Aguardando resposta…'
      : current.side === 'w' ? 'Brancas jogando…' : 'Pretas jogando…';
  }

  if (state.phase === 'play' && playing && state.drawOffer == null) {
    buttons.push(btn('Empate', async () => { if (await ask('Propor empate?')) send({ type: 'offer-draw' }); }, 'small'));
    buttons.push(btn('Desistir', async () => { if (await ask('Desistir da partida?')) send({ type: 'resign' }); }, 'small'));
  }

  return h('div', { class: 'pq-controls' }, h('div', { class: 'pq-ctl-inner' },
    h('div', { class: 'pq-message' },
      h('strong', { class: 'pq-title' }, title),
      body ? h('p', {}, body) : null,
      buttons.length ? h('div', { class: 'pq-buttons' }, buttons) : null)));
}

// ============================================================ tabuleiro
function cellCenter(i, flip) {
  const { x, y } = cellXY(i, flip);
  return [x + CELL / 2, y + CELL / 2];
}
function cellXY(i, flip) {
  const r = D.rowOf(i, NN);
  const c = D.colOf(i, NN);
  const dr = flip ? r : NN - 1 - r;
  const dc = flip ? NN - 1 - c : c;
  return { x: M + dc * CELL, y: M + dr * CELL };
}

class Board {
  constructor() {
    this.canvas = makeCanvas(BW, BW, 'pq-board');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Tabuleiro de damas 8 por 8');
    this.g = this.canvas.getContext('2d');
    this.state = null;
    this.flip = false;
    this.marks = [];
    this.onTap = null;
    this.anim = null;
    this.seen = -1;
    this.running = false;
    this.canvas.addEventListener('pointerup', (e) => this.tap(e));
  }

  update(state, flip, marks, onTap) {
    if (state.moveSeq < this.seen) this.seen = -1; // partida nova
    if (this.seen < 0) this.seen = state.last?.seq ?? 0;
    this.state = state;
    this.flip = flip;
    this.marks = marks;
    this.onTap = onTap;
    this.loop();
  }

  animate(last) {
    if (last.seq <= this.seen) return;
    this.seen = last.seq;
    this.anim = { ...last, start: performance.now() };
  }

  tap(e) {
    if (!this.onTap || this.anim) return;
    const r = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * BW;
    const y = ((e.clientY - r.top) / r.height) * BW;
    let dc = Math.floor((x - M) / CELL);
    let dr = Math.floor((y - M) / CELL);
    if (dc < 0 || dc >= NN || dr < 0 || dr >= NN) return;
    const row = this.flip ? dr : NN - 1 - dr;
    const col = this.flip ? NN - 1 - dc : dc;
    this.onTap(D.sq(row, col, NN));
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

  /** Tabuleiro (casas e moldura) desenhado uma vez para cada orientação e escala. */
  background() {
    return layer(`damas-${NN}-${this.flip ? 'f' : 'n'}`, BW, BW, this.canvas._scale, (g) => {
      const span = NN * CELL;
      // Moldura de madeira escura com cantos arredondados.
      tableRect(g, M - 9, M - 9, span + 18, span + 18, ['#cbbcff', '#9b86ff', '#9b86ff'], 9, 8);
      for (let i = 0; i < NN * NN; i++) {
        const { x, y } = cellXY(i, this.flip);
        const dark = D.isDark(i, NN);
        g.fillStyle = dark ? '#c9bdfc' : '#ffffff';
        g.fillRect(x, y, CELL, CELL);
      }
    });
  }

  draw(t) {
    const g = this.g;
    const s = this.state;
    if (!s) return;
    g.clearRect(0, 0, BW, BW);
    g.drawImage(this.background(), 0, 0, BW, BW);

    const team = (side) => s.players[D.sideIndex(s, side)].color;
    let anim = this.anim;
    let k = 0;
    const steps = anim ? anim.path.length : 0;
    if (anim) {
      k = (t - anim.start) / (SEG_MS * steps);
      if (k >= 1.25) { this.anim = null; anim = null; }
    }

    // Último lance: cantinhos dourados discretos na origem e no destino.
    if (s.last && !anim) {
      for (const i of [s.last.from, s.last.path[s.last.path.length - 1]]) {
        const { x, y } = cellXY(i, this.flip);
        g.save();
        roundRect(g, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 4);
        g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,111,165,.85)'; g.stroke();
        g.restore();
      }
    }

    const dest = anim ? anim.path[anim.path.length - 1] : null;
    for (let i = 0; i < NN * NN; i++) {
      const p = s.board[i];
      if (!p || (anim && i === dest && k < 1)) continue;
      const { x, y } = cellXY(i, this.flip);
      discAt(g, x, y, team(p.s), { king: p.k });
    }

    if (anim && k < 1) {
      // Peças capturadas somem aos poucos, na ordem dos saltos.
      const victim = team(anim.side === 'w' ? 'b' : 'w');
      anim.captures.forEach((c, n) => {
        if (k * steps < n + 0.6) {
          const { x, y } = cellXY(c, this.flip);
          discAt(g, x, y, victim, { ghost: k * steps > n });
        }
      });
      // Peça saltando de casa em casa (sombra encolhe enquanto ela sobe).
      const seg = Math.min(steps - 1, Math.floor(k * steps));
      const f = k * steps - seg;
      const a = cellXY(seg === 0 ? anim.from : anim.path[seg - 1], this.flip);
      const b = cellXY(anim.path[seg], this.flip);
      const x = a.x + (b.x - a.x) * f;
      const y = a.y + (b.y - a.y) * f;
      const lift = Math.sin(Math.PI * f) * 12;
      softShadow(g, x + 18, y + 22, 12 - lift / 3, 9 - lift / 4, 0.35);
      discAt(g, x, y - lift, team(anim.side), { king: anim.king });
    }

    if (!anim) for (const m of this.marks) this.mark(m, t);
  }

  mark(m, t) {
    const g = this.g;
    const { x, y } = cellXY(m.i, this.flip);
    const cx = x + CELL / 2;
    const cy = y + CELL / 2;
    if (m.kind === 'movable') {
      // Setinha balançando em cima das pedras que podem jogar.
      const top = y - 4 + Math.sin(t / 160) * 2;
      g.save();
      g.beginPath(); g.moveTo(cx - 5.5, top); g.lineTo(cx + 5.5, top); g.lineTo(cx, top + 6.5); g.closePath();
      g.fillStyle = PAL.cyan;
      g.fill();
      g.lineWidth = 0.8; g.strokeStyle = PAL.ink; g.lineJoin = 'round'; g.stroke();
      g.restore();
      return;
    }
    const color = { target: PAL.gold, capture: PAL.danger, selected: PAL.cyan }[m.kind];
    const pulse = 0.55 + 0.45 * Math.sin(t / 180);
    g.save();
    roundRect(g, x + 2, y + 2, CELL - 4, CELL - 4, 6);
    g.lineWidth = 2.2;
    g.strokeStyle = color;
    g.globalAlpha = 0.6 + 0.4 * pulse;
    g.stroke();
    if (m.kind === 'target' && !this.state.board[m.i]) {
      g.globalAlpha = 0.85;
      circle(g, cx, cy, 4 + pulse); g.fillStyle = color; g.fill();
    }
    g.restore();
  }
}
