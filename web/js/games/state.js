// Funções puras dos jogos (sem tela): rodam no Node, nos testes e no Worker dos robôs.

export const clone = (s) => JSON.parse(JSON.stringify(s));

export function shuffle(list, rnd = Math.random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Acrescenta uma linha ao registro (guarda as últimas `keep`). */
export function addLog(s, text, keep = 8) {
  s.log = [...(s.log || []).slice(-(keep - 1)), text];
}

/** Marca uma mudança: número de sequência + o que aconteceu (para sons e animações). */
export function stamp(s, last) {
  s.seq = (s.seq || 0) + 1;
  s.last = { seq: s.seq, ...last };
}

/** Tempo em formato m:ss. */
export function clock(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
