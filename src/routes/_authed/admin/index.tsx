import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/admin/')({
  ssr: false,
  beforeLoad: () => {
    throw redirect({ to: '/admin/utilizadores' })
  },
})
