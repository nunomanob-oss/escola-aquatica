import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { and, asc, desc, eq, getTableColumns, type SQL } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import * as schema from '@/db/schema'
import { UserError, safely } from './errors'
import { canModify, guardExerciseFields, sessionProblem } from './access'
import { parseWrite } from './entity-schemas'

// O servidor (base de dados e auth) só é carregado dentro das funções de servidor,
// para não entrar no bundle do browser.
const server = () => Promise.all([import('@/db'), import('@/lib/auth')]).then(([d, a]) => ({ db: d.db, auth: a.auth }))

// Entidades expostas ao cliente, com a mesma forma (snake_case) que a app antiga usava.
const TABLES = {
  Level: schema.level,
  Exercise: schema.exercise,
  LevelContent: schema.levelContent,
  WorkoutSheet: schema.workoutSheet,
  ClassSummary: schema.classSummary,
} as const

type EntityName = keyof typeof TABLES
const ENTITY_NAMES = Object.keys(TABLES) as [EntityName, ...EntityName[]]
const SORTABLE = ['order_index', 'session_date', 'date'] as const

const toSnake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const toCamel = (key: string) => key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

// Linha da base de dados -> objeto da API (snake_case).
function toApi(row: Record<string, any>): Record<string, any> {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [toSnake(k), v]))
}

// Objeto vindo do cliente -> colunas válidas da tabela (camelCase), sem o id nem campos de sistema.
function toColumns(table: PgTable, data: Record<string, unknown>) {
  const columns = getTableColumns(table) as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    const camel = toCamel(key)
    if (camel in columns && !['id', 'createdAt', 'updatedAt', 'createdById'].includes(camel)) {
      out[camel] = value
    }
  }
  return out
}

async function currentUser() {
  const { auth } = await server()
  const session = await auth.api.getSession({ headers: getRequest().headers })
  const problem = sessionProblem(session?.user as Parameters<typeof sessionProblem>[0])
  if (problem) throw new UserError(problem)
  return session!.user as NonNullable<typeof session>['user'] & { role?: string }
}

const DENIED: Record<string, string> = {
  Exercise: 'Só podes alterar ou apagar os exercícios que criaste.',
  WorkoutSheet: 'Só podes alterar ou apagar as fichas que criaste.',
  ClassSummary: 'Só podes alterar ou apagar os sumários que criaste.',
}

const listInput = z.object({
  entity: z.enum(ENTITY_NAMES),
  query: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
  sort: z.enum(SORTABLE).optional(),
  descending: z.boolean().default(false),
  limit: z.number().int().min(1).max(1000).default(500),
  // Paginação: o cliente pede a página seguinte enquanto vier cheia (ver fetchAll).
  offset: z.number().int().min(0).max(1_000_000).default(0),
})

export const entityList = createServerFn({ method: 'GET' })
  .validator(listInput)
  .handler(({ data }) => safely('entityList', async () => {
    await currentUser()
    const { db } = await server()
    const table = TABLES[data.entity] as PgTable & Record<string, any>
    const columns = getTableColumns(table) as Record<string, any>

    const conditions: SQL[] = []
    for (const [key, value] of Object.entries(data.query)) {
      const column = columns[toCamel(key)]
      if (column) conditions.push(eq(column, value as never))
    }

    const sortKey = data.sort?.replace(/^-/, '') ?? null
    const sortColumn = sortKey ? columns[toCamel(sortKey)] : null
    const order = sortColumn ? (data.descending ? desc(sortColumn) : asc(sortColumn)) : undefined

    const rows = await db
      .select()
      .from(table)
      .where(conditions.length ? and(...conditions) : undefined)
      // id no fim: ordem estável entre páginas.
      .orderBy(...(order ? [order] : []), asc(columns.id))
      .limit(data.limit)
      .offset(data.offset)

    return rows.map((row) => toApi(row))
  }))

const writeInput = z.object({
  entity: z.enum(['Exercise', 'WorkoutSheet', 'ClassSummary']),
  op: z.enum(['create', 'update', 'delete']),
  id: z.string().optional(),
  data: z.record(z.string(), z.unknown()).default({}),
})

// Escrita: qualquer utilizador aprovado cria; alterar/apagar só o autor (ou um admin).
export const entityWrite = createServerFn({ method: 'POST' })
  .validator(writeInput)
  .handler(({ data }) => safely('entityWrite', async () => {
    const user = await currentUser()
    const { db } = await server()
    const table = TABLES[data.entity] as PgTable & Record<string, any>
    const columns = getTableColumns(table) as Record<string, any>

    // Delete não leva dados; create/update são validados pelo esquema da entidade.
    let clean: Record<string, unknown> = {}
    if (data.op !== 'delete') {
      try {
        clean = parseWrite(data.entity, data.op, data.data)
      } catch (error) {
        const issue = error instanceof z.ZodError ? error.issues[0] : undefined
        throw new UserError(`Dados inválidos${issue ? ` (${issue.path.join('.') || 'registo'}): ${issue.message}` : ''}`)
      }
    }
    const values =
      data.entity === 'Exercise' ? guardExerciseFields(toColumns(table, clean), user) : toColumns(table, clean)

    if (data.op === 'create') {
      const [row] = await db
        .insert(table)
        .values({
          ...values,
          id: crypto.randomUUID(),
          createdById: user.id,
        } as never)
        .returning()
      return toApi(row)
    }

    if (!data.id) throw new UserError('Falta o id do registo')
    const idColumn = columns.id
    const [existing] = await db.select().from(table).where(eq(idColumn, data.id)).limit(1)
    if (!existing) throw new UserError('Registo não encontrado')
    if (!canModify(existing, user)) throw new UserError(DENIED[data.entity])

    if (data.op === 'delete') {
      await db.delete(table).where(eq(idColumn, data.id))
      return { id: data.id }
    }

    const [row] = await db
      .update(table)
      .set({ ...values, updatedAt: new Date() } as never)
      .where(eq(idColumn, data.id))
      .returning()
    return toApi(row)
  }))
