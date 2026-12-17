// Service worker da Escola Aquática: a app abre no piso da piscina sem rede.
// - Páginas: rede primeiro; sem rede, a última cópia dessa página (ou do início).
// - Ficheiros da app (/assets, com hash no nome) e ilustrações: cache primeiro.
// - Funções de servidor (/_serverFn) e autenticação (/api): nunca vão para a cache;
//   os dados offline ficam no localStorage (offlineCache.js) e as escritas na fila.
const VERSION = "v1";
const PAGES = `escola-paginas-${VERSION}`;
const STATIC = `escola-ficheiros-${VERSION}`;
const SHELL = "/";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((cache) => cache.add(SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isStatic = (url) =>
  url.pathname.startsWith("/assets/") || url.pathname.startsWith("/exercicios/") || /\.(woff2?|png|webp|jpe?g|svg|ico)$/.test(url.pathname);

async function pageFromNetwork(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    // Só guarda páginas boas; nunca redireções (ex.: para o login) nem erros.
    if (response.ok && response.type === "basic" && !response.redirected) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (await cache.match(SHELL));
    if (cached) return cached;
    throw error;
  }
}

async function staticFromCache(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") return event.respondWith(pageFromNetwork(request));
  if (isStatic(url)) return event.respondWith(staticFromCache(request));
});

// Ao sair (logout.js), a app pede para apagar as páginas guardadas deste dispositivo.
self.addEventListener("message", (event) => {
  if (event.data === "clear-pages") event.waitUntil(caches.delete(PAGES));
});
