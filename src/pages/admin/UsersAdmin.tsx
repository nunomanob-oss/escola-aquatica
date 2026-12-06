import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, RefreshCw, ShieldCheck, ShieldOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  listAdminUsers,
  setUserApproved,
  type AdminUserRow,
} from '@/server/admin-users'

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('pt-PT', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function UsersAdmin({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await listAdminUsers()
      setUsers(rows)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível carregar utilizadores')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const pendingCount = users.filter((u) => !u.approved).length

  const setApproved = async (user: AdminUserRow, approved: boolean) => {
    setBusyId(user.id)
    try {
      await setUserApproved({ data: { userId: user.id, approved } })
      setUsers((prev) =>
        prev.map((row) => (row.id === user.id ? { ...row, approved } : row)),
      )
      toast.success(
        approved ? `${user.email} aprovado` : `Acesso revogado para ${user.email}`,
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Operação falhou')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Utilizadores</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Aprova contas novas ou revoga o acesso. Contas pendentes não conseguem entrar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={pendingCount ? 'destructive' : 'secondary'}>
            {pendingCount} pendente{pendingCount === 1 ? '' : 's'}
          </Badge>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            Atualizar
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-white/10 glass">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_auto_auto_auto] gap-3 border-b border-border px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground md:grid">
          <span>Nome</span>
          <span>Email</span>
          <span>Papel</span>
          <span>Estado</span>
          <span className="text-right">Ações</span>
        </div>

        {loading && users.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-4 py-16 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />A carregar…
          </div>
        ) : users.length === 0 ? (
          <div className="px-4 py-16 text-center text-sm text-muted-foreground">
            Ainda não há utilizadores.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {users.map((user) => {
              const isSelf = user.id === currentUserId
              const busy = busyId === user.id
              return (
                <li
                  key={user.id}
                  className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_auto_auto_auto] md:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {user.name}
                      {isSelf ? <span className="text-muted-foreground"> (tu)</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground md:hidden">{user.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Criado {formatDate(user.createdAt)}
                    </p>
                  </div>
                  <p className="hidden truncate text-sm text-muted-foreground md:block">{user.email}</p>
                  <div>
                    <Badge variant="outline">{user.role}</Badge>
                  </div>
                  <div>
                    <Badge variant={user.approved ? 'secondary' : 'destructive'}>
                      {user.approved ? 'Aprovado' : 'Pendente'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap justify-start gap-2 md:justify-end">
                    {user.approved ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy || isSelf}
                        onClick={() => void setApproved(user, false)}
                      >
                        {busy ? <Loader2 className="animate-spin" /> : <ShieldOff />}
                        Revogar
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => void setApproved(user, true)}
                      >
                        {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                        Aprovar
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
