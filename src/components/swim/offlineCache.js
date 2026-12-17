// Cache local (localStorage) para a app funcionar no piso da piscina sem rede.

export const CACHE_KEYS = {
  levels: "swim_cache_levels",
  exercises: "swim_cache_exercises",
  contents: "swim_cache_contents",
  sheets: "swim_cache_sheets",
  summaries: "swim_cache_summaries",
  publicSettings: "swim_cache_public_settings",
  user: "swim_cache_user",
};

export function readCache(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem espaço ou armazenamento bloqueado: a app continua só com a rede.
  }
}

export function removeCache(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignorar
  }
}

// Erros de rede: o pedido não chegou ao servidor (sem ligação, fetch falhou, status 0).
// Recusas do servidor (sem permissão, registo não encontrado…) chegam com mensagem e não
// são erros de rede: não vão para a fila offline, para o utilizador ver logo o aviso.
const NETWORK_MESSAGE = /failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet|timeout/i;

export function isNetworkError(error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (!error) return true;
  if (error.status === 0) return true;
  if (typeof error.status === "number") return false;
  return error instanceof TypeError || NETWORK_MESSAGE.test(String(error.message || ""));
}

export function isOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

// Lê todas as páginas de uma entidade (cursor), para guardar a lista completa em cache.
export async function fetchAll(entity, query = {}, sort) {
  const items = [];
  let cursor = null;
  do {
    // A ordenação vai em todas as páginas, para a paginação ser estável.
    const options = { limit: 500, ...(sort ? { sort } : {}), ...(cursor ? { cursor } : {}) };
    const res = await entity.filter(query, options);
    const page = Array.isArray(res) ? res : res.items || [];
    items.push(...page);
    cursor = Array.isArray(res) ? null : res.next_cursor || null;
  } while (cursor);
  return items;
}

// Rede primeiro; se o pedido falhar, devolve a última cópia guardada (se existir).
export async function loadWithCache(key, loader) {
  try {
    const data = await loader();
    writeCache(key, data);
    return data;
  } catch (error) {
    const cached = readCache(key, null);
    if (cached) return cached;
    throw error;
  }
}
