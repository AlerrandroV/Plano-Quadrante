// Interface do Racha-cuca: peças coloridas por linha que deslizam até o espaço.
import { PAL, FONT, mix, roundRect, outlinedText } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { ask } from '../../ui/modal.js';
import { CanvasBoard, soundTracker, messagePanel, sfx, clock } from '../kit.js';
import * as R from './rules.js';

const W = 300;
const TOP = 34;
const PAD = 8;
const H = TOP + W - PAD;
const SLIDE_MS = 110;
const ROW_COLORS = ['#e0403a', '#f08a24', '#f2b81a', '#1f9d63', '#3b7fe0', '#7c5cff'];
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, state: null, ctx: null, anim: null, sounds: soundTracker(), keys: false };

export const RULES = {
  title: 'Racha-cuca',
  items: [
    'As peças estão embaralhadas e há um espaço vazio.',
    'Toque numa peça que esteja na mesma linha ou coluna do espaço: ela desliza para lá (e leva junto as que estiverem no caminho).',
    'Deixe as peças em ordem — 1, 2, 3… da esquerda para a direita, de cima para baixo — com o espaço no canto de baixo à direita.',
    'Cada linha tem uma cor, para ajudar. As peças no lugar certo ganham um pontinho branco.',
    'No computador, as setas também movem as peças.',
  ],
};

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  ui.state = state;
  ui.ctx = ctx;
  if (!ui.board) {
    ui.board = new CanvasBoard(W, H, 'Racha-cuca', paint);
    ui.board.start();
  }
  if (!ui.keys) { ui.keys = true; document.addEventListener('keydown', onKey); }
  ui.sounds(state, (last) => {
    ui.anim = { moved: last.moved, at: performance.now() };
    sfx('tile');
    if (last.kind === 'win') setTimeout(() => sfx('win'), 250);
  });
  const mine = state.players[0].id === ctx.me;
  ui.board.onTap = mine && state.phase === 'play' ? tap : null;
  setTurnColor(state.players[0].color);
  const lay = tableLayout({
    shared: false, sideA: [], sideB: [panelOf(state, ctx, !mine)], center: ui.board.canvas,
    log: logBar([`Racha-cuca ${state.n} x ${state.n}.`], RULES),
  });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, W, ui.board, { aspect: H / W, sides: 1 });
}

function panelOf(state, ctx, watching) {
  const p = state.players[0];
  let controls;
  if (state.phase === 'over') {
    controls = messagePanel({
      title: 'Montado!',
      body: `${state.moves} jogadas em ${clock(state.endedAt - state.startedAt)}.`,
      buttons: watching ? [] : [btn('Novo jogo', () => ctx.send({ type: 'restart' }), 'primary')],
    });
  } else {
    controls = messagePanel({
      title: `Racha-cuca ${state.n} x ${state.n}`,
      body: watching ? `${p.name} está jogando.` : 'Toque numa peça para deslizar.',
      buttons: watching ? [] : [btn('Embaralhar de novo', async () => { if (!state.moves || await ask('Embaralhar de novo?')) ctx.send({ type: 'restart' }); }, 'small')],
    });
  }
  return playerPanel({
    color: p.color, name: p.name, me: !watching, bare: true, controls,
    tags: state.won ? [{ text: 'MONTADO', kind: 'win' }] : [],
    stats: [{ icon: 'board', label: 'Jogadas', value: state.moves }],
  });
}

const cellSize = (s) => (W - 2 * PAD) / s.n;

function tap(x, y) {
  const s = ui.state;
  const cs = cellSize(s);
  const c = Math.floor((x - PAD) / cs);
  const r = Math.floor((y - TOP) / cs);
  if (c < 0 || c >= s.n || r < 0 || r >= s.n) return;
  const cell = r * s.n + c;
  if (!R.slidePath(s, cell)) { if (s.tiles[cell]) sfx('error'); return; }
  ui.ctx.send({ type: 'move', cell });
}

function onKey(e) {
  const s = ui.state;
  if (!ui.board?.canvas.isConnected || !s || s.phase !== 'play' || s.players[0].id !== ui.ctx.me) return;
  if (document.querySelector('.px-overlay') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const blank = s.tiles.indexOf(0);
  const r = Math.floor(blank / s.n);
  const c = blank % s.n;
  const target = { ArrowUp: r < s.n - 1 ? blank + s.n : -1, ArrowDown: r > 0 ? blank - s.n : -1, ArrowLeft: c < s.n - 1 ? blank + 1 : -1, ArrowRight: c > 0 ? blank - 1 : -1 }[e.key];
  if (target == null) return;
  e.preventDefault();
  if (target >= 0) ui.ctx.send({ type: 'move', cell: target });
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  const cs = cellSize(s);
  roundRect(g, 1, 1, W - 2, H - 2, 14); g.fillStyle = '#ffffff'; g.fill();
  // Cabeçalho.
  g.textBaseline = 'middle';
  g.font = `700 14px ${FONT}`; g.fillStyle = PAL.ink; g.textAlign = 'left';
  g.fillText(`Jogadas: ${s.moves}`, 12, 18);
  const ms = s.startedAt ? (s.endedAt || Date.now()) - s.startedAt : 0;
  g.fillStyle = PAL.fog; g.textAlign = 'right';
  g.fillText(clock(ms), W - 12, 18);
  // Fundo do quadro.
  roundRect(g, PAD - 3, TOP - 3, W - 2 * PAD + 6, W - 2 * PAD + 6, 12); g.fillStyle = '#dcebe2'; g.fill();
  // Posições (com o deslize).
  const a = ui.anim;
  const k = a ? Math.min(1, (t - a.at) / SLIDE_MS) : 1;
  const e = 1 - (1 - k) ** 3;
  const from = new Map();
  if (a && k < 1) for (const m of a.moved) from.set(m.tile, m.from);
  const won = s.phase === 'over';
  s.tiles.forEach((v, i) => {
    if (!v) return;
    let ci = i;
    let x = PAD + (ci % s.n) * cs;
    let y = TOP + Math.floor(ci / s.n) * cs;
    if (from.has(v)) {
      const f = from.get(v);
      const fx = PAD + (f % s.n) * cs;
      const fy = TOP + Math.floor(f / s.n) * cs;
      x = fx + (x - fx) * e;
      y = fy + (y - fy) * e;
    }
    const home = v - 1;
    const row = Math.floor(home / s.n);
    const base = ROW_COLORS[row % ROW_COLORS.length];
    const ok = home === i;
    let lift = 0;
    if (won) lift = Math.max(0, Math.sin((t - (a?.at || 0)) / 140 - home * 0.35)) * 4 * Math.max(0, 1 - (t - (a?.at || 0)) / 3000);
    const m = 2.2;
    roundRect(g, x + m, y + m + 2, cs - 2 * m, cs - 2 * m, cs * 0.18); g.fillStyle = mix(base, '#000000', 0.25); g.fill();
    roundRect(g, x + m, y + m - lift, cs - 2 * m, cs - 2 * m - 1, cs * 0.18); g.fillStyle = base; g.fill();
    roundRect(g, x + m + 3, y + m + 2 - lift, cs - 2 * m - 6, (cs - 2 * m) * 0.38, cs * 0.12); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
    outlinedText(g, String(v), x + cs / 2, y + cs / 2 - lift, Math.round(cs * 0.42), '#ffffff', mix(base, '#000000', 0.35));
    if (ok) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x + cs - m - 7, y + m + 7 - lift, 2.6, 0, Math.PI * 2); g.fill(); }
  });
}
