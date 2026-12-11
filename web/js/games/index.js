// CATÁLOGO DA PLATAFORMA
// Para adicionar um jogo: crie games/<id>/rules.js (regras puras) e
// games/<id>/ui.js (render + RULES), e registre aqui com a ilustração.
//
// Contrato de cada jogo (rules.js):
//   meta                      { id, name, minPlayers, maxPlayers }
//   defaultColors(n)          cores padrão por assento
//   setup(players)            players = [{ id, name, color }] -> estado
//   act(state, playerId, a)   -> novo estado | null (jogada inválida)
//   view(state, playerId)     -> o que esse jogador vê (playerId null = espectador)
//   activePlayers(state)      -> ids de quem joga agora
//   outcome(state)            -> null | { winners: [ids] } (vazio = empate)
//   pendingPlayers(state)     -> (opcional) quem precisa agir agora
//
// No registro: options (variações escolhidas antes da partida) e
// noSharedScreen (jogos com mão escondida: nada de várias pessoas na
// mesma tela; no modo local, só uma pessoa contra robôs).
import * as pqRules from './dominio-da-teia/rules.js';
import * as pqUi from './dominio-da-teia/ui.js';
import * as damasRules from './damas/rules.js';
import * as damasUi from './damas/ui.js';
import * as xadrezRules from './xadrez/rules.js';
import * as xadrezUi from './xadrez/ui.js';
import { drawPiece } from './xadrez/pieces.js';
import * as dominoRules from './domino/rules.js';
import * as dominoUi from './domino/ui.js';
import * as ucRules from './ultima-carta/rules.js';
import * as ucUi from './ultima-carta/ui.js';
import { drawCard } from './ultima-carta/cards.js';
import * as pifeRules from './pife/rules.js';
import * as pifeUi from './pife/ui.js';
import * as pokerRules from './poker/rules.js';
import * as pokerUi from './poker/ui.js';
import * as mtRules from './mentiras/rules.js';
import * as mtUi from './mentiras/ui.js';
import { drawMCard, drawBomb } from './mentiras/cards.js';
import * as velhaRules from './velha/rules.js';
import * as velhaUi from './velha/ui.js';
import * as ludoRules from './ludo/rules.js';
import * as ludoUi from './ludo/ui.js';
import * as forcaRules from './forca/rules.js';
import * as forcaUi from './forca/ui.js';
import * as memRules from './memoria/rules.js';
import * as memUi from './memoria/ui.js';
import * as sudokuRules from './sudoku/rules.js';
import * as sudokuUi from './sudoku/ui.js';
import * as minadoRules from './minado/rules.js';
import * as minadoUi from './minado/ui.js';
import * as rcRules from './rachacuca/rules.js';
import * as rcUi from './rachacuca/ui.js';
import * as coresRules from './cores/rules.js';
import * as coresUi from './cores/ui.js';
import * as encRules from './encaixe/rules.js';
import * as encUi from './encaixe/ui.js';
import * as A2 from './arts-novos.js';
import * as solRules from './solitario/rules.js';
import * as solUi from './solitario/ui.js';
import { drawCard52, codeOf, JOKER } from '../ui/cards52.js';
import { PAL, TEAM, drawSpider, drawDie, drawDisc, drawTile } from '../ui/gfx.js';

export const ART_W = 128; // 2x
export const ART_H = 80;

export const GAMES = [
  {
    ...pqRules,
    render: pqUi.render,
    help: pqUi.RULES,
    id: 'dominio-da-teia',
    category: 'tabuleiro',
    name: 'Domínio da Teia',
    kind: 'Teia · dados',
    spectators: true,
    seatHint: (n, i) => (['azul', 'vermelho'].includes(pqRules.defaultColors(n)[i]) ? 'em cima' : 'embaixo'),
    art: artTeia,
  },
  {
    ...damasRules,
    render: damasUi.render,
    help: damasUi.RULES,
    id: 'damas',
    category: 'tabuleiro',
    name: 'Damas',
    kind: 'Tabuleiro · regras de 5 países',
    spectators: true,
    options: damasRules.OPTIONS,
    seatHint: (n, i) => (i === 0 ? 'brancas, começa' : 'pretas'),
    art: artDamas,
  },
  {
    ...xadrezRules,
    render: xadrezUi.render,
    help: xadrezUi.RULES,
    id: 'xadrez',
    category: 'tabuleiro',
    name: 'Xadrez',
    kind: 'Tabuleiro · regras oficiais',
    spectators: true,
    seatHint: (n, i) => (i === 0 ? 'brancas, começa' : 'pretas'),
    art: artXadrez,
  },
  {
    ...dominoRules,
    render: dominoUi.render,
    help: dominoUi.RULES,
    id: 'domino',
    category: 'pecas',
    name: 'Dominó',
    kind: 'Peças · batida ou pontos',
    spectators: true,
    noSharedScreen: true,
    options: dominoRules.OPTIONS,
    seatHint: () => '',
    art: artDomino,
  },
  {
    ...ucRules,
    render: ucUi.render,
    pace: ucUi.pace,
    help: ucUi.RULES,
    id: 'ultima-carta',
    category: 'cartas',
    name: 'Última Carta',
    kind: 'Cartas · oficiais ou de rua',
    spectators: true,
    noSharedScreen: true,
    options: ucRules.OPTIONS,
    seatHint: () => '',
    art: artCartas,
  },
  {
    ...pifeRules,
    render: pifeUi.render,
    help: pifeUi.RULES,
    id: 'pife',
    category: 'cartas',
    name: 'Pife',
    kind: 'Cartas · tradicional ou da casa',
    spectators: true,
    noSharedScreen: true,
    options: pifeRules.OPTIONS,
    seatHint: () => '',
    art: artPife,
  },
  {
    ...pokerRules,
    render: pokerUi.render,
    pace: pokerUi.pace,
    help: pokerUi.RULES,
    id: 'poker',
    category: 'cartas',
    name: 'Poker',
    kind: "Cartas · Texas Hold'em",
    spectators: true,
    noSharedScreen: true,
    options: pokerRules.OPTIONS,
    seatHint: () => '',
    art: artPoker,
  },
  {
    ...mtRules,
    render: mtUi.render,
    pace: mtUi.pace,
    help: mtUi.RULES,
    id: 'mentiras',
    category: 'cartas',
    name: 'Jogo das Mentiras',
    kind: 'Cartas · blefe com bomba',
    spectators: true,
    noSharedScreen: true,
    seatHint: () => '',
    art: artMentiras,
  },
  {
    ...solRules,
    render: solUi.render,
    help: solUi.RULES,
    id: 'solitario',
    category: 'cartas',
    name: 'Solitário',
    kind: 'Cartas · paciência',
    spectators: true,
    options: solRules.OPTIONS,
    seatHint: () => '',
    art: artSolitario,
  },
  {
    ...velhaRules,
    render: velhaUi.render,
    pace: velhaUi.pace,
    help: velhaUi.RULES,
    id: 'velha',
    category: 'tabuleiro',
    name: 'Jogo da velha',
    kind: 'Tabuleiro · 3 em linha',
    spectators: true,
    seatHint: (n, i) => (i === 0 ? 'X' : 'O'),
    art: A2.artVelha,
  },
  {
    ...ludoRules,
    render: ludoUi.render,
    pace: ludoUi.pace,
    help: ludoUi.RULES,
    id: 'ludo',
    category: 'tabuleiro',
    name: 'Ludo',
    kind: 'Tabuleiro · dado e corrida',
    spectators: true,
    options: ludoRules.OPTIONS,
    seatHint: () => '',
    art: A2.artLudo,
  },
  {
    ...forcaRules,
    render: forcaUi.render,
    pace: forcaUi.pace,
    help: forcaUi.RULES,
    id: 'forca',
    category: 'raciocinio',
    name: 'Forca',
    kind: 'Palavras · adivinhar',
    spectators: true,
    options: forcaRules.OPTIONS,
    seatHint: () => '',
    art: A2.artForca,
  },
  {
    ...memRules,
    render: memUi.render,
    pace: memUi.pace,
    help: memUi.RULES,
    id: 'memoria',
    category: 'memoria',
    name: 'Jogo da memória',
    kind: 'Memória · pares',
    spectators: true,
    options: memRules.OPTIONS,
    seatHint: () => '',
    art: A2.artMemoria,
  },
  {
    ...sudokuRules,
    render: sudokuUi.render,
    help: sudokuUi.RULES,
    id: 'sudoku',
    category: 'raciocinio',
    name: 'Sudoku',
    kind: 'Números · lógica',
    spectators: true,
    options: sudokuRules.OPTIONS,
    seatHint: () => '',
    art: A2.artSudoku,
  },
  {
    ...minadoRules,
    render: minadoUi.render,
    help: minadoUi.RULES,
    id: 'minado',
    category: 'raciocinio',
    name: 'Campo Minado',
    kind: 'Lógica · minas',
    spectators: true,
    options: minadoRules.OPTIONS,
    seatHint: () => '',
    art: A2.artMinado,
  },
  {
    ...rcRules,
    render: rcUi.render,
    help: rcUi.RULES,
    id: 'rachacuca',
    category: 'raciocinio',
    name: 'Racha-cuca',
    kind: 'Peças · deslizar',
    spectators: true,
    options: rcRules.OPTIONS,
    seatHint: () => '',
    art: A2.artRachaCuca,
  },
  {
    ...coresRules,
    render: coresUi.render,
    pace: coresUi.pace,
    help: coresUi.RULES,
    id: 'cores',
    category: 'memoria',
    name: 'Siga as Cores',
    kind: 'Memória · sequência',
    spectators: true,
    options: coresRules.OPTIONS,
    seatHint: () => '',
    art: A2.artCores,
  },
  {
    ...encRules,
    render: encUi.render,
    help: encUi.RULES,
    id: 'encaixe',
    category: 'acao',
    name: 'Encaixe',
    kind: 'Ação · blocos que caem',
    spectators: true,
    options: encRules.OPTIONS,
    seatHint: () => '',
    art: A2.artEncaixe,
  },
];

// Filtros do catálogo: tipo de jogo e quantidade de jogadores.
export const CATEGORIES = [
  { id: 'tabuleiro', label: 'Tabuleiro' },
  { id: 'cartas', label: 'Cartas' },
  { id: 'pecas', label: 'Peças' },
  { id: 'raciocinio', label: 'Raciocínio' },
  { id: 'memoria', label: 'Memória' },
  { id: 'acao', label: 'Ação' },
];
export const PLAYER_FILTERS = [
  { id: '1', label: '1', min: 1, max: 1 },
  { id: '2', label: '2', min: 2, max: 2 },
  { id: '3-4', label: '3–4', min: 3, max: 4 },
  { id: '5+', label: '5+', min: 5, max: 99 },
];

/** O jogo passa no filtro? { cat: id|null, players: id|null } */
export function matchesFilter(game, { cat = null, players = null } = {}) {
  if (cat && game.category !== cat) return false;
  const f = PLAYER_FILTERS.find((x) => x.id === players);
  if (f && (game.meta.maxPlayers < f.min || game.meta.minPlayers > f.max)) return false;
  return true;
}

/** Valores padrão das opções de um jogo. */
export function defaultOptions(game) {
  return Object.fromEntries((game.options || []).map((o) => [o.id, o.default]));
}

/** Texto curto das opções escolhidas (ex.: "Pontos"). */
export function optionsText(game, opts = {}) {
  const val = (o) => opts[o.id] ?? o.default;
  return (game.options || []).filter((o) => !o.showIf || Object.entries(o.showIf).every(([k, v]) => val(game.options.find((x) => x.id === k) || { id: k }) === v))
    .map((o) => (o.type === 'flags'
      ? `${val(o).length} ${val(o).length === 1 ? 'regra' : 'regras'}`
      : o.choices.find((c) => c.id === val(o))?.label))
    .filter(Boolean).join(' · ');
}

// Ids antigos (salas e preferências salvas antes de o jogo mudar de nome).
const OLD_IDS = { 'plano-quadrante': 'dominio-da-teia' };

export function getGame(id) {
  const real = OLD_IDS[id] || id;
  return GAMES.find((g) => g.id === real) || null;
}

export function capacityText(game) {
  const { minPlayers: a, maxPlayers: b } = game.meta;
  if (a === b) return a === 1 ? '1 jogador' : `${a} jogadores`;
  return `${a} a ${b} jogadores`;
}

// ------------------------------------------------------- ilustrações
// 128x80, desenhadas com as mesmas peças dos jogos.
/** Fundo de feltro (gradiente) para as ilustrações. */
function feltArt(g, light, base, dark) {
  g.fillStyle = base;
  g.fillRect(0, 0, ART_W, ART_H);
}

function artTeia(g) {
  g.fillStyle = '#f2f9f4'; g.fillRect(0, 0, ART_W, ART_H);
  // Teia: fios curvos para os eixos, eixos retos, miolo dourado.
  const cx = 40; const cy = 40; const st = 9;
  g.lineWidth = 0.6;
  g.lineCap = 'round';
  for (let j = -4; j <= 4; j++) {
    if (j === 0) continue;
    const edgeH = j === 4 ? TEAM.azul.base : j === -4 ? TEAM.verde.base : '#c3e4cf';
    const edgeV = j === 4 ? TEAM.laranja.base : j === -4 ? TEAM.vermelho.base : '#c3e4cf';
    g.beginPath();
    for (let i = -4; i < 4; i++) {
      const y = cy - j * st; const tw = j > 0 ? 3 : -3;
      g.moveTo(cx + i * st, y); g.quadraticCurveTo(cx + (i + 0.5) * st, y + tw, cx + (i + 1) * st, y);
    }
    g.strokeStyle = edgeH; g.stroke();
    g.beginPath();
    for (let i = -4; i < 4; i++) {
      const x = cx + j * st; const tw = j > 0 ? -3 : 3;
      g.moveTo(x, cy - i * st); g.quadraticCurveTo(x + tw, cy - (i + 0.5) * st, x, cy - (i + 1) * st);
    }
    g.strokeStyle = edgeV; g.stroke();
  }
  g.strokeStyle = '#5cc28f'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx, cy - 36); g.lineTo(cx, cy + 36); g.moveTo(cx - 36, cy); g.lineTo(cx + 36, cy); g.stroke();
  g.fillStyle = '#ff6fa5'; g.beginPath(); g.arc(cx, cy, 2.6, 0, Math.PI * 2); g.fill();
  drawSpider(g, cx - 2 * st - 12, cy - 2 * st - 11, 'azul');
  drawSpider(g, cx + st - 12, cy + st - 11, 'laranja', { level: 2 });
  drawSpider(g, cx + 3 * st - 12, cy - 3 * st - 11, 'verde');
  drawDie(g, 84, 2, 3, 'vermelho');
  drawDie(g, 84, 38, 2, 'azul');
}

function artDamas(g) {
  // Recorte do tabuleiro com pedras de verdade (casas de 32).
  const cell = 32;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const dark = (r + c) % 2 === 1;
      const x = c * cell;
      const y = r * cell - 8;
      g.fillStyle = dark ? '#b5dfc4' : '#ffffff';
      g.fillRect(x, y, cell, cell);
      if (!dark) continue;
      if (r === 0) drawDisc(g, x + 2, y + 2, 'preto');
      else if (r === 1 && c === 2) drawDisc(g, x + 2, y + 2, 'branco', { king: true });
      else if (r === 1) drawDisc(g, x + 2, y + 2, 'preto');
      else drawDisc(g, x + 2, y + 2, 'branco');
    }
  }
}

function artXadrez(g) {
  // Canto do tabuleiro com rei, dama e cavalo.
  const cell = 32;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      g.fillStyle = (r + c) % 2 ? '#b5dfc4' : '#ffffff';
      g.fillRect(c * cell, r * cell - 16, cell, cell);
    }
  }
  const piece = (t, color, x, y) => {
    g.save(); g.translate(x, y); g.scale(cell / 36, cell / 36); drawPiece(g, 0, 0, t, color); g.restore();
  };
  piece('k', 'preto', 32, -16);
  piece('n', 'preto', 64, 16);
  piece('q', 'branco', 0, 48);
  piece('p', 'branco', 96, 48);
  piece('n', 'branco', 32, 48);
}

function artDomino(g) {
  feltArt(g, '#8fe6dc', '#2fc0b0', '#22a091');
  // Uma fila de peças e duas peças "na mão", viradas.
  drawTile(g, 2, 26, false, 6, 6);
  drawTile(g, 50, 26, false, 6, 3);
  drawTile(g, 100, 10, true, 3, 5);
  drawTile(g, 14, 54, false, 1, 4, { back: true });
  drawTile(g, 64, 54, false, 2, 2, { back: true });
}

function artCartas(g) {
  feltArt(g, '#c4e4ff', '#8ccaf8', '#5aaeee');
  // Leque de cartas: monte virado, um número, um Pula e um Coringa +4.
  const C = ucRules.CARDS;
  const find = (c, k, v) => C.findIndex((x) => x.c === c && x.k === k && (v == null || x.v === v));
  drawCard(g, 6, 22, 0, { back: true });
  drawCard(g, 4, 20, 0, { back: true });
  drawCard(g, 42, 10, find('chama', 'n', 7));
  drawCard(g, 62, 18, find('gota', 'pula'));
  drawCard(g, 82, 26, find('folha', 'n', 3));
  drawCard(g, 96, 8, find(null, 'mais4'));
}

function artPife(g) {
  feltArt(g, '#8fe3bd', '#3cc68a', '#2aa772');
  // Uma sequência (7-8-9 de copas) e uma trinca de Reis.
  [[2, 7], [2, 8], [2, 9]].forEach(([s, r], i) => drawCard52(g, 4 + i * 18, 6 + i * 3, codeOf(s, r)));
  drawCard52(g, 70, 26, codeOf(3, 13));
  drawCard52(g, 82, 22, codeOf(0, 13));
  drawCard52(g, 94, 18, codeOf(1, 13));
}

function artPoker(g) {
  feltArt(g, '#8fe3bd', '#36b97f', '#279c69');
  // Par de Ases na mão e pilhas de fichas.
  drawCard52(g, 10, 18, codeOf(3, 1));
  drawCard52(g, 30, 24, codeOf(2, 1));
  const stack = (x, n, b, l) => {
    for (let i = 0; i < n; i++) {
      const y = 66 - i * 3.2;
      g.beginPath(); g.ellipse(x + 9, y + 1.6, 9, 3.4, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(20,80,50,.25)'; g.fill();
      g.beginPath(); g.ellipse(x + 9, y, 9, 3.4, 0, 0, Math.PI * 2); g.fillStyle = b; g.fill();
      g.lineWidth = 0.6; g.strokeStyle = l; g.stroke();
      g.setLineDash([1.6, 2]); g.strokeStyle = '#fff';
      g.beginPath(); g.ellipse(x + 9, y, 6.2, 2.2, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
    }
  };
  stack(72, 9, '#f2546b', '#ffa3b0');
  stack(96, 6, '#4a8cff', '#9ec3ff');
  stack(84, 3, '#4cb884', '#bfe6cf');
}

function artMentiras(g) {
  feltArt(g, '#8fe3bd', '#36b97f', '#279c69');
  // Carta da mesa, cartas fechadas (o blefe) e a bomba com os fios.
  drawMCard(g, 6, 8, 'lua');
  drawMCard(g, 34, 22, 0, { back: true });
  drawMCard(g, 40, 18, 0, { back: true });
  drawMCard(g, 46, 14, 'curinga');
  drawBomb(g, 84, 40, 38, 26, { cut: [1, 4] });
}

function artSolitario(g) {
  feltArt(g, '#8fe3bd', '#3cc68a', '#2aa772');
  // Três colunas em cascata e as fundações com os Ases.
  const col = (x, cards) => cards.forEach((c, k) => drawCard52(g, x, 4 + k * 9, c, { back: c < 0 }));
  col(2, [-1, codeOf(3, 9), codeOf(2, 8)]);
  col(32, [-1, -1, codeOf(0, 12)]);
  col(62, [codeOf(1, 13), codeOf(0, 12), codeOf(1, 11)]);
  drawCard52(g, 94, 4, codeOf(2, 1));
  drawCard52(g, 94, 30, codeOf(3, 1));
}
