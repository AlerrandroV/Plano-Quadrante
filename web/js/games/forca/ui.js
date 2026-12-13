// Interface da Forca: forca desenhada, palavra em casinhas e teclado na própria mesa.
import { PAL, TEAM, FONT, roundRect, circle } from '../../ui/gfx.js';
import { tableLayout, fitTable, setTurnColor, playerPanel, btn, logBar } from '../../ui/table.js';
import { askText } from '../../ui/modal.js';
import { CanvasBoard, soundTracker, messagePanel, seatPanels, sfx } from '../kit.js';
import * as R from './rules.js';

const W = 300;
const H = 300;
const KEY_ROWS = ['ABCDEFGHI', 'JKLMNOPQR', 'STUVWXYZ'].map((r) => r.split(''));
const KEY_W = 31;
const KEY_H = 27;
const KEY_TOP = 206;
const DEBUG = new URLSearchParams(location.search).has('debug');
const ui = { board: null, state: null, ctx: null, myTurn: false, sounds: soundTracker(), fx: { at: 0, kind: null, letter: null }, partAt: [], keys: false };

export const RULES = {
  title: 'Forca',
  items: [
    'Todos tentam descobrir a mesma palavra secreta. O tema aparece na tela.',
    'Na sua vez, escolha uma letra. Se ela estiver na palavra, você ganha 1 ponto para cada vez que ela aparece e joga de novo.',
    'Se não estiver, a forca ganha mais uma parte do boneco e a vez passa. Com seis partes, o boneco é enforcado e ninguém leva a palavra.',
    'Acha que sabe? Arrisque a palavra inteira: acertou, ganha 3 pontos + 1 por letra que faltava; errou, o boneco ganha duas partes.',
    'Quem revela a última letra ganha 3 pontos de bônus. Acentos não contam: o A revela Á, Ã e Â; o C revela o Ç.',
    'Depois de todas as palavras, vence quem tiver mais pontos. Jogando sozinho, você vence se acertar pelo menos metade das palavras.',
  ],
};

export function pace() { return 1000; }

export function render(root, state, ctx) {
  if (DEBUG) window.__pq = { state, ctx };
  ui.state = state;
  ui.ctx = ctx;
  if (!ui.board) {
    ui.board = new CanvasBoard(W, H, 'Forca', paint);
    ui.board.start();
  }
  if (!ui.keys) {
    ui.keys = true;
    // Teclado físico (computador): letras e Enter para arriscar.
    document.addEventListener('keydown', (e) => {
      if (!ui.board.canvas.isConnected || !ui.myTurn || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('.px-overlay') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
      const l = R.plain(e.key);
      if (l.length === 1 && R.ALPHABET.includes(l)) { e.preventDefault(); press(l); }
    });
  }
  track(state);
  const current = state.players[state.turn];
  ui.myTurn = state.phase === 'play' && current.id === ctx.me;
  ui.board.onTap = ui.myTurn ? (x, y) => { const l = keyAt(x, y); if (l) press(l); } : null;

  const over = state.phase !== 'play';
  setTurnColor((over ? leader(state) : current).color);
  const controls = controlsPanel(state, ctx);
  const { sideA, sideB } = seatPanels(state, ctx, {
    active: over ? -1 : state.turn, controls,
    panel: (i, extra) => panelOf(state, i, extra),
  });
  const lay = tableLayout({ shared: ctx.shared, sideA, sideB, center: ui.board.canvas, log: logBar(state.log, RULES) });
  root.replaceChildren(lay);
  fitTable(lay, ui.board.canvas, W, ui.board, { sides: state.players.length > 1 ? 2 : 1 });
}

function leader(s) {
  return s.players.reduce((a, b) => (b.score > a.score ? b : a), s.players[0]);
}

function press(l) {
  const s = ui.state;
  if (!ui.myTurn) return;
  if (s.tried.includes(l)) { sfx('error'); return; }
  ui.ctx.send({ type: 'letter', letter: l });
}

function track(s) {
  const now = performance.now();
  ui.sounds(s, (last) => {
    ui.fx = { at: now, kind: last.kind, letter: last.letter };
    if (last.kind === 'hit') sfx('points');
    else if (last.kind === 'miss') sfx('error');
    else if (last.kind === 'solved') { sfx('points'); setTimeout(() => sfx('win'), 250); }
    else if (last.kind === 'hanged') { sfx('error'); setTimeout(() => sfx('lose'), 300); }
    else if (last.kind === 'round') sfx('card');
  });
  // Quando cada parte do boneco apareceu (para desenhar com animação).
  const before = ui.partAt.filter((x) => x != null).length;
  for (let i = 0; i < R.MAX_WRONG; i++) {
    if (i >= s.wrong) ui.partAt[i] = null;
    else if (ui.partAt[i] == null) ui.partAt[i] = s.seq ? now + Math.max(0, i - before) * 180 : 0;
  }
}

function panelOf(state, i, extra) {
  const p = state.players[i];
  const tags = [];
  if (state.phase === 'over') {
    const res = R.outcome(state);
    if (res?.winners.includes(p.id)) tags.push({ text: 'Venceu', kind: 'win' });
  }
  return playerPanel({
    color: p.color, name: p.name, tags, ...extra,
    turn: state.phase === 'play' && state.turn === i,
    stats: [{ icon: 'trofeu', label: 'Pontos', value: p.score }],
  });
}

function controlsPanel(state, ctx) {
  const cur = state.players[state.turn];
  const iPlay = ctx.shared || state.players.some((p) => p.id === ctx.me);
  const solo = state.players.length === 1;
  if (state.phase === 'over') {
    const res = R.outcome(state);
    const names = state.players.filter((p) => res.winners.includes(p.id)).map((p) => p.name);
    return messagePanel({
      title: solo ? (res.winners.length ? 'Você venceu' : 'Não foi dessa vez') : names.length ? `${names.join(' e ')} venceu` : 'Ninguém pontuou',
      body: solo ? `Acertou ${state.solvedCount} de ${state.rounds} palavras. A última era ${state.word}.` : `A última palavra era ${state.word}.`,
      buttons: iPlay ? [btn('Jogar de novo', () => ctx.send({ type: 'restart' }), 'primary')] : [],
    });
  }
  if (state.phase === 'round') {
    const by = state.result?.solvedBy;
    return messagePanel({
      title: by != null ? (solo ? 'Acertou!' : `${state.players[by].name} completou!`) : 'Enforcado!',
      body: `A palavra era ${state.word}.`,
      buttons: iPlay ? [btn('Próxima palavra', () => ctx.send({ type: 'next' }), 'primary')] : [],
    });
  }
  const mine = cur.id === ctx.me;
  return messagePanel({
    title: mine ? (ctx.shared ? `Vez de ${cur.name}` : 'Sua vez') : `Vez de ${cur.name}`,
    body: mine ? 'Toque numa letra do teclado.' : 'Escolhendo uma letra…',
    buttons: mine ? [btn('Arriscar a palavra', async () => {
      const w = await askText('Qual é a palavra?', '', { max: 24, ok: 'Arriscar' });
      const now = ui.state;
      if (w && now.phase === 'play' && now.players[now.turn].id === ui.ctx.me) ui.ctx.send({ type: 'solve', word: w });
    })] : [],
  });
}

// ---------------------------------------------------------------- teclado
function keyRect(r, c) {
  const n = KEY_ROWS[r].length;
  const x0 = (W - n * KEY_W - (n - 1) * 2) / 2;
  return [x0 + c * (KEY_W + 2), KEY_TOP + r * (KEY_H + 4), KEY_W, KEY_H];
}

function keyAt(x, y) {
  for (let r = 0; r < KEY_ROWS.length; r++) {
    for (let c = 0; c < KEY_ROWS[r].length; c++) {
      const [kx, ky, kw, kh] = keyRect(r, c);
      if (x >= kx - 1 && x <= kx + kw + 1 && y >= ky - 2 && y <= ky + kh + 2) return KEY_ROWS[r][c];
    }
  }
  return null;
}

// ---------------------------------------------------------------- pintura
function paint(g, t) {
  const s = ui.state;
  if (!s) return;
  roundRect(g, 1, 1, W - 2, H - 2, 14); g.fillStyle = '#ffffff'; g.fill();
  g.lineWidth = 2; g.strokeStyle = '#c3e4cf'; g.stroke();
  paintGallows(g, t, s);
  paintInfo(g, s);
  paintWord(g, t, s);
  paintKeys(g, t, s);
}

function grow(t, at, ms = 260) {
  if (at == null) return 0;
  return Math.max(0, Math.min(1, (t - at) / ms));
}

function paintGallows(g, t, s) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  // Estrutura (madeira).
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(16, 150); g.lineTo(104, 150); g.stroke();
  g.beginPath(); g.moveTo(34, 150); g.lineTo(34, 16); g.lineTo(96, 16); g.stroke();
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(34, 40); g.lineTo(56, 16); g.stroke();
  // Corda.
  g.strokeStyle = '#b89a6c'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(96, 16); g.lineTo(96, 36); g.stroke();
  // Boneco (balança quando enforcado).
  const hanged = s.wrong >= R.MAX_WRONG;
  const won = s.phase !== 'play' && s.result?.solvedBy != null;
  g.translate(96, 36);
  if (hanged) g.rotate(Math.sin(t / 420) * 0.12);
  const ink = PAL.ink;
  g.strokeStyle = ink; g.lineWidth = 4;
  const k = (i) => grow(t, ui.partAt[i]);
  // 0 cabeça
  if (k(0) > 0) {
    g.save(); g.globalAlpha = k(0);
    circle(g, 0, 13, 12 * (0.6 + 0.4 * k(0))); g.fillStyle = '#fff3e0'; g.fill(); g.stroke();
    // Rosto.
    g.lineWidth = 1.8;
    if (hanged) {
      for (const ex of [-4.5, 4.5]) { g.beginPath(); g.moveTo(ex - 2, 9); g.lineTo(ex + 2, 13); g.moveTo(ex + 2, 9); g.lineTo(ex - 2, 13); g.stroke(); }
    } else {
      g.fillStyle = ink;
      for (const ex of [-4.5, 4.5]) { circle(g, ex, 11, 1.6); g.fill(); }
      g.beginPath();
      if (won || s.wrong < 3) g.arc(0, 15, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      else { g.moveTo(-3.5, 18); g.lineTo(3.5, 18); }
      g.stroke();
    }
    g.restore();
  }
  const seg = (i, x1, y1, x2, y2) => {
    const f = k(i);
    if (f <= 0) return;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f); g.stroke();
  };
  g.lineWidth = 4;
  seg(1, 0, 25, 0, 66); // corpo
  seg(2, 0, 34, -18, 52); // braço esquerdo
  seg(3, 0, 34, 18, 52); // braço direito
  seg(4, 0, 66, -15, 94); // perna esquerda
  seg(5, 0, 66, 15, 94); // perna direita
  g.restore();
}

function paintInfo(g, s) {
  const x = 196;
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = PAL.fog; g.font = `500 12px ${FONT}`;
  g.fillText(`Palavra ${s.round} de ${s.rounds}`, x, 26);
  // Tema numa etiqueta clara (a dica que importa para adivinhar).
  const label = s.themeLabel || '';
  g.font = `600 16px ${FONT}`;
  const tw = g.measureText(label).width + 24;
  roundRect(g, x - tw / 2, 40, tw, 28, 8); g.fillStyle = '#eef0ec'; g.fill();
  g.fillStyle = PAL.ink; g.fillText(label, x, 54.5);
  // Erros: seis bolinhas.
  for (let i = 0; i < R.MAX_WRONG; i++) {
    circle(g, x - 40 + i * 16, 88, 5.5);
    g.fillStyle = i < s.wrong ? PAL.danger : '#e3ece7'; g.fill();
  }
  g.fillStyle = PAL.fog; g.font = `500 12px ${FONT}`;
  g.fillText(`Erros ${s.wrong}/${R.MAX_WRONG}`, x, 105);
  // Letras erradas.
  const misses = s.tried.filter((l) => !(s.mask || []).some((c) => c && R.plain(c) === l));
  if (misses.length) {
    g.font = `600 14px ${FONT}`; g.fillStyle = PAL.danger;
    g.fillText(misses.join(' '), x, 126, 190);
  }
  g.restore();
}

function paintWord(g, t, s) {
  const chars = s.word ? [...s.word] : s.mask;
  const mask = s.mask || [];
  const n = chars.length;
  const slot = Math.min(24, (W - 20) / n);
  const x0 = (W - slot * n) / 2;
  const y = 180;
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const fs = Math.min(20, slot * 0.86);
  g.font = `700 ${fs}px ${FONT}`;
  const fx = ui.fx;
  chars.forEach((ch, i) => {
    const cx = x0 + slot * i + slot / 2;
    if (ch === ' ') return;
    if (ch === '-') { g.fillStyle = PAL.ink; g.fillText('-', cx, y); return; }
    // Traço da casinha.
    g.strokeStyle = '#9fbcae'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - slot * 0.36, y + 6); g.lineTo(cx + slot * 0.36, y + 6); g.stroke();
    const shown = mask[i];
    if (!ch) return;
    const fresh = shown && fx.kind === 'hit' && fx.letter === R.plain(ch);
    let dy = 0;
    if (fresh) dy = -Math.sin(Math.min(1, (t - fx.at) / 320) * Math.PI) * 8;
    if (s.phase !== 'play' && s.result?.solvedBy != null) dy = -Math.max(0, Math.sin((t - fx.at) / 160 - i * 0.5)) * 5 * Math.max(0, 1 - (t - fx.at) / 2400);
    g.fillStyle = shown ? PAL.ink : PAL.danger;
    g.fillText(ch, cx, y + dy);
  });
  g.restore();
}

function paintKeys(g, t, s) {
  const hitSet = new Set((s.mask || []).filter((c) => c).map((c) => R.plain(c)));
  const active = ui.myTurn;
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 14px ${FONT}`;
  const cur = TEAM[s.players[s.turn]?.color];
  KEY_ROWS.forEach((row, r) => row.forEach((l, c) => {
    const [x, y, w, h] = keyRect(r, c);
    const tried = s.tried.includes(l);
    const hit = tried && hitSet.has(l);
    const justNow = ui.fx.letter === l && t - ui.fx.at < 300;
    const sc = justNow ? 1 + Math.sin(((t - ui.fx.at) / 300) * Math.PI) * 0.12 : 1;
    g.save();
    g.translate(x + w / 2, y + h / 2); g.scale(sc, sc);
    roundRect(g, -w / 2, -h / 2, w, h, 6);
    if (hit) g.fillStyle = PAL.gold;
    else if (tried) g.fillStyle = '#e3ece7';
    else g.fillStyle = '#ffffff';
    g.fill();
    if (!tried) { g.lineWidth = 1.6; g.strokeStyle = active && cur ? cur.base : '#c4e2d3'; g.stroke(); }
    g.fillStyle = hit ? '#ffffff' : tried ? '#a9bdb2' : active ? PAL.ink : PAL.fog;
    g.fillText(l, 0, 1);
    g.restore();
  }));
  g.restore();
}
