// Interface do Jogo da velha: tabuleiro 3x3 desenhado, X e O na cor de cada um.
import { PAL, TEAM, roundRect, circle } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { CanvasBoard, soundTracker, messagePanel, seatPanels, sfx } from '../kit.js';
import * as R from './rules.js';

const SIZE = 200;
const PAD = 22;
const CELL = (SIZE - 2 * PAD) / 3;
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, state: null, placed: new Map(), sounds: soundTracker() };

export const RULES = {
  title: 'Jogo da velha',
  items: [
    'Dois jogadores: um é X, o outro é O. Cada um, na sua vez, marca uma casa vazia.',
    'Quem fizer três marcas em linha (na horizontal, na vertical ou na diagonal) vence.',
    'Se o tabuleiro encher sem ninguém fazer três em linha, deu velha: empate.',
    'A cada partida nova, quem começa troca.',
  ],
};

export function pace() { return 600; }

const cellXY = (i) => [PAD + (i % 3) * CELL, PAD + Math.floor(i / 3) * CELL];

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  ui.state = state;
  if (!ui.board) {
    ui.board = new CanvasBoard(SIZE, SIZE, 'Tabuleiro do jogo da velha', paint);
    ui.board.start();
  }
  // Marcas novas "pulam" ao aparecer.
  const now = performance.now();
  state.board.forEach((c, i) => {
    if (c == null) ui.placed.delete(i);
    else if (!ui.placed.has(i)) ui.placed.set(i, ui.state.seq ? now : 0);
  });
  const current = state.players[state.turn];
  const myTurn = state.phase === 'play' && current.id === ctx.me;
  ui.board.onTap = myTurn ? (x, y) => {
    const c = Math.floor((x - PAD) / CELL);
    const r = Math.floor((y - PAD) / CELL);
    if (c < 0 || c > 2 || r < 0 || r > 2) return;
    const cell = r * 3 + c;
    if (state.board[cell] != null) { sfx('error'); return; }
    ctx.send({ type: 'play', cell });
  } : null;
  ui.sounds(state, (last) => {
    if (last.kind === 'play') sfx('place');
    else if (last.kind === 'win') { sfx('place'); setTimeout(() => sfx(ctx.shared || state.players[last.by].id === ctx.me ? 'win' : 'lose'), 250); }
    else if (last.kind === 'draw') { sfx('place'); setTimeout(() => sfx('pass'), 250); }
  });

  setTurnColor((state.phase === 'over' && state.winner != null ? state.players[state.winner] : current).color);
  const controls = controlsPanel(state, ctx, myTurn);
  const { sideA, sideB } = seatPanels(state, ctx, {
    active: state.phase === 'play' ? state.turn : -1, controls,
    panel: (i, extra) => panelOf(state, i, extra),
  });
  const lay = tableLayout({ shared: ctx.shared, sideA, sideB, center: ui.board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, SIZE, ui.board);
}

function panelOf(state, i, extra) {
  const p = state.players[i];
  const tags = [{ text: R.MARK[i], kind: '' }];
  if (state.phase === 'over' && state.winner === i) tags.push({ text: 'VENCEU', kind: 'win' });
  return playerPanel({
    color: p.color, name: p.name, tags, ...extra,
    turn: state.phase === 'play' && state.turn === i,
    stats: [{ icon: 'board', label: 'Marcas no tabuleiro', value: state.board.filter((c) => c === i).length }],
  });
}

function controlsPanel(state, ctx, myTurn) {
  const cur = state.players[state.turn];
  const iPlay = state.players.some((p) => p.id === ctx.me) || ctx.shared;
  if (state.phase === 'over') {
    const w = state.winner != null ? state.players[state.winner] : null;
    return messagePanel({
      title: w ? `${w.name} venceu!` : 'Deu velha!',
      body: w ? 'Três em linha.' : 'Ninguém fez três em linha.',
      buttons: iPlay ? [btn('Jogar de novo', () => ctx.send({ type: 'restart' }), 'primary')] : [],
    });
  }
  return messagePanel({
    title: myTurn ? `Sua vez (${R.MARK[state.turn]})` : `Vez de ${cur.name} (${R.MARK[state.turn]})`,
    body: myTurn ? 'Toque numa casa vazia.' : '',
  });
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  // Fundo: tampo claro com cantos arredondados.
  roundRect(g, 4, 4, SIZE - 8, SIZE - 8, 18); g.fillStyle = '#ffffff'; g.fill();
  g.strokeStyle = '#c3e4cf'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath();
  for (let k = 1; k < 3; k++) {
    g.moveTo(PAD + k * CELL, PAD + 4); g.lineTo(PAD + k * CELL, SIZE - PAD - 4);
    g.moveTo(PAD + 4, PAD + k * CELL); g.lineTo(SIZE - PAD - 4, PAD + k * CELL);
  }
  g.stroke();
  s.board.forEach((who, i) => {
    if (who == null) return;
    const [x, y] = cellXY(i);
    const born = ui.placed.get(i) || 0;
    const k = Math.min(1, (t - born) / 220);
    const scale = born ? 0.6 + 0.4 * (1 - (1 - k) ** 3) + Math.sin(k * Math.PI) * 0.12 : 1;
    const col = TEAM[s.players[who].color]?.base || PAL.gold;
    const dim = s.phase === 'over' && s.line && !s.line.includes(i);
    g.save();
    g.globalAlpha = dim ? 0.35 : 1;
    g.translate(x + CELL / 2, y + CELL / 2);
    g.scale(scale, scale);
    g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = col;
    const r = CELL * 0.28;
    if (who === 0) {
      g.beginPath(); g.moveTo(-r, -r); g.lineTo(r, r); g.moveTo(r, -r); g.lineTo(-r, r); g.stroke();
    } else {
      circle(g, 0, 0, r * 1.05); g.stroke();
    }
    g.restore();
  });
  // Linha da vitória.
  if (s.line) {
    const [a, , c] = s.line;
    const [ax, ay] = cellXY(a);
    const [cx, cy] = cellXY(c);
    const k = Math.min(1, (t - (ui.placed.get(s.last?.cell) || 0) - 200) / 300);
    if (k > 0) {
      const x1 = ax + CELL / 2; const y1 = ay + CELL / 2;
      const x2 = cx + CELL / 2; const y2 = cy + CELL / 2;
      g.save(); g.strokeStyle = 'rgba(40,64,52,.75)'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); g.stroke(); g.restore();
    }
  }
}
