// Descobre automaticamente onde o jogo está rodando.
//
//  - "local":  site estático (GitHub Pages, arquivo aberto direto, etc.).
//              Só dá para jogar todos na mesma tela.
//  - "host":   dentro do app Android (ou no servidor de desenvolvimento,
//              aberto no próprio PC). Este aparelho cria a sala.
//  - "player": navegador de um amigo que abriu o endereço da sala
//              (ex.: http://192.168.0.12:8080) na mesma rede Wi-Fi.
//
// Como funciona: o servidor da sala (app Android ou server/dev-server.mjs)
// responde em /pq-info.json. Um site estático não tem esse arquivo.
// Se o servidor existe e a página foi aberta pelo próprio aparelho
// (localhost / 127.0.0.1), somos o host; caso contrário, somos jogador.

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export async function detectEnvironment() {
  const params = new URLSearchParams(location.search);
  const forced = params.get('modo');
  const isGithubPages = location.hostname.endsWith('.github.io');

  // No GitHub Pages nunca existe servidor de sala: nem tenta consultar.
  if (isGithubPages || location.protocol === 'file:') {
    return { mode: 'local', isGithubPages, isApp: false, server: null };
  }

  const server = await fetchServerInfo();
  if (!server || forced === 'local') {
    return { mode: 'local', isGithubPages, isApp: false, server };
  }

  const isLoopback = LOOPBACK.has(location.hostname);
  let mode = isLoopback ? 'host' : 'player';
  // Útil para testar no PC: http://localhost:8080/?modo=jogador
  if (forced === 'jogador') mode = 'player';

  return { mode, isGithubPages: false, isApp: !!server.app, server };
}

async function fetchServerInfo() {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch('pq-info.json', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const info = await res.json();
    return info && info.server === 'plano-quadrante' ? info : null;
  } catch {
    return null;
  }
}

// Link para o APK mais recente publicado nas Releases do GitHub.
// No GitHub Pages o endereço é <dono>.github.io/<repositorio>/, então
// o repositório é descoberto pela própria URL (funciona em forks).
export function apkDownloadUrl() {
  const fallback = { owner: 'AlerrandroV', repo: 'Plano-Quadrante' };
  let { owner, repo } = fallback;
  if (location.hostname.endsWith('.github.io')) {
    owner = location.hostname.split('.')[0];
    const first = location.pathname.split('/').filter(Boolean)[0];
    repo = first || `${owner}.github.io`;
  }
  return {
    apk: `https://github.com/${owner}/${repo}/releases/latest/download/plano-quadrante.apk`,
    releases: `https://github.com/${owner}/${repo}/releases/latest`,
  };
}

/** Compara versões "0.1.25" (true se `a` for mais nova que `b`). */
export function isNewer(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(Number);
  const pb = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

/**
 * Versão mais nova publicada nas Releases (precisa de internet; sem ela,
 * devolve null em silêncio). { version: '0.1.26', apk, page }
 */
export async function latestRelease() {
  const { owner, repo } = { owner: 'AlerrandroV', repo: 'Plano-Quadrante' };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/releases/latest`, {
      cache: 'no-store', signal: ctrl.signal, headers: { Accept: 'application/vnd.github+json' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const rel = await res.json();
    const asset = (rel.assets || []).find((a) => a.name.endsWith('.apk'));
    if (!rel.tag_name || !asset) return null;
    return { version: rel.tag_name.replace(/^v/, ''), apk: asset.browser_download_url, page: rel.html_url };
  } catch {
    return null;
  }
}

// ------------------------------------------------- app Android x navegador
const APP_PACKAGE = 'io.github.alerrandrov.planoquadrante';

/** Ponte com o app Android (window.PQAndroid), ou null fora do app. */
export function appBridge() {
  const b = window.PQAndroid;
  return b && typeof b.home === 'function' ? b : null;
}

/** Esta página está dentro do app (WebView marcada no "user agent")? */
export function isInApp() {
  return /PlanoQuadranteApp/.test(navigator.userAgent) && !!appBridge();
}

export function isAndroidBrowser() {
  return /Android/i.test(navigator.userAgent) && !isInApp();
}

/**
 * Link que abre esta sala no app, se ele estiver instalado. Sem o app, o
 * Chrome volta para `fallback` (a mesma sala, no navegador).
 */
export function openInAppUrl(roomUrl, fallback) {
  return `intent://sala/?u=${encodeURIComponent(roomUrl)}#Intent;scheme=planoquadrante;package=${APP_PACKAGE};`
    + `S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
}
