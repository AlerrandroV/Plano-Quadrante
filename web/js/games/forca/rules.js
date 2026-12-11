// ===================================================================
//  FORCA — 1 a 4 jogadores, palavras do banco por tema.
//  - Todos tentam descobrir a mesma palavra, um de cada vez.
//  - Letra certa: 1 ponto por letra revelada e joga de novo.
//    Letra errada: mais uma parte do boneco e passa a vez.
//  - Arriscar a palavra inteira: acertou = 3 pontos + 1 por letra que faltava;
//    errou = duas partes do boneco e passa a vez.
//  - Revelar a última letra vale 3 pontos de bônus.
//  - Seis partes (cabeça, corpo, dois braços, duas pernas): enforcado,
//    ninguém leva o bônus da palavra.
//  - Acentos não importam: A revela Á, Ã, Â e À; C revela Ç.
//  - Depois de todas as rodadas, vence quem tiver mais pontos. Sozinho:
//    vence quem acertar pelo menos metade das palavras.
// ===================================================================
import { assignColors, COLOR_ORDER } from '../../ui/colors.js';
import { clone, addLog, stamp } from '../state.js';
import { THEMES, THEME_IDS } from './words.js';

export const meta = { id: 'forca', name: 'Forca', minPlayers: 1, maxPlayers: 4 };
export const MAX_WRONG = 6;
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const OPTIONS = [
  {
    // Liga/desliga: escolhe numa janelinha quais temas entram (nenhum = todos).
    id: 'temas', label: 'Temas', type: 'flags',
    choices: THEME_IDS.map((id) => ({ id, label: THEMES[id].label, hint: THEMES[id].words.slice(0, 3).join(', ').toLowerCase() + '…' })),
    default: THEME_IDS,
    allHint: 'Todos os temas (o tema aparece na tela).',
    emptyHint: 'Nenhum marcado: vale todos.',
  },
  {
    id: 'rodadas', label: 'Palavras',
    choices: [
      { id: '3', label: '3', hint: 'Partida rápida.' },
      { id: '5', label: '5', hint: 'Partida média.' },
      { id: '8', label: '8', hint: 'Partida longa.' },
    ],
    default: '5',
  },
];

export function defaultColors(n) { return COLOR_ORDER.slice(0, n); }

/** Tira acentos e deixa em maiúsculas (Ç vira C). */
export function plain(text) {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
}
const isLetter = (ch) => /[A-Z]/.test(plain(ch));

/** Palavra mascarada: cada caractere ou null (ainda escondido). */
export function maskOf(word, tried) {
  return [...word].map((ch) => (!isLetter(ch) || tried.includes(plain(ch)) ? ch : null));
}

/** Temas valendo: os marcados (lista) ou um só (texto); nenhum = todos. */
export function themesOf(opts) {
  const pick = Array.isArray(opts.temas) ? opts.temas : opts.tema ? [opts.tema] : [];
  const ok = pick.filter((t) => THEMES[t]);
  return ok.length ? ok : THEME_IDS;
}

function pickWord(themes, used, rnd = Math.random) {
  const pool = [];
  for (const t of themes) for (const w of THEMES[t].words) if (!used.includes(w)) pool.push([t, w]);
  const list = pool.length ? pool : themes.flatMap((t) => THEMES[t].words.map((w) => [t, w]));
  return list[Math.floor(rnd() * list.length)];
}

function newRound(s, rnd) {
  const [theme, word] = s.opts.word ? [s.opts.theme || 'objetos', s.opts.word] : pickWord(themesOf(s.opts), s.used, rnd);
  s.used.push(word);
  s.theme = theme;
  s.themeLabel = THEMES[theme]?.label || '';
  s.word = word;
  s.tried = [];
  s.wrong = 0;
  s.phase = 'play';
  s.result = null;
  s.round += 1;
  s.turn = (s.round - 1) % s.players.length;
  addLog(s, `Palavra ${s.round} de ${s.rounds}: ${s.themeLabel.toLowerCase()}, ${maskOf(word, []).filter((c) => c === null).length} letras.`);
}

export function setup(list, opts = {}, rnd = Math.random) {
  const o = { temas: THEME_IDS, rodadas: '5', ...opts };
  const players = assignColors(list.slice(0, meta.maxPlayers), defaultColors(list.length)).map(({ id, name, color }) => ({ id, name, color, score: 0, solved: 0 }));
  const s = {
    players, opts: o, rounds: Number(o.rodadas) || 5, round: 0, used: [], turn: 0,
    word: '', theme: '', themeLabel: '', tried: [], wrong: 0, phase: 'play', result: null,
    solvedCount: 0, seq: 0, last: null, log: [],
  };
  newRound(s, rnd);
  return s;
}

export function activePlayers(s) { return s.phase === 'play' ? [s.players[s.turn].id] : []; }

/** O que um jogador vê: a palavra só aparece no fim da rodada. */
export function view(s) {
  const v = { ...s, mask: maskOf(s.word, s.tried) };
  if (s.phase === 'play') { v.word = null; v.used = []; }
  return v;
}

export function outcome(s) {
  if (s.phase !== 'over') return null;
  if (s.players.length === 1) return { winners: s.solvedCount * 2 >= s.rounds ? [s.players[0].id] : [] };
  const best = Math.max(...s.players.map((p) => p.score));
  const top = s.players.filter((p) => p.score === best);
  return { winners: best > 0 ? top.map((p) => p.id) : [] };
}

function endRound(s, solvedBy) {
  s.phase = s.round >= s.rounds ? 'over' : 'round';
  s.result = { solvedBy, word: s.word };
  if (solvedBy != null) s.solvedCount += 1;
  if (s.phase === 'over') {
    const best = Math.max(...s.players.map((p) => p.score));
    if (s.players.length === 1) addLog(s, `Fim: ${s.solvedCount} de ${s.rounds} palavras.`);
    else addLog(s, `Fim! ${s.players.filter((p) => p.score === best).map((p) => p.name).join(' e ')} com ${best} pontos.`);
  }
}

const nextTurn = (s) => { s.turn = (s.turn + 1) % s.players.length; };

export function act(prev, playerId, a, rnd = Math.random) {
  const idx = prev.players.findIndex((p) => p.id === playerId);
  if (idx < 0 || !a) return null;
  if (a.type === 'next') {
    if (prev.phase !== 'round') return null;
    const s = clone(prev);
    newRound(s, rnd);
    stamp(s, { kind: 'round' });
    return s;
  }
  if (a.type === 'restart') {
    if (prev.phase !== 'over') return null;
    return setup(prev.players.map(({ id, name, color }) => ({ id, name, color })), prev.opts, rnd);
  }
  if (prev.phase !== 'play' || prev.turn !== idx) return null;
  const s = clone(prev);
  const p = s.players[idx];
  if (a.type === 'letter') {
    const l = plain(a.letter || '').slice(0, 1);
    if (!ALPHABET.includes(l) || s.tried.includes(l)) return null;
    s.tried.push(l);
    const hits = [...s.word].filter((ch) => plain(ch) === l).length;
    if (hits) {
      p.score += hits;
      const done = maskOf(s.word, s.tried).every((c) => c !== null);
      if (done) {
        p.score += 3;
        p.solved += 1;
        addLog(s, `${p.name} completou ${s.word} (+${hits + 3}).`);
        endRound(s, idx);
        stamp(s, { kind: 'solved', by: idx, letter: l, hits });
      } else {
        addLog(s, `${p.name}: ${l} aparece ${hits === 1 ? '1 vez' : `${hits} vezes`} (+${hits}).`);
        stamp(s, { kind: 'hit', by: idx, letter: l, hits });
      }
    } else {
      s.wrong += 1;
      if (s.wrong >= MAX_WRONG) {
        addLog(s, `Não tem ${l}. Enforcado! Era ${s.word}.`);
        endRound(s, null);
        stamp(s, { kind: 'hanged', by: idx, letter: l });
      } else {
        addLog(s, `${p.name}: não tem ${l}.`);
        stamp(s, { kind: 'miss', by: idx, letter: l });
        nextTurn(s);
      }
    }
    return s;
  }
  if (a.type === 'solve') {
    const guess = plain(a.word || '').replace(/[^A-Z]/g, '');
    if (!guess) return null;
    if (guess === plain(s.word).replace(/[^A-Z]/g, '')) {
      const missing = maskOf(s.word, s.tried).filter((c) => c === null).length;
      const pts = 3 + missing;
      p.score += pts;
      p.solved += 1;
      for (const ch of s.word) if (isLetter(ch) && !s.tried.includes(plain(ch))) s.tried.push(plain(ch));
      addLog(s, `${p.name} acertou a palavra: ${s.word} (+${pts}).`);
      endRound(s, idx);
      stamp(s, { kind: 'solved', by: idx, guess: true, hits: missing });
    } else {
      s.wrong = Math.min(MAX_WRONG, s.wrong + 2);
      if (s.wrong >= MAX_WRONG) {
        addLog(s, `${p.name} errou a palavra. Enforcado! Era ${s.word}.`);
        endRound(s, null);
        stamp(s, { kind: 'hanged', by: idx, guess: true });
      } else {
        addLog(s, `${p.name} arriscou e errou (duas partes).`);
        stamp(s, { kind: 'miss', by: idx, guess: true });
        nextTurn(s);
      }
    }
    return s;
  }
  return null;
}
