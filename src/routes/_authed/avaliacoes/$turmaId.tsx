import { createFileRoute } from '@tanstack/react-router'
import AvaliacaoTurma from '@/pages/AvaliacaoTurma'

export const Route = createFileRoute('/_authed/avaliacoes/$turmaId')({ ssr: false, component: TurmaRoute })

function TurmaRoute() {
  const { turmaId } = Route.useParams()
  return <AvaliacaoTurma turmaId={turmaId} />
}
