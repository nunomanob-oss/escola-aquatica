import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'

function isApproved(user: { approved?: boolean | null }) {
  return user.approved !== false
}

// Sessão atual (ou null), lida dos cookies do pedido.
// Contas não aprovadas são tratadas como sem sessão.
export const getSessionFn = createServerFn({ method: 'GET' }).handler(async () => {
  const { auth } = await import('./auth')
  const session = await auth.api.getSession({ headers: getRequest().headers })
  if (!session) return null
  if (!isApproved(session.user as { approved?: boolean | null })) {
    await auth.api.signOut({ headers: getRequest().headers }).catch(() => undefined)
    return null
  }
  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
    },
  }
})
