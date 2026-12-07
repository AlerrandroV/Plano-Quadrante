// Peças de xadrez em vetor, cores sólidas da equipe (caixa de 36x36).
// Silhuetas clássicas simplificadas: base, corpo e "cabeça" de cada peça.
import { TEAM, softShadow, roundRect, circle } from '../../ui/gfx.js';

export const PIECE_SIZE = 36;

function ellipse(g, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

// Cada forma recebe (g, fill) e desenha com contorno já configurado.
const SHAPES = {
  p(g, paint) {
    g.beginPath();
    g.moveTo(12, 26); g.bezierCurveTo(13, 21, 15, 19, 15.6, 16.8);
    g.lineTo(20.4, 16.8); g.bezierCurveTo(21, 19, 23, 21, 24, 26); g.closePath();
    paint();
    ellipse(g, 18, 16.8, 5.2, 1.7); paint();
    circle(g, 18, 11.6, 5); paint();
  },
  r(g, paint) {
    g.beginPath();
    g.moveTo(12, 26); g.lineTo(13.4, 13.5); g.lineTo(22.6, 13.5); g.lineTo(24, 26); g.closePath();
    paint();
    g.beginPath();
    g.moveTo(10.8, 13.5); g.lineTo(10.8, 6.4); g.lineTo(14, 6.4); g.lineTo(14, 9); g.lineTo(16.4, 9);
    g.lineTo(16.4, 6.4); g.lineTo(19.6, 6.4); g.lineTo(19.6, 9); g.lineTo(22, 9); g.lineTo(22, 6.4);
    g.lineTo(25.2, 6.4); g.lineTo(25.2, 13.5); g.closePath();
    paint();
  },
  b(g, paint, detail) {
    g.beginPath();
    g.moveTo(12.5, 26); g.bezierCurveTo(14, 22, 15.4, 20, 15.6, 18.4);
    g.lineTo(20.4, 18.4); g.bezierCurveTo(20.6, 20, 22, 22, 23.5, 26); g.closePath();
    paint();
    ellipse(g, 18, 18.4, 5.4, 1.6); paint();
    g.beginPath();
    g.moveTo(18, 6); g.bezierCurveTo(23.6, 9.4, 24.2, 13.8, 21.6, 16.8);
    g.lineTo(14.4, 16.8); g.bezierCurveTo(11.8, 13.8, 12.4, 9.4, 18, 6); g.closePath();
    paint();
    circle(g, 18, 4.6, 2); paint();
    detail(() => { g.beginPath(); g.moveTo(20, 9.4); g.lineTo(16.8, 13.4); });
  },
  n(g, paint, detail) {
    g.beginPath();
    g.moveTo(11.5, 26);
    g.bezierCurveTo(11.5, 21.5, 13.8, 19.4, 16.6, 17.2);
    g.lineTo(14.2, 16.8);
    g.bezierCurveTo(12.8, 17.6, 11.6, 18.3, 10, 18.1);
    g.bezierCurveTo(8.2, 17.8, 7.5, 16.2, 8.1, 14.8);
    g.lineTo(13.3, 8.6);
    g.bezierCurveTo(14.3, 7.1, 15.4, 6.1, 16.9, 5.6);
    g.lineTo(17.9, 2.8);
    g.lineTo(19.9, 5.3);
    g.bezierCurveTo(24.8, 6.6, 26.8, 12.2, 26.3, 18.4);
    g.bezierCurveTo(26.1, 21.4, 25.4, 23.6, 25.2, 26);
    g.closePath();
    paint();
    detail(() => { g.beginPath(); g.moveTo(20.6, 6.6); g.bezierCurveTo(23.6, 9.2, 24.6, 14, 24, 21); }, true);
  },
  q(g, paint) {
    g.beginPath();
    g.moveTo(12, 26); g.bezierCurveTo(13.2, 21, 14.6, 17.6, 14.4, 15);
    g.lineTo(21.6, 15); g.bezierCurveTo(21.4, 17.6, 22.8, 21, 24, 26); g.closePath();
    paint();
    g.beginPath();
    g.moveTo(11.4, 15.4); g.lineTo(9.6, 7.8); g.lineTo(13, 11.4); g.lineTo(14, 5.6); g.lineTo(16.2, 10.8);
    g.lineTo(18, 4.6); g.lineTo(19.8, 10.8); g.lineTo(22, 5.6); g.lineTo(23, 11.4); g.lineTo(26.4, 7.8);
    g.lineTo(24.6, 15.4); g.closePath();
    paint();
    for (const [x, y] of [[9.6, 7.4], [14, 5.2], [18, 4.2], [22, 5.2], [26.4, 7.4]]) { circle(g, x, y, 1.5); paint(); }
    ellipse(g, 18, 15.4, 6.8, 1.7); paint();
  },
  k(g, paint) {
    g.beginPath();
    g.moveTo(12, 26); g.bezierCurveTo(13.2, 21, 14.6, 17.6, 14.4, 15.4);
    g.lineTo(21.6, 15.4); g.bezierCurveTo(21.4, 17.6, 22.8, 21, 24, 26); g.closePath();
    paint();
    g.beginPath();
    g.moveTo(12.6, 15.4); g.bezierCurveTo(10.6, 11.6, 12.6, 8.4, 18, 9.6);
    g.bezierCurveTo(23.4, 8.4, 25.4, 11.6, 23.4, 15.4); g.closePath();
    paint();
    g.beginPath();
    g.moveTo(17, 2.2); g.lineTo(19, 2.2); g.lineTo(19, 4); g.lineTo(20.8, 4); g.lineTo(20.8, 6); g.lineTo(19, 6);
    g.lineTo(19, 9.4); g.lineTo(17, 9.4); g.lineTo(17, 6); g.lineTo(15.2, 6); g.lineTo(15.2, 4); g.lineTo(17, 4);
    g.closePath();
    paint();
    ellipse(g, 18, 15.4, 6.6, 1.7); paint();
  },
};

/** Cores da peça: preenchimento, contorno e detalhe. */
export function pieceColors(color) {
  const t = TEAM[color] || TEAM.branco;
  if (color === 'preto') return { fill: '#456052', edge: '#284034', detail: '#89a898' };
  if (color === 'branco') return { fill: '#ffffff', edge: '#688878', detail: '#b3ccc0' };
  return { fill: t.base, edge: t.dark === t.base ? t.edge : mixDark(t.dark), detail: t.light };
}
function mixDark(hex) {
  // Contorno um pouco mais escuro que o tom escuro da equipe.
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * 0.78)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

/** Desenha a peça `type` (k q r b n p) com o canto em (x, y). */
export function drawPiece(g, x, y, type, color, { ghost = false, shadow = true } = {}) {
  const shape = SHAPES[type];
  if (!shape) return;
  const c = pieceColors(color);
  g.save();
  g.translate(x, y);
  if (ghost) g.globalAlpha = 0.4;
  if (shadow) softShadow(g, 18.5, 31.4, 11, 2.6, 0.3);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.lineWidth = 1.3;
  const paint = () => { g.fillStyle = c.fill; g.fill(); g.strokeStyle = c.edge; g.stroke(); };
  const detail = (path, soft = false) => {
    path();
    g.lineWidth = soft ? 1.1 : 1.2;
    g.strokeStyle = soft ? c.detail : c.edge;
    g.stroke();
    g.lineWidth = 1.3;
  };
  // Base (pedestal) comum a todas.
  roundRect(g, 8, 26, 20, 5, 2.2); paint();
  shape(g, paint, detail);
  if (type === 'n') {
    // Olho e narina do cavalo.
    circle(g, 15.6, 9.8, 1.1); g.fillStyle = c.edge; g.fill();
    circle(g, 9.7, 15.6, 0.6); g.fill();
  }
  g.restore();
}
