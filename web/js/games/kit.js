// Peças comuns dos jogos mais simples (Jogo da velha, Ludo, Forca, Memória,
// Sudoku, Campo Minado, Racha-cuca, Siga as Cores, Encaixe): estado,
// mesa em canvas com laço de animação e toque, sons e painel de mensagem.
import { h } from '../ui/dom.js';
import { makeCanvas } from '../ui/gfx.js';
import { spectatorPanel } from '../ui/table.js';
import { sfx } from '../ui/sound.js';

export { clone, shuffle, addLog, stamp, clock } from './state.js';

// ---------------------------------------------------------------- tela
/**
 * Mesa em canvas (w x h unidades). paint(g, t, board) desenha a cada quadro
 * enquanto o canvas está na tela; onTap(x, y) recebe o toque em unidades.
 */
export class CanvasBoard {
  constructor(w, h, label, paint) {
    this.w = w;
    this.h = h;
    this.canvas = makeCanvas(w, h, 'pq-board');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', label);
    this.g = this.canvas.getContext('2d');
    this.paint = paint;
    this.onTap = null;
    this.onHold = null;
    this.running = false;
    this.attached = false;
    let hold = null;
    const units = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * this.w, ((e.clientY - r.top) / r.height) * this.h];
    };
    // Toque curto = onTap; segurar (450 ms) = onHold (ex.: bandeira no Campo Minado).
    this.canvas.addEventListener('pointerdown', (e) => {
      const [x, y] = units(e);
      clearTimeout(hold?.timer);
      hold = { x, y, fired: false, timer: setTimeout(() => {
        if (this.onHold) { hold.fired = true; this.onHold(x, y); }
      }, 450) };
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (hold) clearTimeout(hold.timer);
      const fired = hold?.fired;
      hold = null;
      if (fired || !this.onTap) return;
      const [x, y] = units(e);
      this.onTap(x, y);
    });
    this.canvas.addEventListener('pointercancel', () => { if (hold) clearTimeout(hold.timer); hold = null; });
    this.canvas.addEventListener('contextmenu', (e) => {
      // Botão direito do mouse (ou toque longo do navegador) = segurar.
      e.preventDefault();
      if (hold) clearTimeout(hold.timer);
      if (this.onHold && !hold?.fired) { const [x, y] = units(e); this.onHold(x, y); }
      hold = null;
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    const frame = (t) => {
      if (!this.canvas.isConnected && this.attached) { this.running = false; this.attached = false; return; }
      if (this.canvas.isConnected) this.attached = true;
      this.g.clearRect(0, 0, this.w, this.h);
      this.paint(this.g, t, this);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

/**
 * Sons por mudança de estado: chama play(last, state) quando `seq` aumenta.
 * Na primeira chamada (ou num jogo novo) só guarda o número.
 */
export function soundTracker() {
  let seen = null;
  return (state, play) => {
    const seq = state.seq || 0;
    if (seen == null || seq < seen) { seen = seq; return; }
    if (seq > seen && state.last) play(state.last, state);
    seen = seq;
  };
}

/** Painel de controles: título, texto, conteúdo extra e botões. */
export function messagePanel({ title, body = '', extra = null, buttons = [], cls = '' }) {
  return h('div', { class: 'pq-controls' }, h('div', { class: `pq-ctl-inner ${cls}`.trim() },
    h('div', { class: 'pq-message' },
      h('strong', { class: 'pq-title' }, title),
      body ? h('p', {}, body) : null,
      extra,
      buttons.length ? h('div', { class: 'pq-buttons' }, buttons) : null)));
}

/**
 * Distribui os painéis dos jogadores nos dois lados da mesa.
 *   panel(i, { controls, flipped, me, bare }) -> elemento do painel
 *   active: índice de quem usa os controles agora (mesma tela)
 *   top(i): na mesma tela, o jogador i fica do lado de cima (painel girado)?
 * Mesma tela: controles no painel de quem está na vez. Tela pessoal: os
 * outros em cima, você embaixo (enxuto, com os controles). Quem assiste:
 * todos em cima e os controles (só mensagem) embaixo.
 */
export function seatPanels(state, ctx, { panel, active, controls, top = (i) => i % 2 === 1 }) {
  const n = state.players.length;
  const sideA = [];
  const sideB = [];
  if (ctx.shared) {
    // Ninguém na vez (fim de jogo): os controles vão para o primeiro jogador de baixo.
    let at = active;
    if (at == null || at < 0) { at = [...Array(n).keys()].find((i) => !top(i)); if (at == null) at = 0; }
    for (let i = 0; i < n; i++) {
      const up = top(i);
      (up ? sideA : sideB).push(panel(i, { flipped: up, controls: i === at ? controls : null }));
    }
    return { sideA, sideB };
  }
  const me = state.players.findIndex((p) => p.id === ctx.me);
  const start = me >= 0 ? me : 0;
  for (let k = 1; k <= n; k++) {
    const i = (start + k) % n;
    if (i !== me) sideA.push(panel(i, {}));
  }
  if (me >= 0) sideB.push(panel(me, { controls, me: true, bare: true }));
  else sideB.push(spectatorPanel(controls));
  return { sideA, sideB };
}

export { sfx };
