// Validação, por entidade, dos dados que o cliente envia para criar ou alterar (M2).
// Campos desconhecidos (incluindo id, created_by_id, role e datas de sistema) são descartados.
import { z } from 'zod'
import { videoSource } from '@/lib/video-url'

const text = (max = 2000) => z.string().max(max).nullish()
const list = (max = 100, itemMax = 1000) => z.array(z.string().max(itemMax)).max(max).optional()
const int = z.number().int().min(0).max(1_000_000).nullish()
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida')
const id = z.string().min(1).max(100)

// Imagem: caminho da própria app ou https (nunca javascript:, data:, etc.).
const imageUrl = z
  .string()
  .max(2000)
  .refine((v) => v === '' || (v.startsWith('/') && !v.startsWith('//')) || v.startsWith('https://'), 'Imagem inválida')
  .nullish()
const videoUrl = z
  .string()
  .max(2000)
  .refine((v) => v === '' || videoSource(v) !== null, 'Vídeo inválido: usa um link do YouTube, Vimeo ou um ficheiro de vídeo')
  .nullish()

const exercise = z.object({
  title: z.string().trim().min(1).max(300),
  code: text(50),
  source: text(20),
  description: text(5000),
  primary_objective: text(),
  content: text(300),
  subcategory: text(300),
  training_block: text(300),
  category: text(300),
  style: list(),
  level: list(),
  turmas: list(),
  equipment_required: list(),
  focus_points: list(),
  focus_area: list(),
  tags: list(),
  instructions: list(),
  variations: list(),
  difficulty_rating: z.number().int().min(0).max(10).nullish(),
  common_mistakes: text(5000),
  organization: text(5000),
  success_criteria: text(5000),
  progression: text(5000),
  regression: text(5000),
  age_adaptation: text(5000),
  coaching_cues: text(5000),
  video_url: videoUrl,
  image_diagram: imageUrl,
  demo_3d: text(100),
  distance: text(100),
  distance_m: int,
  rest_interval: text(100),
  repetitions: text(100),
  duration: text(100),
  intensity: text(100),
  level_id: id.optional(),
  // Colunas NOT NULL na base: podem faltar, mas nunca vir a null.
  period_type: z.string().max(50).optional(),
  period_label: text(100),
  order_index: z.number().int().min(0).max(1_000_000).optional(),
  is_example: z.boolean().optional(),
  is_custom: z.boolean().optional(),
})

const workoutSheet = z.object({
  title: z.string().trim().min(1).max(300),
  level_id: id,
  session_date: isoDate.nullish(),
  focus: text(1000),
  sections: z
    .array(z.object({ title: z.string().max(300), rest: z.string().max(100), items: z.array(z.string().max(1000)).max(100) }))
    .max(50)
    .optional(),
  total_distance: int,
  notes: text(20000),
})

const classSummary = z.object({
  date: isoDate,
  level_id: id,
  exercise_ids: z.array(id).max(500).optional(),
  content_ids: z.array(id).max(500).optional(),
  notes: text(20000),
})

const SCHEMAS = { Exercise: exercise, WorkoutSheet: workoutSheet, ClassSummary: classSummary }
export type WritableEntity = keyof typeof SCHEMAS

// Devolve os dados limpos (snake_case) ou lança um ZodError.
export function parseWrite(entity: WritableEntity, op: 'create' | 'update', data: unknown): Record<string, unknown> {
  const schema = SCHEMAS[entity]
  const parsed = (op === 'create' ? schema : schema.partial()).parse(data)
  // Campos ausentes ficam de fora (não se escreve undefined na base).
  return Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== undefined))
}
