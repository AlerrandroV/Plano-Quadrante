// Interface do Ludo: tabuleiro em cruz 15x15, quatro cantos coloridos,
// dado de seis faces no canto de quem joga e peões que andam casa a casa.
import { PAL, TEAM, mix, roundRect, circle, drawPawn, outlinedText } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { CanvasBoard, soundTracker, messagePanel, seatPanels, sfx } from '../kit.js';
import * as R from './rules.js';

const SIZE = 300;
const C = SIZE / 15; // lado da casa
const STEP = 120; // ms por casa andada
const DEBUG = new URLSearchParams(location.search).has('debug');
const NEUTRAL = { light: '#e3ece7', base: '#c9d8cf', dark: '#9fb5a8', edge: '#8aa293' };
const ui = { board: null, state: null, ctx: null, rot: 0, anim: null, roll: null, sounds: soundTracker(), seq: null };

export const RULES = {
  title: 'Ludo',
  items: [
    'Cada jogador tem peões num canto do tabuleiro. Na sua vez, jogue o dado e ande com um peão no sentido horário.',
    'Para tirar um peão do canto é preciso tirar 6 (ou 1 ou 6, se essa opção foi escolhida). Ele entra na casa de saída, da sua cor.',
    'Tirou 6? Joga de novo. Três 6 seguidos: perde a vez.',
    'Parou numa casa com peão de outra cor? Ele volta para o canto dele e você joga de novo. Nas casas de saída e nas estrelas ninguém é capturado.',
    'Depois de quase uma volta, o peão entra na reta da sua cor, onde ninguém o alcança. Para chegar ao centro, o número tem que ser exato (chegar também dá outra jogada).',
    'Vence quem levar todos os peões ao centro primeiro.',
  ],
};

export function pace(state) {
  const l = state.last;
  if (!l) return 700;
  if (l.kind === 'roll') return 900;
  if (l.kind === 'pass') return 1100;
  const steps = l.from < 0 ? 1 : l.to - l.from;
  return steps * STEP + (l.kind === 'capture' ? 900 : 450);
}

// ------------------------------------------------------------ geometria
// Trilha comum (52 casas) em células (coluna, linha); 0 = saída do canto 0 (alto-esquerda).
const TRACK_CELLS = (() => {
  const out = [];
  for (let c = 1; c <= 5; c++) out.push([c, 6]);
  for (let r = 5; r >= 0; r--) out.push([6, r]);
  out.push([7, 0]);
  for (let r = 0; r <= 5; r++) out.push([8, r]);
  for (let c = 9; c <= 14; c++) out.push([c, 6]);
  out.push([14, 7]);
  for (let c = 14; c >= 9; c--) out.push([c, 8]);
  for (let r = 9; r <= 14; r++) out.push([8, r]);
  out.push([7, 14]);
  for (let r = 14; r >= 9; r--) out.push([6, r]);
  for (let c = 5; c >= 0; c--) out.push([c, 8]);
  out.push([0, 7]);
  out.push([0, 6]);
  return out;
})();

/** Gira um ponto (em unidades) k quartos de volta no sentido horário em torno do centro. */
function turn([x, y], k) {
  for (let i = 0; i < ((k % 4) + 4) % 4; i++) [x, y] = [SIZE - y, x];
  return [x, y];
}
const cellCenter = ([c, r]) => [c * C + C / 2, r * C + C / 2];
/** Ponto do tabuleiro (sem giro) -> ponto na tela (girado para o seu canto ficar embaixo). */
const scr = (p) => turn(p, ui.rot);

const BASE_SPOTS = [[36, 36], [84, 36], [36, 84], [84, 84]];

/** Onde fica (na tabuleiro, sem giro) o peão k de quem está no canto `corner`, na posição `rel`. */
function spotOf(corner, rel, k) {
  if (rel < 0) return turn(BASE_SPOTS[k], corner);
  if (rel <= R.LAST_MAIN) return cellCenter(TRACK_CELLS[R.globalOf(corner, rel)]);
  if (rel < R.FINISH) return turn(cellCenter([rel - R.LAST_MAIN, 7]), corner);
  const off = [[-3, -7], [-3, 7], [5, -3], [5, 4]][k] || [0, 0];
  return turn([C * 6.5 + off[0], SIZE / 2 + off[1]], corner);
}

function teamOf(s, corner) {
  const p = s.players.find((q) => q.corner === corner);
  return p ? TEAM[p.color] || NEUTRAL : NEUTRAL;
}

// ---------------------------------------------------------------- render
export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  ui.state = state;
  ui.ctx = ctx;
  if (!ui.board) {
    ui.board = new CanvasBoard(SIZE, SIZE, 'Tabuleiro do Ludo', paint);
    ui.board.start();
  }
  const meIdx = state.players.findIndex((p) => p.id === ctx.me);
  ui.rot = !ctx.shared && meIdx >= 0 ? (3 - state.players[meIdx].corner + 4) % 4 : 0;
  track(state);

  const current = state.players[state.turn];
  const myTurn = state.phase !== 'over' && current.id === ctx.me;
  const moves = myTurn && state.phase === 'move' ? R.legalMoves(state) : [];
  ui.moves = moves;
  ui.board.onTap = myTurn ? (x, y) => tap(state, ctx, moves, x, y) : null;

  setTurnColor((state.phase === 'over' ? state.players[state.winner] : current).color);
  const controls = controlsPanel(state, ctx, myTurn, moves);
  const { sideA, sideB } = seatPanels(state, ctx, {
    active: state.phase === 'over' ? -1 : state.turn, controls,
    panel: (i, extra) => panelOf(state, i, extra),
    top: (i) => state.players[i].corner <= 1,
  });
  const lay = tableLayout({ shared: ctx.shared, sideA, sideB, center: ui.board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, SIZE, ui.board);
}

/** Acompanha as mudanças: animação do dado, do peão andando e sons. */
function track(s) {
  const now = performance.now();
  ui.sounds(s, (last) => {
    if (last.kind === 'roll') { sfx('dice'); ui.roll = { at: now, by: last.by, die: last.die }; }
    else if (last.kind === 'pass') {
      sfx('dice');
      ui.roll = { at: now, by: last.by, die: last.die, passed: true };
      setTimeout(() => sfx('pass'), 500);
    } else {
      const steps = last.from < 0 ? 1 : last.to - last.from;
      ui.anim = { ...last, at: now, steps };
      for (let i = 0; i < steps; i++) setTimeout(() => sfx('move'), i * STEP);
      if (last.kind === 'capture') setTimeout(() => sfx('capture'), steps * STEP);
      if (last.kind === 'home') setTimeout(() => sfx('levelup'), steps * STEP);
    }
    if (s.phase === 'over') {
      const winMs = ui.anim ? ui.anim.steps * STEP + 300 : 300;
      setTimeout(() => sfx(ui.ctx.shared || s.players[s.winner].id === ui.ctx.me ? 'win' : 'lose'), winMs);
    }
  });
  if (ui.seq == null || (s.seq || 0) < ui.seq) { ui.anim = null; ui.roll = null; }
  ui.seq = s.seq || 0;
}

function tap(state, ctx, moves, x, y) {
  if (state.phase === 'roll') {
    const [dx, dy] = dieSpot(state, state.turn);
    if (Math.hypot(x - dx, y - dy) < 34) ctx.send({ type: 'roll' });
    return;
  }
  if (!moves.length) return;
  const p = state.players[state.turn];
  let best = null;
  for (const m of moves) {
    for (const rel of [m.from, m.to]) {
      const k = m.token;
      const [sx, sy] = scr(spotOf(p.corner, rel, k));
      const d = Math.hypot(x - sx, y - sy);
      if (d < C * 0.85 && (!best || d < best.d)) best = { d, m };
    }
  }
  if (best) ctx.send({ type: 'move', token: best.m.token });
  else sfx('error');
}

function panelOf(state, i, extra) {
  const p = state.players[i];
  const tags = [];
  if (state.phase === 'over' && state.winner === i) tags.push({ text: 'VENCEU', kind: 'win' });
  return playerPanel({
    color: p.color, name: p.name, tags, ...extra,
    turn: state.phase !== 'over' && state.turn === i,
    stats: [
      { icon: 'reserva', label: 'Peões no canto', value: p.tokens.filter((r) => r < 0).length },
      { icon: 'trofeu', label: 'Peões no centro', value: p.tokens.filter((r) => r === R.FINISH).length },
    ],
  });
}

function controlsPanel(state, ctx, myTurn, moves) {
  const cur = state.players[state.turn];
  const iPlay = ctx.shared || state.players.some((p) => p.id === ctx.me);
  if (state.phase === 'over') {
    const w = state.players[state.winner];
    return messagePanel({
      title: `${w.name} venceu!`, body: 'Todos os peões chegaram ao centro.',
      buttons: iPlay ? [btn('Jogar de novo', () => ctx.send({ type: 'restart' }), 'primary')] : [],
    });
  }
  if (!myTurn) {
    return messagePanel({
      title: `Vez de ${cur.name}`,
      body: state.phase === 'move' ? `Tirou ${state.die}. Escolhendo o peão…` : 'Vai jogar o dado.',
    });
  }
  if (state.phase === 'roll') {
    return messagePanel({
      title: ctx.shared ? `Vez de ${cur.name}` : 'Sua vez',
      body: state.sixes ? `Tirou 6: jogue de novo.` : 'Jogue o dado (ou toque nele, no seu canto).',
      buttons: [btn('Jogar o dado', () => ctx.send({ type: 'roll' }), 'primary')],
    });
  }
  return messagePanel({
    title: `Tirou ${state.die}`,
    body: moves.length > 1 ? 'Toque no peão que vai andar (os que podem estão brilhando).' : 'Toque no peão que brilha.',
    buttons: moves.length === 1 ? [btn('Mover', () => ctx.send({ type: 'move', token: moves[0].token }), 'primary')] : [],
  });
}

// ---------------------------------------------------------------- pintura
function dieSpot(s, pi) {
  return scr(turn([60, 60], s.players[pi].corner));
}

function rectScr(x, y, w, h) {
  const [ax, ay] = scr([x, y]);
  const [bx, by] = scr([x + w, y + h]);
  return [Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)];
}

/** Retângulo (sem giro) girado k quartos de volta, ainda em coordenadas do tabuleiro. */
function rectTurn(x, y, w, h, k) {
  const [ax, ay] = turn([x, y], k);
  const [bx, by] = turn([x + w, y + h], k);
  return [Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)];
}

function star(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
}

function paintBoard(g, s) {
  roundRect(g, 1, 1, SIZE - 2, SIZE - 2, 14); g.fillStyle = '#ffffff'; g.fill();
  g.lineWidth = 2; g.strokeStyle = '#c3e4cf'; g.stroke();
  // Cantos.
  for (let corner = 0; corner < 4; corner++) {
    const t = teamOf(s, corner);
    const [x, y, w, h] = rectScr(...rectTurn(3, 3, 114, 114, corner));
    roundRect(g, x, y, w, h, 12); g.fillStyle = t.base; g.fill();
    roundRect(g, x + 16, y + 16, w - 32, h - 32, 10); g.fillStyle = '#ffffff'; g.fill();
    for (let k = 0; k < 4; k++) {
      const [sx, sy] = scr(turn(BASE_SPOTS[k], corner));
      circle(g, sx, sy, 11); g.fillStyle = mix(t.light, '#ffffff', 0.4); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = t.base; g.stroke();
    }
  }
  // Trilha.
  g.lineWidth = 1;
  TRACK_CELLS.forEach((cell, i) => {
    const [rx, ry, rw, rh] = rectScr(cell[0] * C, cell[1] * C, C, C);
    const startOf = [0, 1, 2, 3].find((corner) => corner * 13 === i);
    g.fillStyle = startOf != null ? teamOf(s, startOf).base : '#ffffff';
    g.fillRect(rx, ry, rw, rh);
    g.strokeStyle = '#cfe3d7'; g.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
    if (R.SAFE.includes(i)) {
      const [cx, cy] = scr(cellCenter(cell));
      star(g, cx, cy, C * 0.34);
      if (startOf != null) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); } else { g.strokeStyle = '#9fbcae'; g.lineWidth = 1.4; g.stroke(); g.lineWidth = 1; }
    }
  });
  // Retas finais.
  for (let corner = 0; corner < 4; corner++) {
    const t = teamOf(s, corner);
    for (let c = 1; c <= 5; c++) {
      const [rx, ry, rw, rh] = rectScr(...rectTurn(c * C, 7 * C, C, C, corner));
      g.fillStyle = mix(t.light, t.base, 0.35); g.fillRect(rx, ry, rw, rh);
      g.strokeStyle = '#ffffff'; g.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
    }
  }
  // Centro: quatro triângulos.
  const mid = scr([SIZE / 2, SIZE / 2]);
  for (let corner = 0; corner < 4; corner++) {
    const t = teamOf(s, corner);
    const a = scr(turn([6 * C, 6 * C], corner));
    const b = scr(turn([6 * C, 9 * C], corner));
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...mid); g.closePath();
    g.fillStyle = t.base; g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke();
  }
}

/** Dado de seis faces com pontos, centrado em (cx, cy). */
function drawD6(g, cx, cy, value, team, { spin = 0, dim = false, glow = false } = {}) {
  const S = 25;
  g.save();
  g.translate(cx, cy);
  g.rotate(spin);
  if (dim) g.globalAlpha = 0.55;
  if (glow) {
    g.shadowColor = team.base; g.shadowBlur = 12;
  }
  roundRect(g, -S / 2, -S / 2, S, S, 7);
  g.fillStyle = '#ffffff'; g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 2.2; g.strokeStyle = team.edge || team.dark; g.stroke();
  const P = {
    1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  };
  g.fillStyle = PAL.ink;
  if (P[value]) for (const [x, y] of P[value]) { circle(g, x * 6.8, y * 6.8, 2.5); g.fill(); }
  else outlinedText(g, '?', 0, 0, 18, team.base, team.edge || team.dark);
  g.restore();
}

/** Posição de cada peão agora (com a animação do peão andando e dos capturados voltando). */
function tokenPlaces(s, t) {
  const out = [];
  const a = ui.anim && ui.anim.seq === s.last?.seq ? ui.anim : null;
  const el = a ? t - a.at : Infinity;
  s.players.forEach((p, pi) => {
    p.tokens.forEach((rel, k) => {
      let pos = spotOf(p.corner, rel, k);
      let moving = false;
      if (a && el < a.steps * STEP + 30) {
        if (pi === a.by && k === a.token) {
          const f = Math.min(a.steps, el / STEP);
          const i = Math.floor(f);
          const fr = f - i;
          const relAt = (j) => (a.from < 0 ? (j === 0 ? -1 : 0) : a.from + j);
          const p0 = spotOf(p.corner, relAt(i), k);
          const p1 = spotOf(p.corner, relAt(Math.min(a.steps, i + 1)), k);
          const e = fr < 0.5 ? 2 * fr * fr : 1 - (-2 * fr + 2) ** 2 / 2;
          pos = [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e - Math.sin(fr * Math.PI) * 6];
          moving = true;
        } else if (a.caps?.some((c) => c.player === pi && c.token === k)) {
          pos = spotOf(s.players[a.by].corner, a.to, 0); // ainda na casa onde foi capturado
        }
      } else if (a && a.caps?.some((c) => c.player === pi && c.token === k) && el < a.steps * STEP + 380) {
        const fr = (el - a.steps * STEP - 30) / 350;
        const from = spotOf(s.players[a.by].corner, a.to, 0);
        const to = spotOf(p.corner, rel, k);
        pos = [from[0] + (to[0] - from[0]) * fr, from[1] + (to[1] - from[1]) * fr - Math.sin(fr * Math.PI) * 30];
        moving = true;
      }
      out.push({ pi, k, rel, pos: scr(pos), moving, color: p.color });
    });
  });
  return out;
}

function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  paintBoard(g, s);
  const places = tokenPlaces(s, t);
  const animating = places.some((p) => p.moving);
  // Destinos possíveis (anel tracejado).
  const glow = 0.5 + 0.5 * Math.sin(t / 180);
  if (!animating && ui.moves?.length) {
    const p = s.players[s.turn];
    for (const m of ui.moves) {
      const [x, y] = scr(spotOf(p.corner, m.to, m.token));
      g.save(); g.setLineDash([3, 3]); g.lineWidth = 2; g.strokeStyle = TEAM[p.color]?.dark || PAL.ink;
      circle(g, x, y, C * 0.42); g.stroke(); g.restore();
    }
  }
  // Peões (agrupados por casa).
  const groups = new Map();
  for (const pl of places) {
    const key = pl.moving ? `m${pl.pi}:${pl.k}` : `${Math.round(pl.pos[0])},${Math.round(pl.pos[1])}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(pl);
  }
  const ordered = [...groups.values()].sort((a, b) => a[0].pos[1] - b[0].pos[1] || (a[0].moving ? 1 : 0) - (b[0].moving ? 1 : 0));
  for (const grp of ordered) {
    const n = grp.length;
    const sc = n === 1 ? 0.78 : n === 2 ? 0.66 : 0.56;
    grp.forEach((pl, j) => {
      const off = n === 1 ? [0, 0] : n === 2 ? [[-4, 0], [4, 0]][j] : [[-4, -3], [4, -3], [-4, 4], [4, 4]][j % 4];
      const [x, y] = [pl.pos[0] + off[0], pl.pos[1] + off[1]];
      const movable = !animating && ui.moves?.some((m) => m.token === pl.k && s.turn === pl.pi);
      if (movable) {
        g.save(); g.globalAlpha = 0.35 + 0.45 * glow;
        circle(g, x, y + 1, C * 0.5); g.fillStyle = TEAM[pl.color]?.light || '#fff'; g.fill(); g.restore();
      }
      g.save();
      g.translate(x, y);
      g.scale(sc, sc);
      drawPawn(g, -12, -16, pl.color);
      g.restore();
    });
  }
  // Dado.
  if (s.phase !== 'over') {
    const team = TEAM[s.players[s.turn].color] || NEUTRAL;
    const r = ui.roll;
    const rel = r ? t - r.at : Infinity;
    if (r && rel < 1100 && (r.passed || (s.phase === 'roll' && r.by === s.turn))) {
      const [x, y] = dieSpot(s, r.by);
      drawD6(g, x, y, r.die, TEAM[s.players[r.by].color] || NEUTRAL, { dim: r.passed && rel > 500, spin: rel < 450 ? (450 - rel) / 120 : 0 });
    } else if (s.phase === 'move') {
      const [x, y] = dieSpot(s, s.turn);
      const spinning = r && r.by === s.turn && rel < 450;
      const face = spinning ? 1 + Math.floor((t / 60) % 6) : s.die;
      drawD6(g, x, y, face, team, { spin: spinning ? (450 - rel) / 120 : 0 });
    } else {
      const [x, y] = dieSpot(s, s.turn);
      const mine = s.players[s.turn].id === ui.ctx?.me;
      drawD6(g, x, y + (mine ? Math.sin(t / 220) * 2 : 0), '?', team, { glow: mine });
    }
  }
}
