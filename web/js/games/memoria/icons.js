// Figuras do Jogo da memória (vetor), desenhadas em torno de (0, 0), raio ~15.
import { circle, roundRect } from '../../ui/gfx.js';

const INK = '#284034';

function fillStroke(g, fill, stroke = INK, w = 1.6) {
  g.fillStyle = fill; g.fill();
  g.lineWidth = w; g.strokeStyle = stroke; g.stroke();
}

export const ICONS = [
  // 0 sol
  (g) => {
    g.strokeStyle = '#e59a00'; g.lineWidth = 2.6; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.beginPath(); g.moveTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5); g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); g.stroke();
    }
    circle(g, 0, 0, 8); fillStroke(g, '#f6b21a', '#e59a00');
  },
  // 1 lua
  (g) => {
    g.beginPath(); g.arc(0, 0, 13, Math.PI * 0.3, Math.PI * 1.7, false);
    g.arc(5, -2, 10, Math.PI * 1.55, Math.PI * 0.45, true); g.closePath();
    fillStroke(g, '#6c7fe0', '#4a5cc0');
  },
  // 2 estrela
  (g) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 6.2 : 14.5;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 1);
    }
    g.closePath(); g.lineJoin = 'round'; fillStroke(g, '#f08a24', '#c96a10');
  },
  // 3 coração
  (g) => {
    g.beginPath(); g.moveTo(0, 12);
    g.bezierCurveTo(-16, 1, -12, -14, 0, -6);
    g.bezierCurveTo(12, -14, 16, 1, 0, 12);
    fillStroke(g, '#e0403a', '#b52a25');
  },
  // 4 folha
  (g) => {
    g.beginPath(); g.moveTo(-11, 11);
    g.quadraticCurveTo(-13, -12, 12, -12); g.quadraticCurveTo(11, 12, -11, 11);
    fillStroke(g, '#1f9d63', '#147a4b');
    g.beginPath(); g.moveTo(-11, 11); g.lineTo(6, -6); g.strokeStyle = '#bff0d6'; g.lineWidth = 1.6; g.stroke();
  },
  // 5 gota
  (g) => {
    g.beginPath(); g.moveTo(0, -14);
    g.bezierCurveTo(4, -7, 11, -1, 11, 4); g.arc(0, 4, 11, 0, Math.PI, false);
    g.bezierCurveTo(-11, -1, -4, -7, 0, -14);
    fillStroke(g, '#3b7fe0', '#2a60b8');
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-4, 4, 2, 3.5, 0.3, 0, Math.PI * 2); g.fill();
  },
  // 6 flor
  (g) => {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      circle(g, Math.cos(a) * 8, Math.sin(a) * 8, 6.2); fillStroke(g, '#ff6fa5', '#d94c84', 1.2);
    }
    circle(g, 0, 0, 5); fillStroke(g, '#f6b21a', '#d18f00', 1.2);
  },
  // 7 peixe
  (g) => {
    g.beginPath(); g.moveTo(-6, 0);
    g.quadraticCurveTo(3, -11, 12, 0); g.quadraticCurveTo(3, 11, -6, 0);
    g.lineTo(-14, -8); g.lineTo(-14, 8); g.closePath();
    fillStroke(g, '#22b8c9', '#14909e');
    g.fillStyle = INK; circle(g, 6, -2, 1.6); g.fill();
  },
  // 8 maçã
  (g) => {
    g.beginPath(); g.moveTo(0, -6);
    g.bezierCurveTo(-8, -12, -15, -4, -12, 4); g.bezierCurveTo(-9, 13, -3, 13, 0, 11);
    g.bezierCurveTo(3, 13, 9, 13, 12, 4); g.bezierCurveTo(15, -4, 8, -12, 0, -6);
    fillStroke(g, '#d63a52', '#a8243a');
    g.beginPath(); g.moveTo(0, -6); g.lineTo(1, -12); g.strokeStyle = '#7a4a22'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.ellipse(5, -11, 4, 2, -0.5, 0, Math.PI * 2); fillStroke(g, '#2ec47a', '#1f9d63', 1);
  },
  // 9 casa
  (g) => {
    g.beginPath(); g.moveTo(-13, -1); g.lineTo(0, -13); g.lineTo(13, -1); g.closePath(); fillStroke(g, '#e0603a', '#b5442a');
    g.beginPath(); g.rect(-10, -1, 20, 13); fillStroke(g, '#f3dcb8', '#9b6a3a');
    g.beginPath(); g.rect(-3, 4, 6, 8); fillStroke(g, '#9b6a3a', '#7a4f28', 1);
  },
  // 10 sino
  (g) => {
    g.beginPath(); g.moveTo(-11, 8);
    g.quadraticCurveTo(-9, 5, -9, -2); g.quadraticCurveTo(-9, -12, 0, -12); g.quadraticCurveTo(9, -12, 9, -2);
    g.quadraticCurveTo(9, 5, 11, 8); g.closePath();
    fillStroke(g, '#f2c81f', '#c9a000');
    circle(g, 0, 11, 3); fillStroke(g, '#c9a000', '#a07f00', 1);
  },
  // 11 chave
  (g) => {
    circle(g, -6, -6, 7); fillStroke(g, '#9b7bff', '#6d4fe0');
    circle(g, -6, -6, 2.6); g.fillStyle = '#ffffff'; g.fill();
    g.save(); g.translate(-1, -1); g.rotate(Math.PI / 4);
    roundRect(g, 0, -2.5, 19, 5, 1.5); fillStroke(g, '#9b7bff', '#6d4fe0');
    g.beginPath(); g.rect(12, 2, 3, 5); g.rect(16, 2, 3, 4); fillStroke(g, '#9b7bff', '#6d4fe0', 1);
    g.restore();
  },
  // 12 guarda-chuva
  (g) => {
    g.beginPath(); g.moveTo(-14, 0); g.arc(0, 0, 14, Math.PI, 0); g.closePath();
    fillStroke(g, '#e8508a', '#b8306a');
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 11); g.arc(3, 11, 3, Math.PI, 0, true);
    g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round'; g.stroke();
  },
  // 13 âncora
  (g) => {
    g.strokeStyle = '#2f6fe0'; g.lineWidth = 3; g.lineCap = 'round';
    circle(g, 0, -10, 3.5); g.stroke();
    g.beginPath(); g.moveTo(0, -6.5); g.lineTo(0, 12); g.moveTo(-6, -3); g.lineTo(6, -3); g.stroke();
    g.beginPath(); g.arc(0, 2, 11, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  },
  // 14 nota musical
  (g) => {
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 2.6;
    g.beginPath(); g.ellipse(-6, 9, 5, 3.8, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(8, 6, 5, 3.8, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-1.6, 8); g.lineTo(-1.6, -12); g.lineTo(12.4, -15); g.lineTo(12.4, 5); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(-1.6, -9); g.lineTo(12.4, -12); g.stroke();
  },
  // 15 raio
  (g) => {
    g.beginPath(); g.moveTo(3, -15); g.lineTo(-9, 2); g.lineTo(-1, 2); g.lineTo(-4, 15); g.lineTo(9, -3); g.lineTo(1, -3); g.closePath();
    g.lineJoin = 'round'; fillStroke(g, '#f2c81f', '#b58f00');
  },
  // 16 nuvem
  (g) => {
    g.beginPath();
    g.arc(-7, 3, 7, Math.PI * 0.5, Math.PI * 1.5);
    g.arc(-1, -4, 8, Math.PI * 1.05, Math.PI * 1.85);
    g.arc(8, 1, 7, Math.PI * 1.3, Math.PI * 0.5);
    g.closePath();
    fillStroke(g, '#bcd9f5', '#5e93cc');
  },
  // 17 cogumelo
  (g) => {
    roundRect(g, -4.5, 0, 9, 13, 3); fillStroke(g, '#f6ecd8', '#a88a5c');
    g.beginPath(); g.moveTo(-14, 2); g.quadraticCurveTo(-14, -14, 0, -14); g.quadraticCurveTo(14, -14, 14, 2); g.closePath();
    fillStroke(g, '#e0403a', '#b52a25');
    g.fillStyle = '#ffffff';
    for (const [x, y, r] of [[-6, -6, 2.6], [4, -9, 2.2], [7, -2, 2]]) { circle(g, x, y, r); g.fill(); }
  },
];

export const ICON_NAMES = ['sol', 'lua', 'estrela', 'coração', 'folha', 'gota', 'flor', 'peixe', 'maçã', 'casa', 'sino', 'chave', 'guarda-chuva', 'âncora', 'nota musical', 'raio', 'nuvem', 'cogumelo'];
