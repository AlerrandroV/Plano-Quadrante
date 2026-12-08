// CHAT DA SALA (Wi-Fi): vale para todos os jogos, na sala de espera e
// durante a partida.
//
// Quem manda é o mestre da sala: o jogador envia {type:'chat', text}, o
// mestre limpa o texto, dá número e hora e repassa a todos
// {type:'chat', add: msg}. Quem (re)conecta recebe {type:'chat', all: [...]}.
//
// Na tela: um botão "Chat" (com o número de mensagens não lidas) abre uma
// janela por cima do jogo, sem tirar ninguém da partida. Com a janela
// fechada, a mensagem nova aparece num aviso rápido no alto.
import { h } from './dom.js';
import { sfx } from './sound.js';
import { TEAM } from './gfx.js';
import { CHAT_MAX, CHAT_KEEP, QUICK, cleanChat, chatLimiter } from '../net/chat-rules.js';

export { CHAT_MAX, CHAT_KEEP, QUICK, cleanChat, chatLimiter };

/** Painel de chat de uma pessoa. meId: quem está neste aparelho. */
export function createChat({ meId, onSend }) {
  let log = [];
  let unread = 0;
  let isOpen = false;
  const buttons = new Set();
  let toastTimer = null;

  const list = h('ol', { class: 'chat-list', 'aria-live': 'polite' });
  const input = h('input', {
    type: 'text', maxLength: CHAT_MAX, placeholder: 'Mensagem', autocomplete: 'off',
    enterkeyhint: 'send', 'aria-label': 'Mensagem para a sala',
  });
  const send = (text) => {
    const t = cleanChat(text);
    if (!t) return;
    onSend(t);
    sfx('click');
  };
  const form = h('form', {
    class: 'chat-form',
    onsubmit: (e) => { e.preventDefault(); send(input.value); input.value = ''; input.focus(); },
  }, input, h('button', { class: 'px-btn primary', type: 'submit' }, 'Enviar'));
  const quick = h('div', { class: 'chat-quick' },
    QUICK.map((q) => h('button', { class: 'chip', type: 'button', onclick: () => send(q) }, q)));
  const empty = h('p', { class: 'chat-empty muted' }, 'Nenhuma mensagem ainda. Diga oi!');
  const panel = h('section', { class: 'chat-panel', role: 'dialog', 'aria-label': 'Chat da sala', hidden: true },
    h('header', { class: 'chat-head' },
      h('strong', {}, 'Chat da sala'),
      h('button', { class: 'icon-btn', 'aria-label': 'Fechar o chat', onclick: () => close() }, 'X')),
    empty, list, quick, form);
  const toast = h('div', { class: 'chat-toast', 'aria-hidden': 'true', hidden: true });
  document.body.append(panel, toast);

  function line(m) {
    const mine = m.id === meId;
    const color = TEAM[m.color]?.base || '#708f80';
    return h('li', { class: 'chat-msg' + (mine ? ' mine' : '') },
      mine ? null : h('span', { class: 'chat-name', style: { color } }, m.name),
      h('span', { class: 'chat-text' }, m.text));
  }

  function paint() {
    list.replaceChildren(...log.map(line));
    empty.hidden = log.length > 0;
    list.scrollTop = list.scrollHeight;
    for (const b of buttons) paintButton(b);
  }

  function paintButton(b) {
    const badge = b.querySelector('.chat-badge');
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.hidden = !unread;
    b.setAttribute('aria-label', unread ? `Chat: ${unread} nova(s)` : 'Chat');
  }

  function showToast(m) {
    toast.replaceChildren(h('b', { style: { color: TEAM[m.color]?.base || '#708f80' } }, m.name + ': '), m.text);
    toast.hidden = false;
    toast.classList.remove('show');
    void toast.offsetWidth; // reinicia a animação
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3800);
  }

  function open() {
    isOpen = true;
    unread = 0;
    panel.hidden = false;
    toast.hidden = true;
    paint();
    // No celular, o teclado só sobe se a pessoa tocar no campo.
    if (matchMedia('(pointer: fine)').matches) input.focus();
  }
  function close() {
    isOpen = false;
    panel.hidden = true;
    paint();
  }

  return {
    /** Botão para a barra de ferramentas (pode criar um a cada desenho). */
    button() {
      const b = h('button', { class: 'px-btn small chat-btn', onclick: () => (isOpen ? close() : open()) },
        'Chat', h('span', { class: 'chat-badge', hidden: true }));
      paintButton(b);
      buttons.add(b);
      for (const old of [...buttons]) if (old !== b && !old.isConnected) buttons.delete(old);
      return b;
    },
    setLog(all) {
      log = Array.isArray(all) ? all.slice(-CHAT_KEEP) : [];
      paint();
    },
    add(m) {
      if (log.some((x) => x.n === m.n)) return;
      log = [...log, m].slice(-CHAT_KEEP);
      if (!isOpen && m.id !== meId) {
        unread += 1;
        showToast(m);
        sfx('select');
      }
      paint();
    },
    open,
    close,
    destroy() {
      clearTimeout(toastTimer);
      panel.remove();
      toast.remove();
      buttons.clear();
    },
  };
}
