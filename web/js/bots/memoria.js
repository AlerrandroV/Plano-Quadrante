// Robô do Jogo da memória: lembra das cartas que já viu virar (quanto mais
// difícil, mais lembranças e menos esquecimento).
//   Fácil: lembra das últimas 4 cartas e às vezes se confunde.
//   Médio: lembra das últimas 10.
//   Difícil: lembra das últimas 24 e quase nunca se confunde.
const MEMORY = { facil: 4, medio: 10, dificil: 24 };
const SLIP = { facil: 0.3, medio: 0.1, dificil: 0.03 };
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function decide(v, id, level = 'medio') {
  if (v.phase !== 'play') return null;
  const me = v.players.findIndex((p) => p.id === id);
  if (me < 0 || v.turn !== me) return null;
  const open = v.cards.map((c, i) => i).filter((i) => v.cards[i].owner == null && !v.up.includes(i));
  if (!open.length) return null;
  const keep = MEMORY[level] ?? 12;
  const recent = keep === Infinity ? v.revealed : v.revealed.slice(-keep);
  // Memória: carta -> figura (só das que ainda estão na mesa).
  const known = new Map();
  for (const [i, icon] of recent) if (v.cards[i].owner == null && Math.random() >= SLIP[level]) known.set(i, icon);
  const unknown = open.filter((i) => !known.has(i));
  const flip = (card) => ({ type: 'flip', card });

  if (v.up.length === 1) {
    const first = v.up[0];
    const icon = v.cards[first].icon;
    const match = open.find((i) => i !== first && known.get(i) === icon);
    if (match != null) return flip(match);
    return flip(pick(unknown.length ? unknown : open));
  }
  // Um par conhecido?
  const byIcon = new Map();
  for (const [i, icon] of known) {
    if (!open.includes(i)) continue;
    if (byIcon.has(icon)) return flip(byIcon.get(icon));
    byIcon.set(icon, i);
  }
  return flip(pick(unknown.length ? unknown : open));
}
