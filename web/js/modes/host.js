// SALA (app Android, ou servidor de desenvolvimento no PC).
// Este aparelho é o MESTRE DA SALA: mostra o QR code, escolhe o jogo,
// decide quem joga e quem assiste, guarda o placar e é a "autoridade" da
// partida (valida as jogadas e envia a cada um o que ele pode ver).
import { connectRelay } from '../net/relay-client.js';
import { h, mount, store } from '../ui/dom.js';
import { leaveFocus, menuButton } from '../ui/fullscreen.js';
import { ask, disclosure } from '../ui/modal.js';
import { GAMES, getGame, defaultOptions, optionsText } from '../games/index.js';
import { catalog, colorButton, gameArt, scoreboard, openScoreboard, recordResult, pawnBadge, optionsPicker } from '../ui/platform.js';
import { firstFree, isColor } from '../ui/colors.js';
import { BOT_LEVELS, levelLabel, hasBot } from '../bots/index.js';
import { botDriver } from '../bots/driver.js';
import { createChat, cleanChat, chatLimiter, CHAT_KEEP } from '../ui/chat.js';

const HOST_ID = 'host';
const SAVE_KEY = 'pq-room';

export function startHost(root, env, { onExit = null } = {}) {
  let info = env.server;
  const host = { id: HOST_ID, name: store.get('pq-name', 'Mestre'), color: store.get('pq-color', 'azul'), role: 'play', online: true, host: true };
  const clients = new Map(); // id -> { id, name, color, role, online }
  const robots = new Map();  // id -> { id, name, color, role, online: true, bot: nível }
  let gameId = store.get('pq-room-game', GAMES[0].id);
  const gameOpts = {}; // { [gameId]: { opção: escolha } } (ex.: dominó batida/pontos)
  const optsOf = (id) => ({ ...defaultOptions(getGame(id)), ...(gameOpts[id] || {}) });
  let match = null;          // { gameId, state, recorded }
  const scores = new Map();  // id -> { id, name, color, wins, games }
  let tab = 'convidar';
  let exited = false;
  const statusEl = h('span', { class: 'status' });
  let chatLog = [];          // mensagens do chat da sala
  let chatSeq = 0;
  const chatAllowed = chatLimiter();

  restore();
  const chat = createChat({ meId: HOST_ID, onSend: (text) => postChat(host, text) });
  chat.setLog(chatLog);

  // Os robôs da sala rodam AQUI, no aparelho do mestre.
  let driver = null;
  function kickBots() {
    if (!match) { driver?.stop(); driver = null; return; }
    if (!driver || driver.gameId !== match.gameId) {
      driver?.stop();
      const bots = new Map([...robots.values()].map((r) => [r.id, r.bot]));
      driver = botDriver({
        gameId: match.gameId, bots,
        getState: () => match?.state,
        apply: (id, action) => { if (match) { applyAction(id, action); syncAll(); } },
      });
      driver.gameId = match.gameId;
    }
    driver.kick();
  }

  function addRobot(level) {
    const n = [...robots.values()].filter((r) => r.bot === level).length + 1;
    const id = `robo-${level}-${Date.now().toString(36)}`;
    const r = { id, name: `Robô ${levelLabel(level)}${n > 1 ? ` ${n}` : ''}`, color: null, role: defaultRole(), online: true, bot: level };
    r.color = firstFree(takenBy(id));
    robots.set(id, r);
  }

  const relay = connectRelay({ role: 'host', onStatus: setStatus, onMessage: handleRelay });

  // ------------------------------------------------------------ membros
  const members = () => [host, ...clients.values(), ...robots.values()];
  const online = () => members().filter((m) => m.online);
  const game = () => getGame(gameId) || GAMES[0];
  const takenBy = (id) => members().filter((m) => m.id !== id && m.online).map((m) => m.color);
  const inMatch = (id) => !!match?.state.players.some((p) => p.id === id);

  function defaultRole() {
    const playing = online().filter((m) => m.role === 'play').length;
    return !match && playing < game().meta.maxPlayers ? 'play' : 'watch';
  }

  // --------------------------------------------------------------- rede
  function handleRelay(msg) {
    switch (msg.t) {
      case 'clients':
        for (const c of clients.values()) c.online = false;
        for (const c of msg.list) join(c.id, c.name);
        break;
      case 'join':
        join(msg.id, msg.name);
        break;
      case 'leave': {
        const c = clients.get(msg.id);
        if (!c) return;
        c.online = false;
        if (!inMatch(msg.id) && !scores.has(msg.id)) clients.delete(msg.id);
        break;
      }
      case 'msg':
        handlePlayer(msg.id, msg.data);
        break;
      default:
        return;
    }
    syncAll();
  }

  function join(id, name) {
    const known = clients.get(id);
    if (known) { known.online = true; known.name = clean(name) || known.name; return; }
    const c = { id, name: clean(name) || 'Jogador', color: null, role: defaultRole(), online: true };
    c.color = firstFree(takenBy(id));
    clients.set(id, c);
  }

  function handlePlayer(id, data) {
    if (!data || typeof data !== 'object') return;
    const c = clients.get(id);
    if (!c) return;
    if (data.type === 'hello') {
      if (typeof data.name === 'string') c.name = clean(data.name) || c.name;
      // Cor das peças: só se ninguém mais estiver com ela.
      if (isColor(data.color) && !takenBy(id).includes(data.color)) c.color = data.color;
      // Quem chega (ou reconecta) recebe a conversa até aqui.
      relay.send({ t: 'send', to: id, data: { type: 'chat', all: chatLog } });
      if (match && inMatch(id) && match.state.phase !== 'over') {
        // Durante a partida, o nome muda, mas a cor fica a da partida.
        match.state = { ...match.state, players: match.state.players.map((p) => (p.id === id ? { ...p, name: c.name } : p)) };
      }
    } else if (data.type === 'chat') {
      postChat(c, data.text);
    } else if (data.type === 'action' && match) {
      applyAction(id, data.action);
    }
  }

  /** Mensagem nova no chat: o mestre numera e repassa a todos. */
  function postChat(member, text) {
    const t = cleanChat(text);
    if (!t || !chatAllowed(member.id)) return;
    const msg = { n: ++chatSeq, id: member.id, name: member.name, color: member.color, text: t, at: Date.now() };
    chatLog = [...chatLog, msg].slice(-CHAT_KEEP);
    relay.send({ t: 'broadcast', data: { type: 'chat', add: msg } });
    chat.add(msg);
    persist();
  }

  function applyAction(playerId, action) {
    const g = getGame(match.gameId);
    const next = g.act(match.state, playerId, action);
    if (!next) return;
    match.state = next;
    const result = g.outcome(next);
    if (result && !match.recorded) {
      recordResult(scores, next.players, result.winners);
      match.recorded = true;
    } else if (!result) {
      match.recorded = false; // "jogar de novo" começou outra partida
    }
    persist();
  }

  function scoreList() {
    return [...scores.values()];
  }

  // Conta para o app quem é o mestre e qual o jogo: vai no anúncio da sala
  // na rede (tela "Entrar numa sala" dos outros celulares).
  let lastInfo = '';
  function announce() {
    const g = match ? getGame(match.gameId) : game();
    const info = JSON.stringify({ name: host.name, game: g.name, count: online().length });
    if (info === lastInfo) return;
    lastInfo = info;
    relay.send({ t: 'info', data: JSON.parse(info) });
  }

  function syncAll() {
    announce();
    for (const c of clients.values()) syncOne(c.id);
    persist();
    draw();
    kickBots();
  }

  function syncOne(id) {
    if (!clients.get(id)?.online) return;
    if (match) {
      const g = getGame(match.gameId);
      relay.send({ t: 'send', to: id, data: {
        type: 'state', you: id, gameId: match.gameId, playing: inMatch(id),
        view: g.view(match.state, inMatch(id) ? id : null), scores: scoreList(),
      } });
    } else {
      relay.send({ t: 'send', to: id, data: {
        type: 'lobby', you: id, gameId, options: optsOf(gameId),
        members: online().map(({ id: mid, name, color, role, host: isHost }) => ({ id: mid, name, color, role, host: !!isHost })),
        scores: scoreList(),
      } });
    }
  }

  /** Troca o jogo; quem passar das vagas do novo jogo passa a assistir. */
  function selectGame(id) {
    gameId = id;
    store.set('pq-room-game', gameId);
    let seats = game().meta.maxPlayers;
    for (const m of online()) {
      if (m.role !== 'play') continue;
      if (seats > 0) seats -= 1;
      else m.role = 'watch';
    }
  }

  // ---------------------------------------------------------- partida
  function lineup() {
    return online().filter((m) => m.role === 'play').slice(0, game().meta.maxPlayers);
  }

  function startMatch() {
    const g = game();
    const players = lineup().map(({ id, name, color }) => ({ id, name, color }));
    if (players.length < g.meta.minPlayers) return;
    match = { gameId: g.id, state: g.setup(players, optsOf(g.id)), recorded: false };
    driver?.stop(); driver = null; // robôs da partida nova
    syncAll();
  }

  async function backToLobby() {
    if (match && match.state.phase !== 'over' && !getGame(match.gameId).outcome(match.state)
      && !(await ask('Encerrar a partida e voltar à sala?'))) return;
    match = null;
    for (const [id, c] of clients) if (!c.online && !scores.has(id)) clients.delete(id);
    syncAll();
  }

  // Se a página recarregar (ex.: app voltou do segundo plano), recupera tudo.
  function persist() {
    store.set(SAVE_KEY, JSON.stringify({
      at: Date.now(), gameId, gameOpts, match, scores: scoreList(), chat: chatLog,
      clients: [...clients.values()].map(({ id, name, color, role }) => ({ id, name, color, role })),
      robots: [...robots.values()],
    }));
  }
  function restore() {
    try {
      const saved = JSON.parse(store.get(SAVE_KEY, 'null'));
      if (!saved || Date.now() - saved.at > 6 * 60 * 60 * 1000) return;
      if (getGame(saved.gameId)) gameId = saved.gameId;
      Object.assign(gameOpts, saved.gameOpts || {});
      for (const r of saved.scores || []) scores.set(r.id, r);
      if (Array.isArray(saved.chat)) { chatLog = saved.chat.slice(-CHAT_KEEP); chatSeq = chatLog.reduce((m, x) => Math.max(m, x.n || 0), 0); }
      for (const c of saved.clients || []) clients.set(c.id, { ...c, online: false });
      for (const r of saved.robots || []) robots.set(r.id, { ...r, online: true });
      if (saved.match && getGame(saved.match.gameId) && Date.now() - saved.at < 30 * 60 * 1000) match = saved.match;
    } catch { /* ignora */ }
  }

  // ------------------------------------------------------- interface
  function setStatus(s) {
    statusEl.textContent = s === 'open' ? '● Sala aberta' : s === 'reconnecting' ? '● Reconectando…' : '● Abrindo sala…';
    statusEl.className = 'status ' + s;
  }

  function draw() {
    if (exited) return;
    if (match) drawGame();
    else drawLobby();
  }

  function drawLobby() {
    leaveFocus();
    const g = game();
    const urls = info?.lanUrls ?? [];
    const playing = lineup();
    const wanting = online().filter((m) => m.role === 'play').length;
    const canStart = playing.length >= g.meta.minPlayers;

    const invite = h('section', { class: 'card', 'data-sec': 'convidar' },
      h('div', { class: 'card-head' }, h('h2', {}, 'Convidar'),
        info?.code ? h('span', { class: 'room-code-tag', 'aria-label': `Código da sala ${info.code}` }, 'Código ', h('b', {}, info.code)) : null),
      urls.length
        ? h('div', { class: 'invite' },
          qr(urls[0]),
          h('div', { class: 'invite-text' },
            h('p', {}, 'Amigos no ', h('strong', {}, 'mesmo Wi-Fi'), ' ou no seu hotspot leem o QR ou digitam:'),
            h('p', { class: 'address' }, urls[0]),
            urls.length > 1 ? disclosure('Outros endereços', h('ul', {}, urls.slice(1).map((u) => h('li', {}, u)))) : null,
            info?.code ? h('p', { class: 'small muted' }, 'Quem tem o app: "Entrar numa sala" e o código ', h('b', { class: 'gold' }, info.code), '.') : null,
            h('button', { class: 'btn ghost', onclick: refreshInfo }, 'Atualizar endereço')))
        : [h('p', { class: 'warn' }, 'Nenhuma rede encontrada. Conecte-se a um Wi-Fi ou ligue o hotspot e toque em "Atualizar".'),
          h('button', { class: 'btn ghost', onclick: refreshInfo }, 'Atualizar endereço')]);

    const people = h('section', { class: 'card', 'data-sec': 'jogadores' },
      h('h2', {}, 'Jogadores'),
      h('div', { class: 'row' },
        colorButton({ value: host.color, taken: takenBy(HOST_ID), onPick: (c) => { host.color = c; store.set('pq-color', c); syncAll(); } }),
        h('input', {
          type: 'text', maxLength: 20, value: host.name, 'aria-label': 'Seu nome',
          onchange: (e) => { host.name = clean(e.target.value) || 'Mestre'; store.set('pq-name', host.name); syncAll(); },
        })),
      h('ul', { class: 'member-list' }, online().map((m) => h('li', { class: `team-${m.color}` },
        pawnBadge(m.color),
        h('span', { class: 'member-name' }, m.name, m.host ? h('span', { class: 'tag' }, 'mestre') : null),
        h('button', {
          class: 'px-btn small role ' + m.role,
          onclick: () => { m.role = m.role === 'play' ? 'watch' : 'play'; syncAll(); },
          'aria-label': `${m.name}: ${m.role === 'play' ? 'joga' : 'assiste'}. Tocar para trocar.`,
        }, m.role === 'play' ? 'Joga' : 'Assiste'),
        m.bot ? h('button', {
          class: 'icon-btn', 'aria-label': `Remover ${m.name}`,
          onclick: () => { robots.delete(m.id); syncAll(); },
        }, 'X') : null))),
      hasBot(g.id) ? h('div', { class: 'seg add-bot', role: 'group', 'aria-label': 'Adicionar robô' },
        h('span', { class: 'seg-label' }, '+ Robô'),
        BOT_LEVELS.map((l) => h('button', { class: 'px-btn small', onclick: () => { addRobot(l.id); syncAll(); } }, l.label))) : null,
      h('p', { class: 'muted hint' }, 'Toque em Joga/Assiste para decidir quem joga. Quem assiste vê a partida ao vivo.'));

    const pick = h('section', { class: 'card', 'data-sec': 'jogo' },
      h('h2', {}, 'Jogo da vez'),
      catalog({ selectedId: g.id, onPick: (x) => { selectGame(x.id); syncAll(); } }),
      optionsPicker(g, optsOf(g.id), (v) => { gameOpts[g.id] = v; syncAll(); }));

    const board = h('div', { 'data-sec': 'placar' },
      scoreboard(scoreList(), { title: 'Placar da sala' }));

    const tabs = [['convidar', 'Convidar'], ['jogadores', `Pessoas ${online().length}`], ['jogo', 'Jogo'], ['placar', 'Placar']];
    const status = !canStart
      ? `${g.name}: ${g.meta.minPlayers - playing.length === 1 ? 'falta 1 jogador' : `faltam ${g.meta.minPlayers - playing.length} jogadores`}.`
      : wanting > g.meta.maxPlayers
        ? `${g.name}: só ${g.meta.maxPlayers} jogam; os outros assistem.`
        : `${g.name}${g.options ? ` (${optionsText(g, optsOf(g.id))})` : ''} · ${playing.map((p) => p.name).join(' x ')}`;

    mount(root,
      h('div', { class: 'toolbar' },
        onExit ? h('button', { class: 'px-btn small back', onclick: exitRoom }, 'Menu') : h('span'),
        h('span', { class: 'tools' }, statusEl, chat.button())),
      h('nav', { class: 'tabs', 'aria-label': 'Seções da sala' }, tabs.map(([id, label]) => h('button', {
        class: 'tab' + (tab === id ? ' on' : ''), 'aria-pressed': String(tab === id),
        onclick: () => { tab = id; drawLobby(); },
      }, label))),
      h('div', { class: 'lobby room', 'data-tab': tab }, invite, people, pick, board),
      h('div', { class: 'room-footer' },
        gameArt(g, 'game-art tiny'),
        h('p', { class: 'room-status' }, status),
        h('button', { class: 'btn', disabled: !canStart, onclick: startMatch }, 'Começar')));
  }

  async function exitRoom() {
    if (clients.size && !(await ask('Fechar a sala? Os jogadores conectados vão sair.'))) return;
    exited = true;
    chat.destroy();
    driver?.stop();
    relay.close();
    onExit();
  }

  function drawGame() {
    const g = getGame(match.gameId);
    const area = h('section', { class: 'game' });
    const offline = match.state.players.filter((p) => p.id !== HOST_ID && !robots.has(p.id) && !clients.get(p.id)?.online);
    const watching = online().filter((m) => !inMatch(m.id)).length;
    mount(root,
      h('div', { class: 'toolbar' },
        h('button', { class: 'px-btn small back', onclick: backToLobby }, 'Sala'),
        h('span', { class: 'tools' },
          watching ? h('span', { class: 'status' }, `Assistindo: ${watching}`) : null,
          chat.button(),
          menuButton([{ label: 'Placar da sala', onClick: () => openScoreboard(scoreList()) }]))),
      offline.length ? h('p', { class: 'warn' }, `Desconectado: ${offline.map((p) => p.name).join(', ')}`) : null,
      area);
    const me = inMatch(HOST_ID) ? HOST_ID : null;
    g.render(area, g.view(match.state, me), {
      me, shared: false, bots: new Set(robots.keys()),
      send(action) { if (me) { applyAction(HOST_ID, action); syncAll(); } },
    });
  }

  async function refreshInfo() {
    try {
      const res = await fetch('pq-info.json', { cache: 'no-store' });
      info = await res.json();
    } catch { /* mantém o anterior */ }
    draw();
  }

  setStatus('connecting');
  draw();
}

function clean(name) {
  return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

function qr(text) {
  /* global qrcode */
  if (typeof qrcode !== 'function') return null;
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const wrap = h('div', { class: 'qr' });
  wrap.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  return wrap;
}
