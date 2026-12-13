// "Mesa" comum a todos os jogos da plataforma: mesma identidade visual,
// mesma organização de tela.
//
//   ┌ lado A ┐   em pé: lado A / tabuleiro / lado B
//   │ tabul. │   deitado: as faixas viram colunas
//   └ lado B ┘   + uma linha de registro embaixo
// Na mesma tela, os lados A e B são iguais; na tela pessoal, a mesa fica
// quase da largura toda e os adversários (lado A) só com a altura do conteúdo.
//
// Cada jogo monta os painéis dos jogadores e o "centro" (normalmente o
// canvas do tabuleiro) e chama tableLayout() + fitTable().
import { h } from './dom.js';
import { showModal } from './modal.js';
import { PAL, TEAM, drawPawn, makeCanvas, fitBacking, roundRect, circle, mix, PAWN_W, PAWN_H } from './gfx.js';

/** Monta a grade da partida. sideA/sideB: listas de painéis. */
export function tableLayout({ shared, sideA, sideB, center, log }) {
  // Quem divide o lado com o painel da vez fica "recolhido" (só ícone e números).
  for (const side of [sideA, sideB]) {
    if (side.length > 1 && side.some((el) => el.classList.contains('has-controls'))) {
      for (const el of side) if (!el.classList.contains('has-controls')) el.classList.add('rested');
    }
  }
  return h('div', { class: `pq ${shared ? 'shared' : 'personal'}` },
    h('div', { class: 'pq-side a' }, sideA),
    h('div', { class: 'pq-board-wrap' }, center),
    h('div', { class: 'pq-side b' }, sideB),
    log);
}

/**
 * Ajusta o tamanho do tabuleiro para a partida caber inteira na tela.
 * `native` = tamanho do canvas em pixels de arte; `holder` guarda o observer.
 *
 * Tela pessoal (cada um no seu celular, ou você x robôs): a mesa fica quase
 * da largura toda; os adversários ocupam só a altura do conteúdo e o seu
 * painel fica com o resto (no mínimo `mine` px em pé, `mineW` px deitado).
 * Mesma tela (dois lados com controles): os dois lados ficam iguais.
 *
 * cap(W, H, landscape): tamanho máximo da mesa (opcional).
 * sides: quantos lados têm painéis (1 = jogo de uma pessoa só).
 * aspect: altura / largura da mesa (1 = quadrada).
 */
export function fitTable(pq, canvas, native, holder, { cap = null, sides = 2, mine = 190, mineW = 250, aspect = 1 } = {}) {
  const run = () => {
    if (!pq.isConnected) return;
    const W = pq.clientWidth;
    const H = pq.clientHeight;
    const log = pq.querySelector('.pq-log');
    const gap = 8;
    const logH = log ? log.offsetHeight + gap : 0;
    const landscape = W > H * 1.15;
    pq.classList.toggle('landscape', landscape);
    const shared = pq.classList.contains('shared');
    let S;
    if (shared) {
      const sideMin = landscape
        ? Math.max(170, Math.min(240, W * 0.22))
        : Math.max(140, Math.min(175, H * 0.22));
      S = landscape ? Math.min(H - logH, W - 2 * (sideMin + gap)) : Math.min(W, H - logH - 2 * (sideMin + gap));
    } else {
      const sideA = pq.querySelector('.pq-side.a');
      const hasA = sides > 1 && sideA && sideA.children.length > 0;
      if (landscape) {
        const wA = hasA ? Math.round(Math.max(150, Math.min(210, W * 0.19))) : 0;
        pq.style.setProperty('--sideA', `${wA}px`);
        S = Math.min((H - logH) / aspect, W - wA - mineW - (hasA ? 2 : 1) * gap);
      } else {
        const hA = hasA ? sideA.offsetHeight : 0;
        // Área enxuta (bare): ocupa só a altura do que tem dentro.
        const bare = pq.querySelector('.pq-side.b > .pq-panel.bare');
        const hB = bare ? naturalHeight(bare) : mine;
        S = Math.min(W - 4, (H - logH - hA - hB - (hasA ? 2 : 1) * gap) / aspect);
      }
    }
    // Jogos em que a mão importa mais que a mesa limitam o tamanho da mesa.
    if (cap) S = Math.min(S, cap(W, H - logH, landscape));
    S = Math.max(110, S);
    const size = Math.floor(S);
    const sizeH = Math.floor(size * aspect);
    pq.style.setProperty('--board', `${size}px`);
    pq.style.setProperty('--board-h', `${sizeH}px`);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${sizeH}px`;
    // O canvas ganha os pixels reais da tela: as formas saem nítidas.
    fitBacking(canvas, size, sizeH);
  };
  run();
  holder.ro?.disconnect();
  holder.ro = new ResizeObserver(run);
  holder.ro.observe(pq);
  // A área enxuta muda de altura quando a mão muda: a mesa acompanha.
  const bare = pq.querySelector('.pq-side.b > .pq-panel.bare');
  if (bare) holder.ro.observe(bare);
}

/** Altura que um painel ocupa com o próprio conteúdo (sem esticar). */
function naturalHeight(el) {
  const cs = getComputedStyle(el);
  const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  const gap = parseFloat(cs.rowGap) || 0;
  const kids = [...el.children];
  return Math.ceil(kids.reduce((t, k) => t + k.offsetHeight, 0) + gap * Math.max(0, kids.length - 1) + pad + 6);
}

/** Cor do fundo (mesma tela) acompanha quem está na vez. */
export function setTurnColor(color) {
  const t = TEAM[color] || TEAM.azul;
  // Fundo da mesma tela: um tom bem claro da cor de quem está na vez.
  document.documentElement.style.setProperty('--turn-bg', mix(t.base, '#ffffff', 0.82));
  document.documentElement.style.setProperty('--turn', t.base);
}

/**
 * Painel de um jogador.
 *   stats: [{ icon, label, value }]  tags: [{ text, kind }]
 */
export function playerPanel({ color, name, turn = false, me = false, out = false, tags = [], stats = [], controls = null, flipped = false, icon = null, bare = false }) {
  // bare: sem caixa — uma faixa fina com nome e números, e os controles
  // (mão, botões) direto sobre o fundo. A mesa fica com o resto da tela.
  return h('section', {
    class: ['pq-panel', `team-${color}`, turn ? 'is-turn' : '', out ? 'is-out' : '',
      controls ? 'has-controls' : '', flipped ? 'flipped' : '', bare ? 'bare' : ''].join(' '),
  },
  h('header', { class: 'pq-panel-head' },
    h('span', { class: 'pq-who' },
      turn ? h('span', { class: 'pq-arrow', 'aria-hidden': 'true' }, '▶') : null,
      icon || pawnIcon(color),
      h('span', { class: 'pq-name' }, name),
      me ? h('span', { class: 'pq-tag me' }, 'Você') : null,
      tags.map((t) => h('span', { class: `pq-tag ${t.kind || ''}` }, t.text))),
    h('span', { class: 'pq-stats' }, stats.map((s) => stat(s.icon, s.label, s.value)))),
  controls);
}

/** Painel de quem só assiste (sem peças). */
export function spectatorPanel(controls) {
  return h('section', { class: 'pq-panel has-controls spectator' }, controls);
}

export function stat(icon, label, value) {
  return h('span', { class: 'pq-stat', 'aria-label': `${label}: ${value}` },
    statIcon(icon), h('b', {}, value));
}

// Ícones dos números dos painéis (vetor, 24x24), numa cor só: contorno
// escuro e preenchimento branco ou cinza-claro (TONE), sem cores próprias.
const TONE = '#d5dad6';
const ICONS = {
  // Gaiola (peças capturadas).
  cativeiro(g) {
    roundRect(g, 5, 9, 14, 12, 2.5); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.beginPath(); g.arc(12, 9, 4.5, Math.PI, 0); g.stroke();
    for (const x of [9, 12, 15]) { g.beginPath(); g.moveTo(x, 11); g.lineTo(x, 19); g.stroke(); }
  },
  // Tabuleiro.
  board(g) {
    roundRect(g, 4, 4, 16, 16, 2.5); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.fillStyle = PAL.ink;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2) g.fillRect(4 + c * 4, 4 + r * 4, 4, 4);
  },
  // Reserva (peças guardadas).
  reserva(g) {
    roundRect(g, 4, 6, 16, 14, 3); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.fillStyle = TONE; roundRect(g, 12, 12, 6, 6, 1.5); g.fill();
  },
  // Pedra de damas.
  pedra(g) {
    circle(g, 12, 13, 8); g.fillStyle = TONE; g.fill(); g.stroke();
    circle(g, 12, 11.5, 8); g.fillStyle = '#fff'; g.fill(); g.stroke();
    circle(g, 12, 11.5, 4.5); g.stroke();
  },
  // Dama (pedra com coroa).
  dama(g) {
    circle(g, 12, 15, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(5, 9); g.lineTo(5, 3); g.lineTo(8.5, 6); g.lineTo(12, 2); g.lineTo(15.5, 6); g.lineTo(19, 3); g.lineTo(19, 9); g.closePath();
    g.fillStyle = TONE; g.fill(); g.stroke();
  },
  // Peça de dominó.
  domino(g) {
    roundRect(g, 7, 2.5, 10, 19, 2.5); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(8.5, 12); g.lineTo(15.5, 12); g.stroke();
    g.fillStyle = PAL.ink;
    for (const [x, y] of [[10, 5.5], [14, 9], [12, 15], [10, 18.5], [14, 18.5]]) { circle(g, x, y, 1.2); g.fill(); }
  },
  // Monte (cartas/peças empilhadas).
  monte(g) {
    for (const y of [14, 10, 6]) { roundRect(g, 4, y, 16, 5, 1.5); g.fillStyle = y === 6 ? '#fff' : TONE; g.fill(); g.stroke(); }
  },
  // Cartas na mão.
  carta(g) {
    g.save(); g.translate(12, 12); g.rotate(-0.25);
    roundRect(g, -8, -8, 11, 15, 2); g.fillStyle = TONE; g.fill(); g.stroke();
    g.rotate(0.5);
    roundRect(g, -3, -8, 11, 15, 2); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.fillStyle = PAL.ink; g.beginPath(); g.moveTo(2.5, -3); g.lineTo(5, 0); g.lineTo(2.5, 3); g.lineTo(0, 0); g.closePath(); g.fill();
    g.restore();
  },
  // Fichas de poker.
  fichas(g) {
    for (const [y, col] of [[15, '#fff'], [10, TONE]]) {
      g.beginPath(); g.ellipse(12, y + 2, 8, 3.4, 0, 0, Math.PI * 2); g.fillStyle = mix(col, '#000', 0.25); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(12, y, 8, 3.4, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.stroke();
    }
  },
  // Aposta (ficha com seta para cima).
  aposta(g) {
    g.beginPath(); g.ellipse(12, 18, 8, 3.4, 0, 0, Math.PI * 2); g.fillStyle = TONE; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(12, 13); g.lineTo(12, 3); g.moveTo(8, 7); g.lineTo(12, 3); g.lineTo(16, 7); g.stroke();
  },
  // Duas pessoas (quantidade de jogadores).
  jogadores(g) {
    g.fillStyle = '#fff';
    circle(g, 15.5, 8, 3.2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(10.5, 19); g.quadraticCurveTo(10.5, 12.5, 15.5, 12.5); g.quadraticCurveTo(20.5, 12.5, 20.5, 19); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = TONE;
    circle(g, 8.5, 9, 3.2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(3.5, 20); g.quadraticCurveTo(3.5, 13.5, 8.5, 13.5); g.quadraticCurveTo(13.5, 13.5, 13.5, 20); g.closePath(); g.fill(); g.stroke();
  },
  // Bomba (fios restantes).
  bomba(g) {
    circle(g, 11, 14, 7); g.fillStyle = PAL.ink; g.fill(); g.stroke();
    roundRect(g, 13, 5, 5, 4, 1); g.fillStyle = TONE; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(17.5, 5); g.quadraticCurveTo(19, 2, 21.5, 2.5); g.stroke();
    g.fillStyle = '#fff'; circle(g, 8.5, 11.5, 1.8); g.fill();
  },
  // Troféu.
  trofeu(g) {
    g.beginPath(); g.moveTo(6, 4); g.lineTo(18, 4); g.lineTo(17, 10); g.quadraticCurveTo(12, 15, 7, 10); g.closePath();
    g.fillStyle = TONE; g.fill(); g.stroke();
    g.beginPath(); g.arc(5.5, 7, 2.4, Math.PI * 0.5, Math.PI * 1.5); g.moveTo(18.5, 4.6); g.arc(18.5, 7, 2.4, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
    g.beginPath(); g.moveTo(12, 13); g.lineTo(12, 17); g.stroke();
    roundRect(g, 7.5, 17, 9, 3.5, 1); g.fillStyle = TONE; g.fill(); g.stroke();
  },
};

export function statIcon(kind) {
  const c = makeCanvas(24, 24, 'pq-icon');
  const g = c.getContext('2d');
  g.lineWidth = 1.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = PAL.ink;
  (ICONS[kind] || ICONS.reserva)(g);
  return c;
}

export function pawnIcon(color) {
  const c = makeCanvas(PAWN_W, PAWN_H, 'pq-pawn-icon');
  drawPawn(c.getContext('2d'), 0, 0, color);
  return c;
}

export function btn(label, onclick, cls = '', disabled = false) {
  return h('button', { class: `px-btn ${cls}`, onclick, disabled }, label);
}

/** Linha de registro (última jogada) + botão de ajuda. */
export function logBar(lines, help) {
  const last = lines[lines.length - 1] || '';
  return h('div', { class: 'pq-log' },
    h('p', { class: 'pq-log-line' }, last),
    h('button', { class: 'px-btn small', onclick: () => openHelp(help), 'aria-label': 'Como jogar' }, '?'));
}

/** Janela "Como jogar". help = { title, items: [texto ou nós] } */
export function openHelp(help) {
  showModal({
    title: help.title || 'Como jogar',
    content: [h('ul', { class: 'help-list' }, help.items.map((it) => h('li', {}, it)))],
    actions: [{ label: 'Entendi', primary: true }],
  });
}
