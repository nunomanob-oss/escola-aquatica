// Sessão para o piso da piscina sem rede: com rede manda sempre o servidor;
// sem rede usa a última sessão confirmada neste dispositivo (apagada ao sair, ver logout.js).
import { isNetworkError } from '@/components/swim/offlineCache'

export type CachedSession = { user: { id: string; name: string; email: string; role?: string | null } }

type Storage = { read: () => unknown; write: (value: CachedSession) => void; clear: () => void }

function isValid(value: unknown): value is CachedSession {
  const user = (value as CachedSession | null)?.user
  return Boolean(user && typeof user.id === 'string' && user.id && typeof user.name === 'string')
}

export async function resolveSession(fetchSession: () => Promise<CachedSession | null>, storage: Storage) {
  try {
    const session = await fetchSession()
    if (session) storage.write(session)
    else storage.clear()
    return session
  } catch (error) {
    if (!isNetworkError(error)) throw error
    const cached = storage.read()
    return isValid(cached) ? cached : null
  }
}

export const SESSION_CACHE_KEY = 'swim_session'

export const browserSessionStorage: Storage = {
  read: () => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_CACHE_KEY) || 'null')
    } catch {
      return null
    }
  },
  write: (value) => {
    try {
      localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(value))
    } catch {
      // Sem armazenamento: sem rede pede login.
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(SESSION_CACHE_KEY)
    } catch {
      // ignorar
    }
  },
}
