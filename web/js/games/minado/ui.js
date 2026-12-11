// Interface do Campo Minado: casas em relevo, abertura em cascata, bandeira
// por toque longo (ou modo bandeira) e explosão.
import { PAL, FONT, roundRect, circle } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { ask } from '../../ui/modal.js';
import { CanvasBoard, soundTracker, messagePanel, sfx, clock } from '../kit.js';
import * as R from './rules.js';

const W = 300;
const TOP = 38;
const PAD = 6;
const NUM = ['', '#2f6fe0', '#1f9d63', '#e0403a', '#7c5cff', '#a8243a', '#12a5a5', '#284034', '#708f80'];
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, dims: '', state: null, ctx: null, flagMode: false, openAt: new Map(), fx: null, sounds: soundTracker(), seq: null };

export const RULES = {
  title: 'Campo Minado',
  items: [
    'Abra todas as casas que não têm mina. A primeira casa que você abre nunca tem mina.',
    'O número de uma casa diz quantas minas existem nas 8 casas em volta dela. Casa sem número abre as vizinhas sozinha.',
    'Toque e segure (ou clique com o botão direito) para pôr uma bandeira onde você acha que tem mina. Ou ligue o "modo bandeira" no alto da mesa.',
    'Tocar num número que já tem a mesma quantidade de bandeiras em volta abre as outras vizinhas de uma vez.',
    'Abriu uma mina, perdeu. Abriu todas as casas livres, venceu!',
  ],
};

const geom = (s) => {
  const cell = (W - 2 * PAD) / s.cols;
  return { cell, H: TOP + s.rows * cell + PAD };
};

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  const { H } = geom(state);
  const dims = `${state.cols}x${state.rows}`;
  if (!ui.board || ui.dims !== dims) {
    ui.board = new CanvasBoard(W, H, 'Campo minado', paint);
    ui.board.start();
    ui.dims = dims;
    ui.board.onHold = (x, y) => { const i = cellAt(x, y); if (i != null) flag(i); };
  }
  if ((state.seq || 0) < (ui.seq ?? 0) || state.seq === 0) { ui.openAt.clear(); ui.fx = null; ui.flagMode = false; }
  ui.seq = state.seq || 0;
  ui.state = state;
  ui.ctx = ctx;
  const mine = state.players[0].id === ctx.me;
  ui.mine = mine;
  ui.sounds(state, (last) => {
    const now = performance.now();
    ui.fx = { ...last, at: now };
    if (last.opened) last.opened.forEach((i, k) => ui.openAt.set(i, now + Math.min(k * 14, 700)));
    if (last.kind === 'flag') sfx('place');
    else if (last.kind === 'unflag') sfx('click');
    else if (last.kind === 'open') sfx(last.opened.length > 1 ? 'draw' : 'click');
    else if (last.kind === 'boom') { sfx('capture'); setTimeout(() => sfx('lose'), 500); }
    else if (last.kind === 'win') { sfx('draw'); setTimeout(() => sfx('win'), 350); }
  });
  ui.board.onTap = mine && state.phase === 'play' ? tap : null;
  if (!(mine && state.phase === 'play')) ui.board.onHold = null;
  else ui.board.onHold = (x, y) => { const i = cellAt(x, y); if (i != null) flag(i); };
  setTurnColor(state.players[0].color);
  const lay = tableLayout({
    shared: false, sideA: [], sideB: [panelOf(state, ctx, !mine)], center: ui.board.canvas,
    log: logBar([`${R.LEVELS[state.opts.nivel].label}: ${state.cols} x ${state.rows}, ${state.mines} minas.`], RULES),
  });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, W, ui.board, { aspect: H / W, sides: 1 });
}

function panelOf(state, ctx, watching) {
  const p = state.players[0];
  let controls;
  if (state.phase === 'over') {
    controls = messagePanel({
      title: state.won ? 'Campo limpo!' : 'Bum!',
      body: state.won ? `Em ${clock(state.endedAt - state.startedAt)}.` : 'Você abriu uma mina.',
      buttons: watching ? [] : [btn('Novo jogo', () => ctx.send({ type: 'restart' }), 'primary')],
    });
  } else {
    controls = messagePanel({
      title: 'Campo Minado',
      body: watching ? `${p.name} está jogando.` : 'Toque para abrir; segure para pôr bandeira.',
      buttons: watching ? [] : [btn('Novo jogo', async () => { if (!state.mine || await ask('Começar outro campo?')) ctx.send({ type: 'restart' }); }, 'small')],
    });
  }
  return playerPanel({
    color: p.color, name: p.name, me: !watching, bare: true, controls,
    tags: state.phase === 'over' ? [{ text: state.won ? 'VENCEU' : 'PERDEU', kind: state.won ? 'win' : '' }] : [],
    stats: [{ icon: 'bomba', label: 'Minas sem bandeira', value: R.flagsLeft(state) }],
  });
}

function cellAt(x, y) {
  const s = ui.state;
  const { cell } = geom(s);
  const c = Math.floor((x - PAD) / cell);
  const r = Math.floor((y - TOP) / cell);
  if (c < 0 || c >= s.cols || r < 0 || r >= s.rows) return null;
  return r * s.cols + c;
}

const toggleRect = () => [W / 2 - 62, 6, 124, 26];

function tap(x, y) {
  const [tx, ty, tw, th] = toggleRect();
  if (x >= tx && x <= tx + tw && y >= ty && y <= ty + th) { ui.flagMode = !ui.flagMode; sfx('select'); return; }
  const i = cellAt(x, y);
  if (i == null) return;
  const s = ui.state;
  if (ui.flagMode && !s.open[i]) { flag(i); return; }
  if (s.flag[i]) { sfx('error'); return; }
  if (s.open[i] && !s.count[i]) return;
  ui.ctx.send({ type: 'open', cell: i });
}

function flag(i) {
  const s = ui.state;
  if (!ui.mine || s.phase !== 'play' || s.open[i]) return;
  ui.ctx.send({ type: 'flag', cell: i });
}

// ---------------------------------------------------------------- pintura
function drawFlag(g, cx, cy, sz) {
  g.save(); g.translate(cx, cy); g.scale(sz / 20, sz / 20);
  g.strokeStyle = PAL.ink; g.lineWidth = 1.8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-3, -7); g.lineTo(-3, 7); g.stroke();
  g.beginPath(); g.moveTo(-6, 7); g.lineTo(2, 7); g.stroke();
  g.beginPath(); g.moveTo(-3, -7); g.lineTo(7, -3.5); g.lineTo(-3, 0); g.closePath();
  g.fillStyle = '#e0403a'; g.fill();
  g.restore();
}

function drawMine(g, cx, cy, sz) {
  g.save(); g.translate(cx, cy); g.scale(sz / 20, sz / 20);
  g.strokeStyle = '#33433a'; g.lineWidth = 1.8; g.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4;
    g.beginPath(); g.moveTo(Math.cos(a) * -8, Math.sin(a) * -8); g.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); g.stroke();
  }
  circle(g, 0, 0, 5.6); g.fillStyle = '#33433a'; g.fill();
  circle(g, -1.8, -1.8, 1.5); g.fillStyle = '#ffffff'; g.fill();
  g.restore();
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  const { cell, H } = geom(s);
  const fx = ui.fx;
  // Tremor da explosão.
  let shake = 0;
  if (fx?.kind === 'boom' && t - fx.at < 400) shake = Math.sin((t - fx.at) / 18) * 3 * (1 - (t - fx.at) / 400);
  g.save();
  g.translate(shake, 0);
  roundRect(g, 1, 1, W - 2, H - 2, 14); g.fillStyle = '#ffffff'; g.fill();
  // Cabeçalho: minas, modo bandeira, relógio.
  g.textBaseline = 'middle';
  drawMine(g, 22, 19, 18);
  g.font = `700 15px ${FONT}`; g.fillStyle = PAL.ink; g.textAlign = 'left';
  g.fillText(String(R.flagsLeft(s)), 34, 20);
  const [tx, ty, tw, th] = toggleRect();
  roundRect(g, tx, ty, tw, th, 13);
  g.fillStyle = ui.flagMode ? '#e0403a' : '#eef7f2'; g.fill();
  drawFlag(g, tx + 18, ty + th / 2, 16);
  g.font = `700 11px ${FONT}`; g.textAlign = 'center';
  g.fillStyle = ui.flagMode ? '#ffffff' : PAL.ink;
  g.fillText(ui.flagMode ? 'Bandeira: sim' : 'Bandeira: não', tx + tw / 2 + 9, ty + th / 2 + 1);
  const ms = s.startedAt ? (s.endedAt || Date.now()) - s.startedAt : 0;
  g.font = `700 15px ${FONT}`; g.fillStyle = PAL.fog; g.textAlign = 'right';
  g.fillText(clock(ms), W - 12, 20);

  const over = s.phase === 'over';
  for (let i = 0; i < s.cols * s.rows; i++) {
    const x = PAD + (i % s.cols) * cell;
    const y = TOP + Math.floor(i / s.cols) * cell;
    const at = ui.openAt.get(i);
    const opening = s.open[i] && at != null && t < at + 140;
    const shownOpen = s.open[i] && !(at != null && t < at);
    const minePos = s.mine?.[i];
    if (!shownOpen || opening) {
      // Casa fechada em relevo.
      const k = opening && t >= at ? (t - at) / 140 : 0;
      g.save();
      g.globalAlpha = 1 - k;
      roundRect(g, x + 1, y + 1, cell - 2, cell - 2, Math.min(5, cell * 0.22));
      g.fillStyle = '#7fd3a6'; g.fill();
      roundRect(g, x + 1, y + 1, cell - 2, cell - 4, Math.min(5, cell * 0.22));
      g.fillStyle = (i + Math.floor(i / s.cols)) % 2 ? '#a6e3c2' : '#b5e9cc'; g.fill();
      g.restore();
    }
    if (shownOpen) {
      const k = opening && t >= at ? (t - at) / 140 : 1;
      g.save(); g.globalAlpha = k;
      g.fillStyle = i === s.boom ? '#ff8a96' : (i + Math.floor(i / s.cols)) % 2 ? '#f3f7f4' : '#eaf2ed';
      g.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      if (minePos) drawMine(g, x + cell / 2, y + cell / 2, cell * 0.8);
      else if (s.count[i]) {
        g.font = `700 ${Math.round(cell * 0.62)}px ${FONT}`; g.textAlign = 'center';
        g.fillStyle = NUM[s.count[i]];
        g.fillText(String(s.count[i]), x + cell / 2, y + cell / 2 + 1);
      }
      g.restore();
    } else if (over && minePos && !s.flag[i]) {
      drawMine(g, x + cell / 2, y + cell / 2, cell * 0.72);
    }
    if (s.flag[i] && !shownOpen) {
      const wrong = over && s.mine && !minePos;
      drawFlag(g, x + cell / 2, y + cell / 2, cell * 0.75);
      if (wrong) {
        g.strokeStyle = PAL.danger; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + cell - 4, y + cell - 4); g.moveTo(x + cell - 4, y + 4); g.lineTo(x + 4, y + cell - 4); g.stroke();
      }
    }
  }
  // Onda de choque da explosão.
  if (fx?.kind === 'boom' && t - fx.at < 600) {
    const k = (t - fx.at) / 600;
    const x = PAD + (fx.cell % s.cols) * cell + cell / 2;
    const y = TOP + Math.floor(fx.cell / s.cols) * cell + cell / 2;
    g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#ff6a3d'; g.lineWidth = 4 * (1 - k) + 1;
    circle(g, x, y, cell * (0.5 + k * 3)); g.stroke(); g.restore();
  }
  g.restore();
}
