// Interface do Xadrez: tabuleiro 8x8 vetorial na mesma "mesa" dos outros
// jogos (ui/table.js). Toque numa peça e depois na casa de destino.
import { h } from '../../ui/dom.js';
import { PAL, makeCanvas, layer, tableRect, roundRect, circle, softShadow, FONT } from '../../ui/gfx.js';
import {
  tableLayout, fitTable, setTurnColor, playerPanel, spectatorPanel, btn, logBar,
} from '../../ui/table.js';
import * as X from './rules.js';
import { drawPiece, PIECE_SIZE } from './pieces.js';
import { ask, showModal } from '../../ui/modal.js';
import { sfx } from '../../ui/sound.js';

const M = 14;
const CELL = 36;
const BW = 8 * CELL + 2 * M; // 316, igual ao tabuleiro de damas
const MOVE_MS = 260;
const DEBUG = new URLSearchParams(location.search).has('debug');
const LIGHT = '#ffffff';
const DARK = '#b5dfc4';

const ui = { board: null, sel: null, key: '', last: null };

export const RULES = {
  title: 'Xadrez',
  items: [
    'Tabuleiro 8x8 com a casa branca no canto direito. As brancas começam; depois, um lance de cada vez.',
    'REI anda uma casa em qualquer direção. DAMA anda quantas casas quiser em linha reta ou diagonal. TORRE, em linha reta. BISPO, na diagonal. CAVALO anda em "L" e pode pular peças.',
    'PEÃO anda uma casa para frente (duas no primeiro lance) e captura na diagonal. Ao chegar à última fileira, vira Dama, Torre, Bispo ou Cavalo, à escolha.',
    'EN PASSANT: se um peão avança duas casas e para ao lado de um peão adversário, este pode capturá-lo como se tivesse avançado só uma — apenas no lance seguinte.',
    'ROQUE: o rei anda duas casas em direção a uma torre, e a torre pula para o outro lado dele. Só vale se nenhum dos dois mexeu, não há peças entre eles, e o rei não está em xeque nem passa por casa atacada.',
    'XEQUE: o rei está atacado; é obrigatório sair do xeque. Não vale fazer um lance que deixe o próprio rei atacado.',
    'XEQUE-MATE: o rei está em xeque e não há como escapar — fim de jogo. AFOGAMENTO: não há lances, mas o rei não está em xeque — empate.',
    'Também é empate: a mesma posição três vezes, 50 lances de cada lado sem captura nem lance de peão, peças que não dão mate (ex.: rei contra rei e bispo) ou acordo entre os jogadores.',
    'Como jogar: toque numa peça sua; os pontos mostram para onde ela pode ir. Toque no destino.',
  ],
};

// ================================================================ render
export function render(root, state, ctx) {
  ui.last = { root, state, ctx };
  if (DEBUG) window.__pq = { state, ctx, cellCenter };
  const key = `${state.moveSeq}:${state.turn}:${state.phase}`;
  if (key !== ui.key) { ui.key = key; ui.sel = null; }

  const meIdx = state.players.findIndex((p) => p.id === ctx.me);
  const current = state.players[X.sideIndex(state, state.turn)];
  const myTurn = state.phase === 'play' && current.id === ctx.me && state.drawOffer == null;
  // Quem joga de pretas vê o tabuleiro girado (as próprias peças embaixo).
  const flip = !ctx.shared && meIdx >= 0 && state.players[meIdx].side === 'b';

  if (!ui.board) ui.board = new Board();
  const board = ui.board;
  const legal = myTurn ? X.legalMoves(state) : [];
  board.update(state, flip, myTurn ? marksFor(state, legal) : [], (i) => onTap(state, ctx, legal, i), !!ctx.shared);
  if (state.last) board.animate(state.last);
  playSounds(state, ctx);

  setTurnColor(current.color);
  const controls = controlsPanel(state, ctx, { myTurn, meIdx });
  const panelOf = (i, extra = {}) => chessPanel(state, i, extra);
  const white = X.sideIndex(state, 'w');
  const black = X.sideIndex(state, 'b');

  let sideA;
  let sideB;
  if (ctx.shared) {
    const cur = state.drawOffer != null ? 1 - state.drawOffer : X.sideIndex(state, state.turn);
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

function playSounds(state, ctx) {
  const snd = ui.snd || (ui.snd = { seq: state.moveSeq, phase: state.phase, ready: false });
  if (!snd.ready || state.moveSeq < snd.seq) { Object.assign(snd, { seq: state.moveSeq, phase: state.phase, ready: true }); return; }
  if (state.moveSeq > snd.seq && state.last) {
    const l = state.last;
    setTimeout(() => sfx(l.capture ? 'capture' : 'move'), MOVE_MS - 40);
    if (l.promo || l.castle) setTimeout(() => sfx('king'), MOVE_MS + 160);
    else if (state.check && state.phase === 'play') setTimeout(() => sfx('select'), MOVE_MS + 140);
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

function marksFor(state, legal) {
  const marks = [];
  if (ui.sel != null) {
    marks.push({ i: ui.sel, kind: 'selected' });
    const seen = new Set();
    for (const m of legal) {
      if (m.from !== ui.sel || seen.has(m.to)) continue;
      seen.add(m.to);
      marks.push({ i: m.to, kind: m.capture ? 'capture' : 'target' });
    }
  }
  return marks;
}

function onTap(state, ctx, legal, i) {
  if (!legal.length) return;
  if (ui.sel != null) {
    const moves = legal.filter((m) => m.from === ui.sel && m.to === i);
    if (moves.length) {
      const from = ui.sel;
      ui.sel = null;
      if (moves.some((m) => m.promo)) {
        choosePromotion(state, (promo) => { if (promo) ctx.send({ type: 'move', from, to: i, promo }); else rerender(); });
        return;
      }
      ctx.send({ type: 'move', from, to: i });
      return;
    }
  }
  const p = state.board[i];
  ui.sel = p && X.sideOf(p) === state.turn && legal.some((m) => m.from === i) ? i : null;
  if (ui.sel != null) sfx('click');
  rerender();
}

/** Janela com as quatro peças para a promoção. */
function choosePromotion(state, done) {
  const color = state.players[X.sideIndex(state, state.turn)].color;
  let chosen = false;
  const choice = (t) => {
    const c = makeCanvas(PIECE_SIZE, PIECE_SIZE, 'pq-promo-piece');
    drawPiece(c.getContext('2d'), 0, 0, t, color, { shadow: false });
    return h('button', {
      class: 'px-btn pq-promo', 'aria-label': X.PIECE_NAME[t],
      onclick: () => { chosen = true; modal.close(); done(t); },
    }, c, h('span', {}, X.PIECE_NAME[t]));
  };
  const modal = showModal({
    title: 'Promover o peão a…',
    content: [h('div', { class: 'pq-promo-row' }, ['q', 'r', 'b', 'n'].map(choice))],
    onClose: () => { if (!chosen) done(null); },
  });
}

// ================================================================ painéis
function material(state, side) {
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let v = 0;
  for (const p of state.board) if (p && X.sideOf(p) === side) v += V[X.typeOf(p)];
  return v;
}

function chessPanel(state, i, { controls = null, flipped = false, me = false, bare = false } = {}) {
  const p = state.players[i];
  const opp = p.side === 'w' ? 'b' : 'w';
  const tags = [{ text: p.side === 'w' ? 'BRANCAS' : 'PRETAS', kind: 'side' }];
  const lead = material(state, p.side) - material(state, opp);
  if (lead > 0) tags.push({ text: `+${lead}`, kind: 'lead' });
  if (state.phase === 'play' && state.check && state.turn === p.side) tags.push({ text: 'XEQUE', kind: 'alert' });
  if (state.phase === 'over' && state.winner === i) tags.push({ text: 'VENCEU', kind: 'win' });
  const caps = X.captured(state, opp);
  const total = Object.values(caps).reduce((a, b) => a + b, 0);
  return playerPanel({
    color: p.color, name: p.name, me, flipped, controls, tags, bare,
    turn: state.phase === 'play' && state.turn === p.side,
    icon: pieceIcon(p.color),
    stats: [{ icon: 'cativeiro', label: 'Peças capturadas', value: total }],
  });
}

function pieceIcon(color) {
  const c = makeCanvas(PIECE_SIZE, PIECE_SIZE, 'pq-disc-icon');
  drawPiece(c.getContext('2d'), 0, 1, 'n', color, { shadow: false });
  return c;
}

function controlsPanel(state, ctx, { myTurn, meIdx }) {
  const send = (a) => ctx.send(a);
  const current = state.players[X.sideIndex(state, state.turn)];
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
    const as = state.players[1 - state.drawOffer].id;
    title = 'Empate?';
    body = `${who.name} propôs empate.`;
    buttons.push(btn('Aceitar', () => ctx.send({ type: 'answer-draw', accept: true }, as), 'primary'));
    buttons.push(btn('Recusar', () => ctx.send({ type: 'answer-draw', accept: false }, as)));
  } else if (myTurn) {
    title = state.check ? 'Xeque! Proteja o rei.' : 'Sua vez';
    body = ui.sel != null ? 'Toque numa casa marcada.' : 'Toque numa peça sua.';
    if (state.last) body = `Último lance: ${state.last.san}. ${body}`;
  } else {
    title = `Vez de ${current.name}`;
    body = state.drawOffer === meIdx ? 'Empate proposto. Aguardando resposta…'
      : `${current.side === 'w' ? 'Brancas' : 'Pretas'} jogando…${state.last ? ` Último lance: ${state.last.san}.` : ''}`;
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
  const r = X.rowOf(i);
  const c = X.colOf(i);
  const dr = flip ? r : 7 - r;
  const dc = flip ? 7 - c : c;
  return { x: M + dc * CELL, y: M + dr * CELL };
}

class Board {
  constructor() {
    this.canvas = makeCanvas(BW, BW, 'pq-board');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Tabuleiro de xadrez');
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

  update(state, flip, marks, onTap, shared = false) {
    this.shared = shared;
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
    const dc = Math.floor((x - M) / CELL);
    const dr = Math.floor((y - M) / CELL);
    if (dc < 0 || dc > 7 || dr < 0 || dr > 7) return;
    const row = this.flip ? dr : 7 - dr;
    const col = this.flip ? 7 - dc : dc;
    this.onTap(X.sq(row, col));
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

  /** Casas, moldura e coordenadas (uma vez por orientação e escala). */
  background() {
    return layer(`xadrez-${this.flip ? 'f' : 'n'}`, BW, BW, this.canvas._scale, (g) => {
      tableRect(g, M - 9, M - 9, 8 * CELL + 18, 8 * CELL + 18, ['#bfe6cf', '#5cc28f', '#5cc28f'], 9, 8);
      for (let i = 0; i < 64; i++) {
        const { x, y } = cellXY(i, this.flip);
        g.fillStyle = X.isLight(i) ? LIGHT : DARK;
        g.fillRect(x, y, CELL, CELL);
      }
      // Coordenadas nos cantos das casas da borda (como nos tabuleiros de clube).
      g.font = `600 6.5px ${FONT}`;
      for (let k = 0; k < 8; k++) {
        const fileSq = X.sq(this.flip ? 7 : 0, k); // fileira de baixo
        const { x: fx, y: fy } = cellXY(fileSq, this.flip);
        g.fillStyle = X.isLight(fileSq) ? '#5cc28f' : '#ffffff';
        g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText('abcdefgh'[k], fx + CELL - 2.5, fy + CELL - 2.5);
        const rankSq = X.sq(k, this.flip ? 7 : 0); // coluna da esquerda
        const { x: rx, y: ry } = cellXY(rankSq, this.flip);
        g.fillStyle = X.isLight(rankSq) ? '#5cc28f' : '#ffffff';
        g.textAlign = 'left'; g.textBaseline = 'top';
        g.fillText(String(k + 1), rx + 2.5, ry + 2.5);
      }
    });
  }

  draw(t) {
    const g = this.g;
    const s = this.state;
    if (!s) return;
    g.clearRect(0, 0, BW, BW);
    g.drawImage(this.background(), 0, 0, BW, BW);

    const team = (side) => s.players[X.sideIndex(s, side)].color;
    let anim = this.anim;
    let k = 0;
    if (anim) {
      k = (t - anim.start) / MOVE_MS;
      if (k >= 1.15) { this.anim = null; anim = null; }
    }

    // Último lance: origem e destino tingidos de amarelo-limão claro.
    if (s.last) {
      for (const i of [s.last.from, s.last.to]) {
        const { x, y } = cellXY(i, this.flip);
        g.fillStyle = 'rgba(255,232,90,.55)';
        g.fillRect(x, y, CELL, CELL);
      }
    }
    // Rei em xeque: brilho vermelho na casa.
    if (s.check || (s.phase === 'over' && s.endReason === 'xeque-mate')) {
      const kq = X.kingSquare(s.board, s.turn);
      if (kq >= 0) {
        const { x, y } = cellXY(kq, this.flip);
        g.save();
        roundRect(g, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 6);
        g.fillStyle = 'rgba(242,84,107,.35)'; g.fill();
        g.lineWidth = 2; g.strokeStyle = PAL.danger; g.stroke();
        g.restore();
      }
    }

    if (!anim) for (const m of this.marks) if (m.kind === 'selected') this.mark(m, t);

    // Peças que estão em movimento não são desenhadas no lugar final.
    const moving = new Set();
    let rookFrom = -1;
    let rookTo = -1;
    if (anim && k < 1) {
      moving.add(anim.to);
      if (anim.castle) {
        const home = X.sideOf(anim.piece) === 'w' ? 4 : 60;
        rookFrom = anim.castle === 'K' ? home + 3 : home - 4;
        rookTo = anim.castle === 'K' ? home + 1 : home - 1;
        moving.add(rookTo);
      }
    }
    // Mesma tela em pé (celular na mesa, um jogador de cada lado): as
    // peças pretas ficam viradas para quem está do outro lado.
    const facing = this.shared && !this.canvas.closest('.pq')?.classList.contains('landscape');
    const put = (x, y, type, side, opts) => {
      if (!(facing && side === 'b')) { drawPiece(g, x, y, type, team(side), opts); return; }
      g.save();
      g.translate(x + CELL / 2, y + CELL / 2);
      g.rotate(Math.PI);
      drawPiece(g, -CELL / 2, -CELL / 2 + 1, type, team(side), opts);
      g.restore();
    };
    for (let i = 0; i < 64; i++) {
      const p = s.board[i];
      if (!p || moving.has(i)) continue;
      const { x, y } = cellXY(i, this.flip);
      put(x, y, X.typeOf(p), X.sideOf(p));
    }

    if (anim && k < 1) {
      const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2; // suave
      const side = X.sideOf(anim.piece);
      // Peça capturada some enquanto a outra chega.
      if (anim.victim && k < 0.85) {
        const { x, y } = cellXY(anim.victimAt, this.flip);
        put(x, y, anim.victim, side === 'w' ? 'b' : 'w', { ghost: k > 0.4 });
      }
      const slide = (from, to, type) => {
        const a = cellXY(from, this.flip);
        const b = cellXY(to, this.flip);
        const x = a.x + (b.x - a.x) * e;
        const y = a.y + (b.y - a.y) * e;
        const lift = Math.sin(Math.PI * Math.min(1, k)) * 6;
        softShadow(g, x + 18.5, y + 31, 10, 2.4, 0.25);
        put(x, y - lift, type, side, { shadow: false });
      };
      if (rookFrom >= 0) slide(rookFrom, rookTo, 'r');
      slide(anim.from, anim.to, k < 0.9 ? X.typeOf(anim.piece) : (anim.promo || X.typeOf(anim.piece)));
    }

    if (!anim) for (const m of this.marks) if (m.kind !== 'selected') this.mark(m, t);
  }

  mark(m, t) {
    const g = this.g;
    const { x, y } = cellXY(m.i, this.flip);
    const cx = x + CELL / 2;
    const cy = y + CELL / 2;
    const pulse = 0.55 + 0.45 * Math.sin(t / 180);
    g.save();
    if (m.kind === 'selected') {
      g.fillStyle = 'rgba(20,184,166,.28)';
      g.fillRect(x, y, CELL, CELL);
      roundRect(g, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 5);
      g.lineWidth = 2.2; g.strokeStyle = PAL.cyan; g.stroke();
    } else if (m.kind === 'capture') {
      g.beginPath();
      g.arc(cx, cy, CELL / 2 - 2.5, 0, Math.PI * 2);
      g.lineWidth = 3; g.strokeStyle = PAL.gold; g.globalAlpha = 0.55 + 0.35 * pulse; g.stroke();
    } else {
      circle(g, cx, cy, 5 + pulse * 0.8);
      g.fillStyle = PAL.gold; g.globalAlpha = 0.7; g.fill();
    }
    g.restore();
  }
}
