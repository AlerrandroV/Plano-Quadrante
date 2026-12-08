// Regras do chat da sala (sem tela): limpeza do texto e limite de envio.
// Usado pelo mestre da sala (que valida) e pela janela do chat.

export const CHAT_MAX = 200;   // caracteres por mensagem
export const CHAT_KEEP = 60;   // mensagens guardadas
export const QUICK = ['Boa jogada!', 'Sua vez!', 'Kkkk', 'Quase!', 'Mais uma?', 'Bom jogo!'];

/** Limpa o texto de uma mensagem (sem quebras nem caracteres de controle). */
export function cleanChat(text) {
  return String(text ?? '')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
}

/**
 * Controle de envio do mestre: no máximo `burst` mensagens a cada `windowMs`
 * por pessoa (evita alguém travar a sala com mensagens).
 */
export function chatLimiter(burst = 5, windowMs = 5000) {
  const seen = new Map();
  return (id, now = Date.now()) => {
    const list = (seen.get(id) || []).filter((t) => now - t < windowMs);
    if (list.length >= burst) { seen.set(id, list); return false; }
    list.push(now);
    seen.set(id, list);
    return true;
  };
}
