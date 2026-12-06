import { createFileRoute } from '@tanstack/react-router'
import Piscina from '@/pages/Piscina'

export const Route = createFileRoute('/_authed/piscina')({ ssr: false, component: Piscina })
