// Robô da Forca (vê só a palavra mascarada, como qualquer jogador).
//   Fácil: vogais e letras comuns ao acaso; nunca arrisca a palavra.
//   Médio: segue a frequência das letras no português; arrisca quando só sobra uma palavra possível e falta pouco.
//   Difícil: pensa nas palavras do tema que combinam com o que já apareceu e escolhe a letra mais provável.
import { plain, ALPHABET } from '../games/forca/rules.js';
import { THEMES, THEME_IDS } from '../games/forca/words.js';

const FREQ = 'AEOSRINDMUTCLPVGHQBFZJXKWY'.split('');
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function candidates(v) {
  const themes = THEMES[v.theme] ? [v.theme] : THEME_IDS;
  const out = [];
  for (const t of themes) {
    for (const w of THEMES[t].words) {
      if ([...w].length !== v.mask.length) continue;
      const chars = [...w];
      const ok = chars.every((ch, i) => {
        const m = v.mask[i];
        if (m != null) return plain(ch) === plain(m);
        return /[A-Z]/.test(plain(ch)) && !v.tried.includes(plain(ch));
      });
      if (ok) out.push(w);
    }
  }
  return out;
}

export function decide(v, id, level = 'medio') {
  if (v.phase !== 'play') return null;
  const me = v.players.findIndex((p) => p.id === id);
  if (me < 0 || v.turn !== me) return null;
  const free = ALPHABET.filter((l) => !v.tried.includes(l));
  if (!free.length) return null;
  const hidden = v.mask.filter((c) => c === null).length;

  if (level === 'facil') {
    const vowels = free.filter((l) => 'AEIOU'.includes(l));
    const common = FREQ.slice(0, 14).filter((l) => free.includes(l));
    return { type: 'letter', letter: vowels.length && Math.random() < 0.5 ? pick(vowels) : pick(common.length ? common : free) };
  }
  const cands = candidates(v);
  if (level === 'medio') {
    if (cands.length === 1 && hidden * 2 <= v.mask.length && Math.random() < 0.8) return { type: 'solve', word: cands[0] };
    const order = FREQ.filter((l) => free.includes(l));
    return { type: 'letter', letter: Math.random() < 0.25 ? pick(order.slice(0, 5)) : order[0] };
  }
  // Como uma pessoa: só começa a "pensar em palavras" depois de ver algumas letras.
  const shown = v.mask.filter((c, i) => c != null && /[A-Z]/.test(plain(c))).length;
  if (shown < Math.ceil(v.mask.length / 3)) {
    const order = FREQ.filter((l) => free.includes(l));
    return { type: 'letter', letter: Math.random() < 0.15 ? pick(order.slice(0, 4)) : order[0] };
  }
  if (cands.length === 1) return { type: 'solve', word: cands[0] };
  if (!cands.length) return { type: 'letter', letter: FREQ.find((l) => free.includes(l)) };
  // Letra que aparece no maior número de palavras possíveis (desempate pela frequência).
  let best = null;
  for (const l of free) {
    const n = cands.filter((w) => plain(w).includes(l)).length;
    const v2 = n + (26 - FREQ.indexOf(l)) / 100;
    if (!best || v2 > best.v) best = { v: v2, l };
  }
  return { type: 'letter', letter: best.l };
}
