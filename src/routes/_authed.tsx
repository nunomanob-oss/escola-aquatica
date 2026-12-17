import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionFn } from '@/lib/session'
import { browserSessionStorage, resolveSession } from '@/lib/offline-session'
import OfflineSync from '@/components/swim/OfflineSync'

// Layout de tudo o que exige login. Sem sessão, envia para /login.
// Sem rede, entra com a última sessão confirmada neste dispositivo (o servidor volta a
// verificar tudo quando houver rede).
export const Route = createFileRoute('/_authed')({
  ssr: false,
  beforeLoad: async () => {
    const session = await resolveSession(() => getSessionFn(), browserSessionStorage)
    if (!session) throw redirect({ to: '/login' })
    return { session }
  },
  component: AuthedLayout,
})

function AuthedLayout() {
  const { session } = Route.useRouteContext()
  return (
    <>
      <OfflineSync userId={session.user.id} />
      <Outlet />
    </>
  )
}
