// Contas de demonstração (admin@escola.local, instrutor@escola.local): só para local e testes.
// Em produção o seed não as cria e o login com elas é recusado (ver src/lib/auth.ts).
export const DEMO_EMAIL_DOMAIN = '@escola.local'

type Env = Record<string, string | undefined>

export function isProductionEnv(env: Env = process.env) {
  return (env.NODE_ENV ?? '').trim().toLowerCase() === 'production'
}

export function demoAccountsAllowed(env: Env = process.env) {
  return !isProductionEnv(env)
}

export function isDemoEmail(email: string | null | undefined) {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith(DEMO_EMAIL_DOMAIN)
}
