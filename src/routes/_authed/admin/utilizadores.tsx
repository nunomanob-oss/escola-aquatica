import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import UsersAdmin from '@/pages/admin/UsersAdmin'

export const Route = createFileRoute('/_authed/admin/utilizadores')({
  ssr: false,
  component: UsersAdminRoute,
})

const adminRoute = getRouteApi('/_authed/admin')

function UsersAdminRoute() {
  const { session } = adminRoute.useRouteContext()
  return <UsersAdmin currentUserId={session.user.id} />
}
