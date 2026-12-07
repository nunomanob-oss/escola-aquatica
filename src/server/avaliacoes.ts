import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { appSetting, classAssessment, classGroup } from '@/db/schema'
import { UserError, safely } from './errors'

// Avaliação de turmas. Os alunos podem ser menores, por isso aqui a regra é mais apertada
// do que no resto da app: cada professor só VÊ e altera as turmas e avaliações que criou.
// Nem o admin vê as turmas dos outros. Todas as consultas filtram por createdById.

const server = () => Promise.all([import('@/db'), import('@/lib/auth')]).then(([d, a]) => ({ db: d.db, auth: a.auth }))

async function currentUser() {
  const { auth } = await server()
  const session = await auth.api.getSession({ headers: getRequest().headers })
  if (!session) throw new UserError('Não autenticado')
  if ((session.user as { approved?: boolean }).approved === false) {
    throw new UserError('Conta pendente de aprovação')
  }
  return session.user
}

const NOT_FOUND = 'Turma não encontrada.'
const id = z.string().min(1).max(64)
const shortText = (max: number) => z.string().trim().max(max)

const studentSchema = z.object({
  id,
  name: shortText(120).min(1, 'Falta o nome de um aluno'),
  number: shortText(20).nullable().optional(),
})
const criterionSchema = z.object({
  id,
  label: shortText(500).min(1, 'Falta o texto de um critério'),
  type: z.enum(['e_ne', 'escala', 'sim_nao', 'texto']),
})

const groupInput = z.object({
  id: id.optional(),
  name: shortText(120).min(1, 'Dá um nome à turma'),
  level_id: shortText(40).nullable().optional(),
  season: shortText(40).nullable().optional(),
  criteria_title: shortText(200).nullable().optional(),
  students: z.array(studentSchema).max(200),
  criteria: z.array(criterionSchema).max(100),
})

const scoreValue = z.union([z.number().int().min(1).max(5), z.boolean(), shortText(500), z.null()])
const assessmentInput = z.object({
  id: id.optional(),
  class_group_id: id,
  title: shortText(120).min(1, 'Dá um título à avaliação'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  scores: z.record(id, z.record(id, scoreValue)),
  notes: shortText(2000).nullable().optional(),
})

const toGroup = (row: typeof classGroup.$inferSelect) => ({
  id: row.id,
  name: row.name,
  level_id: row.levelId,
  season: row.season,
  criteria_title: row.criteriaTitle,
  students: row.students,
  criteria: row.criteria,
  created_at: row.createdAt,
  updated_at: row.updatedAt,
})

const toAssessment = (row: typeof classAssessment.$inferSelect) => ({
  id: row.id,
  class_group_id: row.classGroupId,
  title: row.title,
  date: row.date,
  scores: row.scores,
  notes: row.notes,
  created_at: row.createdAt,
  updated_at: row.updatedAt,
})

async function ownedGroup(db: Awaited<ReturnType<typeof server>>['db'], groupId: string, userId: string) {
  const [row] = await db
    .select()
    .from(classGroup)
    .where(and(eq(classGroup.id, groupId), eq(classGroup.createdById, userId)))
    .limit(1)
  if (!row) throw new UserError(NOT_FOUND)
  return row
}

// Só guarda notas de alunos e critérios que existem na turma (o resto é ignorado).
function cleanScores(
  scores: z.infer<typeof assessmentInput>['scores'],
  group: typeof classGroup.$inferSelect,
) {
  const students = new Set(group.students.map((s) => s.id))
  const criteria = new Map(group.criteria.map((c) => [c.id, c.type]))
  const out: Record<string, Record<string, string | number | boolean | null>> = {}
  for (const [studentId, row] of Object.entries(scores)) {
    if (!students.has(studentId)) continue
    const clean: Record<string, string | number | boolean | null> = {}
    for (const [criterionId, value] of Object.entries(row)) {
      const type = criteria.get(criterionId)
      if (!type || value === null || value === '') continue
      if (type === 'e_ne' && (value === 'E' || value === 'NE')) clean[criterionId] = value
      if (type === 'escala' && typeof value === 'number') clean[criterionId] = value
      if (type === 'sim_nao' && typeof value === 'boolean') clean[criterionId] = value
      if (type === 'texto' && typeof value === 'string') clean[criterionId] = value
    }
    if (Object.keys(clean).length) out[studentId] = clean
  }
  return out
}

export const listClassGroups = createServerFn({ method: 'GET' }).handler(() =>
  safely('listClassGroups', async () => {
    const user = await currentUser()
    const { db } = await server()
    const rows = await db
      .select()
      .from(classGroup)
      .where(eq(classGroup.createdById, user.id))
      .orderBy(asc(classGroup.name))
    return rows.map(toGroup)
  }),
)

export const getClassGroup = createServerFn({ method: 'GET' })
  .validator(z.object({ id }))
  .handler(({ data }) =>
    safely('getClassGroup', async () => {
      const user = await currentUser()
      const { db } = await server()
      const group = await ownedGroup(db, data.id, user.id)
      const assessments = await db
        .select()
        .from(classAssessment)
        .where(and(eq(classAssessment.classGroupId, group.id), eq(classAssessment.createdById, user.id)))
        .orderBy(sql`${classAssessment.date} desc nulls last`, desc(classAssessment.createdAt))
      return { group: toGroup(group), assessments: assessments.map(toAssessment) }
    }),
  )

export const saveClassGroup = createServerFn({ method: 'POST' })
  .validator(groupInput)
  .handler(({ data }) =>
    safely('saveClassGroup', async () => {
      const user = await currentUser()
      const { db } = await server()
      const values = {
        name: data.name,
        levelId: data.level_id || null,
        season: data.season || null,
        criteriaTitle: data.criteria_title || null,
        students: data.students.map((s) => ({ id: s.id, name: s.name, number: s.number || null })),
        criteria: data.criteria,
      }
      if (!data.id) {
        const [row] = await db
          .insert(classGroup)
          .values({ ...values, id: crypto.randomUUID(), createdById: user.id })
          .returning()
        return toGroup(row)
      }
      await ownedGroup(db, data.id, user.id)
      const [row] = await db
        .update(classGroup)
        .set({ ...values, updatedAt: new Date() })
        .where(and(eq(classGroup.id, data.id), eq(classGroup.createdById, user.id)))
        .returning()
      return toGroup(row)
    }),
  )

export const deleteClassGroup = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(({ data }) =>
    safely('deleteClassGroup', async () => {
      const user = await currentUser()
      const { db } = await server()
      await ownedGroup(db, data.id, user.id)
      // As avaliações da turma são apagadas em cascata.
      await db.delete(classGroup).where(and(eq(classGroup.id, data.id), eq(classGroup.createdById, user.id)))
      return { id: data.id }
    }),
  )

export const saveAssessment = createServerFn({ method: 'POST' })
  .validator(assessmentInput)
  .handler(({ data }) =>
    safely('saveAssessment', async () => {
      const user = await currentUser()
      const { db } = await server()
      const group = await ownedGroup(db, data.class_group_id, user.id)
      const values = {
        title: data.title,
        date: data.date || null,
        scores: cleanScores(data.scores, group),
        notes: data.notes || null,
      }
      if (!data.id) {
        const [row] = await db
          .insert(classAssessment)
          .values({ ...values, id: crypto.randomUUID(), classGroupId: group.id, createdById: user.id })
          .returning()
        return toAssessment(row)
      }
      const [row] = await db
        .update(classAssessment)
        .set({ ...values, updatedAt: new Date() })
        .where(
          and(
            eq(classAssessment.id, data.id),
            eq(classAssessment.classGroupId, group.id),
            eq(classAssessment.createdById, user.id),
          ),
        )
        .returning()
      if (!row) throw new UserError('Avaliação não encontrada.')
      return toAssessment(row)
    }),
  )

export const deleteAssessment = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(({ data }) =>
    safely('deleteAssessment', async () => {
      const user = await currentUser()
      const { db } = await server()
      const [row] = await db
        .delete(classAssessment)
        .where(and(eq(classAssessment.id, data.id), eq(classAssessment.createdById, user.id)))
        .returning({ id: classAssessment.id })
      if (!row) throw new UserError('Avaliação não encontrada.')
      return { id: row.id }
    }),
  )

// ---------- "Guardar no Drive" ----------
// Configuração pública (Google Picker + Drive API com o scope drive.file). O ID de cliente, a chave
// da Picker API e o número do projeto vão para o browser de qualquer forma: não são segredos.
// O admin cola-os no ecrã de configuração (tabela app_setting); o .env serve de alternativa.
const DRIVE_KEYS = {
  clientId: 'google_drive_client_id',
  apiKey: 'google_picker_api_key',
  appId: 'google_project_number',
} as const

const userKey = (userId: string, key: string) => `user:${userId}:${key}`

type DriveSource = 'mine' | 'app' | 'none'

// As chaves do próprio professor (se as tiver posto) valem antes das da app.
async function readDriveConfig(userId: string) {
  const { db } = await server()
  const rows = await db.select().from(appSetting)
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  const mine = {
    clientId: stored[userKey(userId, DRIVE_KEYS.clientId)] || '',
    apiKey: stored[userKey(userId, DRIVE_KEYS.apiKey)] || '',
    appId: stored[userKey(userId, DRIVE_KEYS.appId)] || '',
  }
  const app = {
    clientId: stored[DRIVE_KEYS.clientId] || process.env.GOOGLE_CLIENT_ID || '',
    apiKey: stored[DRIVE_KEYS.apiKey] || process.env.GOOGLE_PICKER_API_KEY || '',
    appId: stored[DRIVE_KEYS.appId] || process.env.GOOGLE_PROJECT_NUMBER || '',
  }
  const complete = (c: typeof mine) => Boolean(c.clientId && c.apiKey && c.appId)
  const hasMine = complete(mine)
  const hasApp = complete(app)
  const source: DriveSource = hasMine ? 'mine' : hasApp ? 'app' : 'none'
  const chosen = hasMine ? mine : hasApp ? app : { clientId: '', apiKey: '', appId: '' }
  return { enabled: source !== 'none', source, hasAppKeys: hasApp, ...chosen }
}

export const getDriveConfig = createServerFn({ method: 'GET' }).handler(() =>
  safely('getDriveConfig', async () => {
    const user = await currentUser()
    const config = await readDriveConfig(user.id)
    return { ...config, isAdmin: (user as { role?: string }).role === 'admin' }
  }),
)

const driveConfigInput = z.object({
  scope: z.enum(['mine', 'app']).default('mine'),
  clientId: z
    .string()
    .trim()
    .max(200)
    .regex(/^[\w.-]+\.apps\.googleusercontent\.com$/, 'O ID do cliente termina em .apps.googleusercontent.com'),
  apiKey: z.string().trim().min(20, 'A chave de API parece incompleta').max(100),
  appId: z.string().trim().regex(/^\d{5,20}$/, 'O número do projeto só tem algarismos'),
})

// Cada professor pode guardar as suas próprias chaves (scope 'mine').
// As chaves da app (scope 'app'), que valem para todos, só o admin as muda.
export const saveDriveConfig = createServerFn({ method: 'POST' })
  .validator(driveConfigInput)
  .handler(({ data }) =>
    safely('saveDriveConfig', async () => {
      const user = await currentUser()
      const isAdmin = (user as { role?: string }).role === 'admin'
      if (data.scope === 'app' && !isAdmin) throw new UserError('Só o administrador pode mudar as chaves da app.')
      const { db } = await server()
      for (const [field, base] of Object.entries(DRIVE_KEYS)) {
        const key = data.scope === 'mine' ? userKey(user.id, base) : base
        const value = data[field as keyof typeof DRIVE_KEYS]
        await db
          .insert(appSetting)
          .values({ key, value, updatedById: user.id })
          .onConflictDoUpdate({ target: appSetting.key, set: { value, updatedById: user.id, updatedAt: new Date() } })
      }
      return { ...(await readDriveConfig(user.id)), isAdmin }
    }),
  )

// Deixar de usar as chaves próprias (volta às da app, se houver).
export const clearMyDriveConfig = createServerFn({ method: 'POST' }).handler(() =>
  safely('clearMyDriveConfig', async () => {
    const user = await currentUser()
    const { db } = await server()
    const keys = Object.values(DRIVE_KEYS).map((k) => userKey(user.id, k))
    await db.delete(appSetting).where(inArray(appSetting.key, keys))
    return { ...(await readDriveConfig(user.id)), isAdmin: (user as { role?: string }).role === 'admin' }
  }),
)
