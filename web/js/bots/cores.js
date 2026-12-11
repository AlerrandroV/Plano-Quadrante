// Robô do Siga as Cores: repete a sequência, mas a memória falha mais
// quanto maior ela fica (e quanto mais fácil o nível).
const SLIP = { facil: [0.02, 0.008], medio: [0.007, 0.0035], dificil: [0.002, 0.0011] };

export function decide(v, id, level = 'medio') {
  if (v.phase !== 'input') return null;
  const me = v.players.findIndex((p) => p.id === id);
  if (me < 0 || v.turn !== me) return null;
  const [base, per] = SLIP[level] || SLIP.medio;
  const right = v.sequence[v.pos];
  if (Math.random() < base + per * v.sequence.length) {
    const wrong = [...Array(v.colors).keys()].filter((c) => c !== right);
    return { type: 'press', c: wrong[Math.floor(Math.random() * wrong.length)] };
  }
  return { type: 'press', c: right };
}
