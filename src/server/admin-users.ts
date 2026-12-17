import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { sendMail } from './mailer'
import { UserError, safely } from './errors'
import { sessionProblem } from './access'

const server = () =>
  Promise.all([import('@/db'), import('@/lib/auth')]).then(([d, a]) => ({
    db: d.db,
    schema: d.schema,
    auth: a.auth,
  }))

async function requireAdmin() {
  const { auth } = await server()
  const session = await auth.api.getSession({ headers: getRequest().headers })
  const problem = sessionProblem(session?.user as Parameters<typeof sessionProblem>[0])
  if (problem) throw new UserError(problem)
  const user = session!.user as { id: string; role?: string; approved?: boolean }
  if (user.role !== 'admin') throw new UserError('Sem permissão de administrador')
  return user
}

export type AdminUserRow = {
  id: string
  name: string
  email: string
  role: string
  approved: boolean
  createdAt: string
}

export const listAdminUsers = createServerFn({ method: 'GET' }).handler(() => safely('listAdminUsers', async () => {
  await requireAdmin()
  const { db, schema } = await server()
  const rows = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      role: schema.user.role,
      approved: schema.user.approved,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .orderBy(asc(schema.user.approved), asc(schema.user.createdAt))

  return rows.map(
    (row): AdminUserRow => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      approved: row.approved,
      createdAt: row.createdAt.toISOString(),
    }),
  )
}))

const setApprovedInput = z.object({
  userId: z.string().min(1),
  approved: z.boolean(),
})

export const setUserApproved = createServerFn({ method: 'POST' })
  .validator(setApprovedInput)
  .handler(({ data }) => safely('setUserApproved', async () => {
    const admin = await requireAdmin()
    if (data.userId === admin.id && data.approved === false) {
      throw new UserError('Não podes revogar o acesso da tua própria conta')
    }

    const { db, schema } = await server()
    const [existing] = await db
      .select({ id: schema.user.id, email: schema.user.email, name: schema.user.name, approved: schema.user.approved })
      .from(schema.user)
      .where(eq(schema.user.id, data.userId))
      .limit(1)

    if (!existing) throw new UserError('Utilizador não encontrado')

    await db
      .update(schema.user)
      .set({ approved: data.approved, updatedAt: new Date() })
      .where(eq(schema.user.id, data.userId))

    if (!data.approved) {
      await db.delete(schema.session).where(eq(schema.session.userId, data.userId))
    }

    if (data.approved && !existing.approved) {
      const base = process.env.BETTER_AUTH_URL || ''
      await sendMail({
        to: existing.email,
        subject: 'A tua conta foi aprovada — Escola Aquática',
        intro: `Olá ${existing.name || ''},\n\nA tua conta na Escola Aquática foi aprovada. Já podes entrar.`.trim(),
        action: base ? { label: 'Entrar', url: `${base}/login` } : undefined,
      })
    }

    return {
      id: existing.id,
      email: existing.email,
      approved: data.approved,
    }
  }))
