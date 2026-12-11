// Interface do Sudoku: grade 9x9, teclado de números e ferramentas na própria mesa.
import { PAL, FONT, roundRect } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { ask } from '../../ui/modal.js';
import { CanvasBoard, soundTracker, messagePanel, sfx, clock } from '../kit.js';
import * as R from './rules.js';

const W = 300;
const H = 386;
const X0 = 6;
const Y0 = 6;
const CELL = 32;
const PAD_Y = 304;
const PAD_H = 36;
const TOOL_Y = 348;
const TOOL_H = 32;
const LEVEL = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, state: null, ctx: null, sel: 40, notes: false, sounds: soundTracker(), fx: null, keys: false };

export const RULES = {
  title: 'Sudoku',
  items: [
    'Complete a grade para que cada linha, cada coluna e cada quadrado 3x3 tenha os números de 1 a 9, sem repetir.',
    'Toque numa casa vazia e depois no número. Para apagar, use "Apagar" (ou toque de novo no mesmo número).',
    'Com "Notas" ligado, os números entram pequenos, como lembretes. Ao colocar um número, as notas iguais nas casas vizinhas somem.',
    'Número repetido na mesma linha, coluna ou quadrado fica vermelho.',
    '"Dica" revela o número certo da casa escolhida.',
    'No computador: setas para andar, números para escrever, Delete para apagar e N para as notas.',
  ],
};

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  if (ui.state && state.seq < (ui.state.seq || 0)) { ui.sel = 40; ui.notes = false; }
  ui.state = state;
  ui.ctx = ctx;
  if (!ui.board) {
    ui.board = new CanvasBoard(W, H, 'Sudoku', paint);
    ui.board.start();
  }
  if (!ui.keys) {
    ui.keys = true;
    document.addEventListener('keydown', onKey);
  }
  ui.sounds(state, (last) => {
    ui.fx = { ...last, at: performance.now() };
    if (last.kind === 'win') { sfx('place'); setTimeout(() => sfx('win'), 200); }
    else if (last.kind === 'set' || last.kind === 'hint') sfx(R.conflicts(state.grid).has(last.cell) ? 'error' : 'place');
    else if (last.kind === 'note') sfx('click');
    else if (last.kind === 'erase') sfx('pass');
  });
  const mine = state.players[0].id === ctx.me;
  ui.board.onTap = mine && state.phase === 'play' ? tap : null;
  setTurnColor(state.players[0].color);
  const lay = tableLayout({
    shared: false, sideA: [],
    sideB: [mine ? panelOf(state, ctx) : panelOf(state, ctx, true)],
    center: ui.board.canvas, log: logBar([LEVEL[state.opts.nivel] ? `Sudoku ${LEVEL[state.opts.nivel].toLowerCase()}` : 'Sudoku'], RULES),
  });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, W, ui.board, { aspect: H / W, sides: 1 });
}

function panelOf(state, ctx, watching = false) {
  const p = state.players[0];
  let controls;
  if (state.phase === 'over') {
    controls = messagePanel({
      title: 'Resolvido!',
      body: `${clock(state.endedAt - state.startedAt)}${state.hints ? ` · ${state.hints} ${state.hints === 1 ? 'dica' : 'dicas'}` : ' · sem dicas'}.`,
      buttons: watching ? [] : [btn('Novo jogo', () => ctx.send({ type: 'restart' }), 'primary')],
    });
  } else {
    controls = messagePanel({
      title: `Sudoku ${LEVEL[state.opts.nivel]?.toLowerCase() || ''}`.trim(),
      body: watching ? `${p.name} está jogando.` : 'Toque numa casa e depois num número.',
      buttons: watching ? [] : [btn('Novo jogo', async () => { if (await ask('Começar outro Sudoku?')) ctx.send({ type: 'restart' }); }, 'small')],
    });
  }
  return playerPanel({
    color: p.color, name: p.name, me: !watching, bare: true, controls,
    tags: state.won ? [{ text: 'RESOLVIDO', kind: 'win' }] : [],
    stats: [{ icon: 'board', label: 'Casas vazias', value: state.grid.filter((n) => !n).length }],
  });
}

// ---------------------------------------------------------------- entrada
function padRect(n) {
  const w = (W - 2 * X0 - 8 * 3) / 9;
  return [X0 + (n - 1) * (w + 3), PAD_Y, w, PAD_H];
}
const TOOLS = ['erase', 'notes', 'hint'];
function toolRect(k) {
  const w = (W - 2 * X0 - 3 * 6) / 4;
  return [X0 + k * (w + 6), TOOL_Y, w, TOOL_H];
}
const inside = (x, y, [rx, ry, rw, rh]) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;

function tap(x, y) {
  if (x >= X0 && x < X0 + 9 * CELL && y >= Y0 && y < Y0 + 9 * CELL) {
    ui.sel = Math.floor((y - Y0) / CELL) * 9 + Math.floor((x - X0) / CELL);
    sfx('click');
    return;
  }
  for (let n = 1; n <= 9; n++) if (inside(x, y, padRect(n))) { number(n); return; }
  TOOLS.forEach((t, k) => { if (inside(x, y, toolRect(k))) tool(t); });
}

function number(n) {
  const s = ui.state;
  const i = ui.sel;
  if (s.given[i]) { sfx('error'); return; }
  if (ui.notes && !s.grid[i]) ui.ctx.send({ type: 'note', cell: i, n });
  else ui.ctx.send({ type: 'set', cell: i, n: s.grid[i] === n ? 0 : n });
}

function tool(t) {
  const s = ui.state;
  if (t === 'notes') { ui.notes = !ui.notes; sfx('select'); return; }
  if (s.given[ui.sel]) { sfx('error'); return; }
  if (t === 'erase') { if (s.grid[ui.sel]) ui.ctx.send({ type: 'set', cell: ui.sel, n: 0 }); return; }
  if (t === 'hint') ui.ctx.send({ type: 'hint', cell: ui.sel });
}

function onKey(e) {
  const s = ui.state;
  if (!ui.board?.canvas.isConnected || !s || s.phase !== 'play' || s.players[0].id !== ui.ctx.me) return;
  if (document.querySelector('.px-overlay') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey) return;
  const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
  if (moves[e.key] != null) {
    e.preventDefault();
    const r = Math.floor(ui.sel / 9);
    const c = ui.sel % 9;
    const d = moves[e.key];
    if (Math.abs(d) === 1) ui.sel = r * 9 + ((c + d + 9) % 9);
    else ui.sel = (((r + d / 9) + 9) % 9) * 9 + c;
    return;
  }
  if (/^[1-9]$/.test(e.key)) { e.preventDefault(); number(Number(e.key)); return; }
  if (['Backspace', 'Delete', '0'].includes(e.key)) { e.preventDefault(); tool('erase'); return; }
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); tool('notes'); }
}

// ---------------------------------------------------------------- pintura
function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  roundRect(g, 1, 1, W - 2, H - 2, 14); g.fillStyle = '#ffffff'; g.fill();
  const bad = R.conflicts(s.grid);
  const sel = ui.sel;
  const selN = s.grid[sel];
  const peers = new Set(R.PEERS[sel]);
  const fx = ui.fx;
  const won = s.phase === 'over';
  for (let i = 0; i < 81; i++) {
    const x = X0 + (i % 9) * CELL;
    const y = Y0 + Math.floor(i / 9) * CELL;
    let bg = '#ffffff';
    if (!won) {
      if (i === sel) bg = '#bfe8d1';
      else if (selN && s.grid[i] === selN) bg = '#d6f0e2';
      else if (peers.has(i)) bg = '#eef7f2';
      if (bad.has(i) && !s.given[i]) bg = '#ffe1e4';
    } else {
      const d = (i % 9) + Math.floor(i / 9);
      const k = (t - (fx?.at || 0)) / 60 - d;
      if (k > 0 && k < 6) bg = `rgba(46,196,122,${0.5 * Math.sin((k / 6) * Math.PI)})`;
    }
    g.fillStyle = bg; g.fillRect(x, y, CELL, CELL);
    const n = s.grid[i];
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (n) {
      let sc = 1;
      if (fx && fx.cell === i && (fx.kind === 'set' || fx.kind === 'hint') && t - fx.at < 240) sc = 1 + Math.sin(((t - fx.at) / 240) * Math.PI) * 0.25;
      g.font = `${s.given[i] ? 700 : 600} ${Math.round(19 * sc)}px ${FONT}`;
      g.fillStyle = bad.has(i) && !s.given[i] ? PAL.danger : s.given[i] ? PAL.ink : '#2f6fe0';
      g.fillText(String(n), x + CELL / 2, y + CELL / 2 + 1);
    } else if (s.notes[i]) {
      g.font = `600 8.5px ${FONT}`;
      g.fillStyle = PAL.fog;
      for (let k = 1; k <= 9; k++) {
        if (!(s.notes[i] & (1 << k))) continue;
        g.fillText(String(k), x + 6 + ((k - 1) % 3) * 10, y + 6 + Math.floor((k - 1) / 3) * 10);
      }
    }
  }
  // Linhas da grade.
  for (let k = 0; k <= 9; k++) {
    const thick = k % 3 === 0;
    g.strokeStyle = thick ? PAL.ink : '#c4dccf';
    g.lineWidth = thick ? 2 : 1;
    g.beginPath(); g.moveTo(X0 + k * CELL, Y0); g.lineTo(X0 + k * CELL, Y0 + 9 * CELL); g.stroke();
    g.beginPath(); g.moveTo(X0, Y0 + k * CELL); g.lineTo(X0 + 9 * CELL, Y0 + k * CELL); g.stroke();
  }
  // Teclado de números.
  const count = Array(10).fill(0);
  s.grid.forEach((n) => { count[n]++; });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let n = 1; n <= 9; n++) {
    const [x, y, w, h] = padRect(n);
    const full = count[n] >= 9;
    roundRect(g, x, y, w, h, 7);
    g.fillStyle = full ? '#eef3f0' : ui.notes ? '#fff7e6' : '#ffffff'; g.fill();
    g.lineWidth = 1.5; g.strokeStyle = full ? '#dbe7e0' : ui.notes ? '#f0b340' : '#9fd3b6'; g.stroke();
    g.font = `700 ${ui.notes ? 15 : 19}px ${FONT}`;
    g.fillStyle = full ? '#b9c9c0' : ui.notes ? '#b37a00' : PAL.ink;
    g.fillText(String(n), x + w / 2, y + h / 2 + 1);
  }
  // Ferramentas + relógio.
  const labels = { erase: 'Apagar', notes: ui.notes ? 'Notas: sim' : 'Notas: não', hint: 'Dica' };
  TOOLS.forEach((tl, k) => {
    const [x, y, w, h] = toolRect(k);
    roundRect(g, x, y, w, h, 8);
    const on = tl === 'notes' && ui.notes;
    g.fillStyle = on ? '#f0b340' : '#eef7f2'; g.fill();
    g.font = `700 11px ${FONT}`;
    g.fillStyle = on ? '#ffffff' : PAL.ink;
    g.fillText(labels[tl], x + w / 2, y + h / 2 + 1);
  });
  const [x, y, w, h] = toolRect(3);
  const ms = s.startedAt ? (s.endedAt || Date.now()) - s.startedAt : 0;
  g.font = `700 15px ${FONT}`; g.fillStyle = PAL.fog;
  g.fillText(clock(ms), x + w / 2, y + h / 2 + 1);
}
