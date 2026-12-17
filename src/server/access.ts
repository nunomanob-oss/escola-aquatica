// Regras de acesso, sem base de dados (testadas em tests/access.test.ts).
import { demoAccountsAllowed, isDemoEmail } from '@/lib/demo-accounts'

type SessionUser = { id: string; role?: string | null; approved?: boolean | null; email?: string | null }
type Env = Record<string, string | undefined>

// Devolve a razão para recusar o pedido, ou null se o utilizador pode usar a API.
export function sessionProblem(user: SessionUser | null | undefined, env: Env = process.env) {
  if (!user) return 'Não autenticado'
  // Contas demo têm palavras-passe públicas: em produção valem como sem sessão.
  if (!demoAccountsAllowed(env) && isDemoEmail(user.email)) return 'Não autenticado'
  if (user.approved === false) return 'Conta pendente de aprovação'
  return null
}

// Cada professor só altera ou apaga o que criou; o admin pode tudo.
// Registos sem autor (biblioteca técnica e exemplos do programa CFP) só o admin altera.
export function canModify(existing: { createdById?: string | null }, user: { id: string; role?: string | null }) {
  if (user.role === 'admin') return true
  return Boolean(existing.createdById) && existing.createdById === user.id
}

// Um professor não pode fazer passar um exercício seu por um do programa do clube ou da biblioteca.
export function guardExerciseFields(values: Record<string, unknown>, user: { role?: string | null }) {
  if (user.role === 'admin') return values
  return { ...values, isCustom: true, source: null }
}
