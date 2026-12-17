// Regras do db:reset (apaga TODOS os dados): testadas em tests/reset-guard.test.ts.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', 'db', 'postgres'])
export const CONFIRM_FLAG = '--confirmar-apagar-tudo'

// Devolve a razão para recusar o reset, ou null se pode avançar.
export function resetBlockedReason(env: Record<string, string | undefined>, args: string[]) {
  if ((env.NODE_ENV ?? '').trim().toLowerCase() === 'production') {
    return 'Recusado: NODE_ENV=production. O db:reset nunca corre em produção.'
  }
  let host: string
  try {
    host = new URL(env.DATABASE_URL ?? '').hostname
  } catch {
    return 'DATABASE_URL não está definida ou é inválida. Copia .env.example para .env.'
  }
  if (!host) return 'DATABASE_URL não está definida ou é inválida. Copia .env.example para .env.'
  if (!LOCAL_HOSTS.has(host) && !args.includes(CONFIRM_FLAG)) {
    return `A base ${host} não é local. Para apagar tudo mesmo assim: npm run db:reset -- ${CONFIRM_FLAG}`
  }
  return null
}
