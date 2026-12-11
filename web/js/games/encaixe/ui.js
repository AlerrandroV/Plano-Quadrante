// Interface do Encaixe: poço 10 x 20 com blocos arredondados, próximas peças,
// sombra de onde a peça vai parar e botões grandes para o toque.
import { PAL, FONT, roundRect } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { ask } from '../../ui/modal.js';
import { BLOCK_COLORS, drawBlock } from '../arts-novos.js';
import { CanvasBoard, soundTracker, messagePanel, sfx } from '../kit.js';
import * as R from './rules.js';

const W = 300;
const H = 382;
const X0 = 8;
const Y0 = 8;
const CELL = 15;
const SIDE = 168;
const BTN_Y = 318;
const BTN_H = 56;
const BUTTONS = ['left', 'rotate', 'right', 'soft', 'drop'];
const REPEAT = new Set(['left', 'right', 'soft']);
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = {
  board: null, state: null, ctx: null, key: '', lay: null, lastTick: 0, sounds: soundTracker(),
  lastBoard: null, clearFx: null, lockFx: null, press: null, hold: null, keys: false,
};

export const RULES = {
  title: 'Encaixe',
  items: [
    'Blocos de quatro quadradinhos caem no poço. Mova e gire cada um para completar linhas de ponta a ponta.',
    'Linha completa some e dá pontos: 1 linha = 100, 2 = 300, 3 = 500, 4 de uma vez = 800 (vezes o nível).',
    'A cada 10 linhas o nível sobe e os blocos caem mais rápido. Descer o bloco de uma vez vale 2 pontos por casa.',
    'Botões: andar para os lados, girar, descer devagar e descer de uma vez. Segure para repetir.',
    'No computador: setas (cima gira), espaço desce de uma vez, P pausa.',
    'Acaba quando um bloco novo não cabe mais. Fazer 20 linhas conta como vitória no placar.',
  ],
};

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  if (!ui.board) {
    ui.board = new CanvasBoard(W, H, 'Poço do Encaixe', paint);
    ui.board.start();
    hookPointer(ui.board.canvas);
  }
  if (!ui.keys) { ui.keys = true; document.addEventListener('keydown', onKey); }
  track(state);
  ui.state = state;
  ui.ctx = ctx;
  const mine = state.players[0].id === ctx.me;
  ui.mine = mine;
  // A mesa só é refeita quando muda algo dos painéis (a queda é só no canvas).
  const key = `${state.phase}|${state.lines}|${state.level}|${mine}|${state.score}`;
  if (key === ui.key && ui.lay?.isConnected && root.contains(ui.lay)) return;
  ui.key = key;
  setTurnColor(state.players[0].color);
  const lay = tableLayout({
    shared: false, sideA: [], sideB: [panelOf(state, ctx, !mine)], center: ui.board.canvas,
    log: logBar([`Encaixe: começando no nível ${state.startLevel}.`], RULES),
  });
  root.replaceChildren(lay);
  ui.lay = lay;
  fitTable(lay, ui.board.canvas, W, ui.board, { aspect: H / W, sides: 1 });
}

function track(s) {
  const now = performance.now();
  if (ui.state && (s.seq || 0) < (ui.state.seq || 0)) { ui.clearFx = null; ui.lockFx = null; ui.lastBoard = null; }
  ui.sounds(s, (last) => {
    if (last.kind === 'shift') sfx('click');
    else if (last.kind === 'rotate') sfx('select');
    else if (last.kind === 'lock') { sfx('tile'); ui.lockFx = { cells: last.placed.cells, at: now }; }
    else if (last.kind === 'clear') {
      const prev = (ui.lastBoard || s.board).slice();
      for (const [x, y] of last.placed.cells) if (y >= 0) prev[y * R.COLS + x] = last.placed.k;
      ui.clearFx = { rows: last.rows, prev, at: now };
      sfx(last.rows.length >= 4 ? 'king' : 'levelup');
    } else if (last.kind === 'over') { sfx('tile'); setTimeout(() => sfx(s.lines >= R.GOAL_LINES ? 'win' : 'lose'), 250); ui.overAt = now; }
    else if (last.kind === 'pause' || last.kind === 'resume') sfx('click');
    if (last.kind === 'lock' || last.kind === 'clear') ui.lastTick = now;
  });
  ui.lastBoard = s.board;
}

function panelOf(state, ctx, watching) {
  const p = state.players[0];
  let controls;
  if (state.phase === 'over') {
    controls = messagePanel({
      title: state.lines >= R.GOAL_LINES ? 'Mandou bem!' : 'Fim de jogo',
      body: `${state.score} pontos · ${state.lines} ${state.lines === 1 ? 'linha' : 'linhas'}.`,
      buttons: watching ? [] : [btn('Jogar de novo', () => ctx.send({ type: 'restart' }), 'primary')],
    });
  } else {
    const paused = state.phase === 'paused';
    controls = messagePanel({
      title: paused ? 'Pausado' : 'Encaixe',
      body: watching ? `${p.name} está jogando.` : paused ? 'Toque em Continuar quando quiser.' : `Meta: ${R.GOAL_LINES} linhas.`,
      buttons: watching ? [] : [
        btn(paused ? 'Continuar' : 'Pausar', () => ctx.send({ type: 'pause' }), paused ? 'primary' : 'small'),
        btn('Recomeçar', async () => {
          if (state.phase === 'play') ctx.send({ type: 'pause' });
          if (await ask('Recomeçar do zero?')) ctx.send({ type: 'restart', force: true });
        }, 'small'),
      ],
    });
  }
  return playerPanel({
    color: p.color, name: p.name, me: !watching, bare: true, controls,
    tags: state.phase === 'over' && state.lines >= R.GOAL_LINES ? [{ text: 'META', kind: 'win' }] : [],
    stats: [{ icon: 'trofeu', label: 'Pontos', value: state.score }, { icon: 'board', label: 'Linhas', value: state.lines }],
  });
}

// ---------------------------------------------------------------- entrada
function btnRect(k) {
  const w = (W - 2 * X0 - 4 * 6) / 5;
  return [X0 + k * (w + 6), BTN_Y, w, BTN_H];
}

function send(type) {
  const s = ui.state;
  if (!ui.mine || !s || s.phase !== 'play') return;
  if (type === 'soft') ui.lastTick = performance.now();
  ui.ctx.send({ type });
}

function hookPointer(canvas) {
  const units = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  const stop = () => { clearTimeout(ui.hold); clearInterval(ui.hold); ui.hold = null; if (ui.press && !ui.press.up) ui.press.up = performance.now(); };
  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = units(e);
    stop();
    // Botões embaixo.
    const k = BUTTONS.findIndex((b, i) => { const [bx, by, bw, bh] = btnRect(i); return x >= bx && x <= bx + bw && y >= by - 4 && y <= by + bh + 4; });
    if (k >= 0) {
      const type = BUTTONS[k];
      ui.press = { k, at: performance.now() };
      send(type);
      if (REPEAT.has(type)) ui.hold = setTimeout(() => { ui.hold = setInterval(() => send(type), type === 'soft' ? 45 : 60); }, 170);
      return;
    }
    // Toque no poço: gira (atalho).
    if (x >= X0 && x <= X0 + R.COLS * CELL && y >= Y0 && y <= Y0 + R.ROWS * CELL) send('rotate');
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(ev, stop);
}

function onKey(e) {
  const s = ui.state;
  if (!ui.board?.canvas.isConnected || !s || !ui.mine) return;
  if (document.querySelector('.px-overlay') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey) return;
  const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', ArrowUp: 'rotate', x: 'rotate', X: 'rotate', ' ': 'drop' };
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (s.phase !== 'over') { e.preventDefault(); ui.ctx.send({ type: 'pause' }); } return; }
  const type = map[e.key];
  if (!type) return;
  e.preventDefault();
  send(type);
}

// ---------------------------------------------------------------- pintura
function icon(g, type, cx, cy) {
  g.save(); g.translate(cx, cy);
  g.strokeStyle = PAL.ink; g.fillStyle = PAL.ink; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
  const tri = (dx) => { g.beginPath(); g.moveTo(-7 * dx, 0); g.lineTo(5 * dx, -8); g.lineTo(5 * dx, 8); g.closePath(); g.fill(); };
  if (type === 'left') tri(1);
  else if (type === 'right') tri(-1);
  else if (type === 'rotate') {
    g.beginPath(); g.arc(0, 1, 8, -Math.PI * 0.15, Math.PI * 1.35); g.stroke();
    g.beginPath(); g.moveTo(9, -9); g.lineTo(9, 0); g.lineTo(1, -3); g.closePath(); g.fill();
  } else if (type === 'soft') {
    g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 5); g.stroke();
    g.beginPath(); g.moveTo(-7, 2); g.lineTo(0, 10); g.lineTo(7, 2); g.closePath(); g.fill();
  } else {
    g.beginPath(); g.moveTo(-7, -9); g.lineTo(0, -1); g.lineTo(7, -9); g.stroke();
    g.beginPath(); g.moveTo(-7, -1); g.lineTo(0, 7); g.lineTo(7, -1); g.stroke();
    g.beginPath(); g.moveTo(-8, 10); g.lineTo(8, 10); g.stroke();
  }
  g.restore();
}

function miniPiece(g, k, cx, cy, s) {
  const cells = R.SHAPES[k].cells;
  const xs = cells.map(([c]) => c);
  const ys = cells.map(([, r]) => r);
  const w = Math.max(...xs) - Math.min(...xs) + 1;
  const h = Math.max(...ys) - Math.min(...ys) + 1;
  for (const [c, r] of cells) drawBlock(g, cx - (w * s) / 2 + (c - Math.min(...xs)) * s, cy - (h * s) / 2 + (r - Math.min(...ys)) * s, s, BLOCK_COLORS[k]);
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  // Queda automática.
  if (ui.mine && s.phase === 'play' && ui.board.canvas.isConnected) {
    if (!ui.lastTick || t - ui.lastTick > 2000) ui.lastTick = t;
    if (t - ui.lastTick >= R.gravityMs(s.level)) { ui.lastTick = t; ui.ctx.send({ type: 'tick' }); }
  }
  roundRect(g, 1, 1, W - 2, H - 2, 14); g.fillStyle = '#ffffff'; g.fill();
  // Poço.
  roundRect(g, X0 - 3, Y0 - 3, R.COLS * CELL + 6, R.ROWS * CELL + 6, 8); g.fillStyle = '#2f3d36'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
  for (let c = 1; c < R.COLS; c++) { g.beginPath(); g.moveTo(X0 + c * CELL, Y0); g.lineTo(X0 + c * CELL, Y0 + R.ROWS * CELL); g.stroke(); }
  for (let r = 1; r < R.ROWS; r++) { g.beginPath(); g.moveTo(X0, Y0 + r * CELL); g.lineTo(X0 + R.COLS * CELL, Y0 + r * CELL); g.stroke(); }
  const cf = ui.clearFx && t - ui.clearFx.at < 280 ? ui.clearFx : null;
  const board = cf ? cf.prev : s.board;
  const overK = s.phase === 'over' && ui.overAt ? Math.min(R.ROWS, (t - ui.overAt) / 40) : 0;
  for (let r = 0; r < R.ROWS; r++) {
    const grey = s.phase === 'over' && r >= R.ROWS - overK;
    for (let c = 0; c < R.COLS; c++) {
      const k = board[r * R.COLS + c];
      if (k < 0) continue;
      drawBlock(g, X0 + c * CELL, Y0 + r * CELL, CELL, grey ? '#8a9a91' : BLOCK_COLORS[k]);
    }
    if (cf && cf.rows.includes(r)) {
      const a = Math.sin(((t - cf.at) / 280) * Math.PI);
      g.fillStyle = `rgba(255,255,255,${0.85 * a})`;
      g.fillRect(X0, Y0 + r * CELL, R.COLS * CELL, CELL);
    }
  }
  // Brilho da peça que acabou de prender.
  const lf = ui.lockFx && t - ui.lockFx.at < 180 ? ui.lockFx : null;
  if (lf) {
    g.fillStyle = `rgba(255,255,255,${0.5 * (1 - (t - lf.at) / 180)})`;
    for (const [x, y] of lf.cells) if (y >= 0) g.fillRect(X0 + x * CELL + 1, Y0 + y * CELL + 1, CELL - 2, CELL - 2);
  }
  // Peça caindo + sombra.
  if (s.piece && s.phase !== 'over' && !cf) {
    const gy = R.dropY(s.board, s.piece);
    const col = BLOCK_COLORS[s.piece.k];
    if (gy !== s.piece.y) for (const [x, y] of R.cellsOf({ ...s.piece, y: gy })) if (y >= 0) drawBlock(g, X0 + x * CELL, Y0 + y * CELL, CELL, col, { ghost: true });
    for (const [x, y] of R.cellsOf(s.piece)) if (y >= 0) drawBlock(g, X0 + x * CELL, Y0 + y * CELL, CELL, col);
  }
  if (s.phase === 'paused') {
    g.fillStyle = 'rgba(47,61,54,.82)'; g.fillRect(X0, Y0, R.COLS * CELL, R.ROWS * CELL);
    g.fillStyle = '#ffffff'; g.font = `700 18px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PAUSADO', X0 + (R.COLS * CELL) / 2, Y0 + (R.ROWS * CELL) / 2);
  }
  // Lateral: próximas, pontos, linhas, nível.
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cx = SIDE + (W - 8 - SIDE) / 2;
  g.fillStyle = PAL.fog; g.font = `700 10px ${FONT}`;
  g.fillText('PRÓXIMAS', cx, 18);
  roundRect(g, SIDE, 28, W - 8 - SIDE, 128, 10); g.fillStyle = '#eef7f2'; g.fill();
  s.queue.slice(0, 3).forEach((k, i) => miniPiece(g, k, cx, 52 + i * 40, i === 0 ? 13 : 10));
  const rows = [['PONTOS', s.score], ['LINHAS', `${s.lines}/${R.GOAL_LINES}`], ['NÍVEL', s.level]];
  rows.forEach(([label, value], i) => {
    const y = 176 + i * 46;
    g.fillStyle = PAL.fog; g.font = `700 10px ${FONT}`; g.fillText(label, cx, y);
    g.fillStyle = PAL.ink; g.font = `700 19px ${FONT}`; g.fillText(String(value), cx, y + 19);
  });
  // Botões.
  BUTTONS.forEach((b, k) => {
    const [x, y, w, h] = btnRect(k);
    const down = ui.press?.k === k && (!ui.press.up || t - ui.press.up < 90);
    roundRect(g, x, y + 3, w, h - 3, 12); g.fillStyle = '#9fd3b6'; g.fill();
    roundRect(g, x, y + (down ? 3 : 0), w, h - 3, 12); g.fillStyle = down ? '#c9ecd8' : '#e3f4ea'; g.fill();
    icon(g, b, x + w / 2, y + (h - 3) / 2 + (down ? 3 : 0));
  });
}
