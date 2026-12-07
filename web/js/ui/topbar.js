// Cabeçalho do site: além do título e do selo do modo, cada tela pode pôr
// uma ação (ex.: "Baixar app") e uma faixa extra (ex.: o placar). O
// cabeçalho fica fora da área que rola, então o que estiver nele continua
// visível enquanto a pessoa arrasta a lista de jogos.
import { h } from './dom.js';

/** Troca a ação e a faixa do cabeçalho (sem argumentos: limpa). */
export function setTopbar({ action = null, strip = null } = {}) {
  const bar = document.querySelector('.topbar');
  if (!bar) return;
  bar.querySelector('.top-action')?.remove();
  bar.querySelector('.top-strip')?.remove();
  bar.classList.toggle('has-action', !!action);
  bar.classList.toggle('has-strip', !!strip);
  if (action) bar.querySelector('.topbar-row').append(h('div', { class: 'top-action' }, action));
  if (strip) bar.append(h('div', { class: 'top-strip' }, strip));
}
