import { describe, expect, it } from 'vitest'
import { parseWrite } from '@/server/entity-schemas'

describe('validação das escritas por entidade (M2)', () => {
  it('ficha válida passa e campos desconhecidos ou de sistema são descartados', () => {
    const out = parseWrite('WorkoutSheet', 'create', {
      title: 'Ficha A1', level_id: 'A1', session_date: '2026-12-17', focus: '', notes: '',
      total_distance: 400, sections: [{ title: 'Aquecimento', rest: '20s', items: ['4x25 crol'] }],
      id: 'x', created_by_id: 'outro', role: 'admin', created_at: '2020-01-01',
    })
    expect(out).toEqual({
      title: 'Ficha A1', level_id: 'A1', session_date: '2026-12-17', focus: '', notes: '',
      total_distance: 400, sections: [{ title: 'Aquecimento', rest: '20s', items: ['4x25 crol'] }],
    })
  })

  it('ficha sem título ou com data inválida é recusada', () => {
    expect(() => parseWrite('WorkoutSheet', 'create', { level_id: 'A1' })).toThrow()
    expect(() => parseWrite('WorkoutSheet', 'create', { title: 'x', level_id: 'A1', session_date: 'amanhã' })).toThrow()
    expect(() => parseWrite('WorkoutSheet', 'create', { title: 'x', level_id: 'A1', sections: 'não' })).toThrow()
  })

  it('alterar aceita só parte dos campos', () => {
    expect(parseWrite('WorkoutSheet', 'update', { notes: 'ok' })).toEqual({ notes: 'ok' })
  })

  it('colunas obrigatórias na base não aceitam null', () => {
    expect(() => parseWrite('Exercise', 'update', { order_index: null })).toThrow()
    expect(() => parseWrite('Exercise', 'update', { period_type: null })).toThrow()
    expect(() => parseWrite('Exercise', 'update', { level_id: null })).toThrow()
  })

  it('textos enormes são recusados', () => {
    expect(() => parseWrite('ClassSummary', 'update', { notes: 'x'.repeat(20001) })).toThrow()
  })

  it('sumário válido', () => {
    const data = { date: '2026-12-17', level_id: 'B1', content_ids: ['c1'], exercise_ids: ['e1'], notes: '' }
    expect(parseWrite('ClassSummary', 'create', data)).toEqual(data)
  })

  it('exercício: vídeo só YouTube/Vimeo/ficheiro e imagem só da app ou https', () => {
    expect(parseWrite('Exercise', 'create', { title: 'Pernas de crol', video_url: 'https://youtu.be/dQw4w9WgXcQ' }))
      .toMatchObject({ video_url: 'https://youtu.be/dQw4w9WgXcQ' })
    expect(() => parseWrite('Exercise', 'create', { title: 'x', video_url: 'https://evil.com/pagina' })).toThrow()
    expect(() => parseWrite('Exercise', 'create', { title: 'x', image_diagram: 'javascript:alert(1)' })).toThrow()
    expect(parseWrite('Exercise', 'create', { title: 'x', image_diagram: '/exercicios/BIB-001.webp', video_url: null }))
      .toMatchObject({ image_diagram: '/exercicios/BIB-001.webp', video_url: null })
  })

  it('duplicar um exercício (todos os campos vindos da base) continua a funcionar', () => {
    const copy = {
      title: 'Costas (personalizado)', code: undefined, source: null, is_custom: true, is_example: false,
      style: ['costas'], level: ['A1'], instructions: ['a', 'b', 'c'], difficulty_rating: 2, distance_m: 25,
      level_id: 'A1', period_type: 'FULL_YEAR', order_index: 3, demo_3d: null, created_at: '2026-01-01T00:00:00Z',
    }
    expect(parseWrite('Exercise', 'create', copy)).toMatchObject({ title: 'Costas (personalizado)', distance_m: 25 })
  })
})
