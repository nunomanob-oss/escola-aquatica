import { describe, expect, it } from 'vitest'
import { canModify, guardExerciseFields, sessionProblem } from '@/server/access'

const autor = { id: 'u-autor', role: 'user', approved: true, email: 'autor@clube.pt' }
const outro = { id: 'u-outro', role: 'user', approved: true, email: 'outro@clube.pt' }
const admin = { id: 'u-admin', role: 'admin', approved: true, email: 'admin@clube.pt' }

describe('sessão (quem pode usar a API)', () => {
  it('sem sessão é recusado', () => {
    expect(sessionProblem(null)).toBe('Não autenticado')
    expect(sessionProblem(undefined)).toBe('Não autenticado')
  })
  it('conta pendente é recusada', () => {
    expect(sessionProblem({ ...autor, approved: false })).toBe('Conta pendente de aprovação')
  })
  it('instrutor e admin aprovados passam', () => {
    expect(sessionProblem(autor)).toBeNull()
    expect(sessionProblem(admin)).toBeNull()
  })
  it('conta demo é recusada só em produção', () => {
    const demo = { ...admin, email: 'admin@escola.local' }
    expect(sessionProblem(demo, { NODE_ENV: 'production' })).toBe('Não autenticado')
    expect(sessionProblem(demo, { NODE_ENV: 'development' })).toBeNull()
  })
})

describe('alterar ou apagar (fichas, sumários, exercícios)', () => {
  const ficha = { createdById: autor.id }
  it('o autor pode', () => expect(canModify(ficha, autor)).toBe(true))
  it('outro instrutor não pode', () => expect(canModify(ficha, outro)).toBe(false))
  it('o admin pode', () => expect(canModify(ficha, admin)).toBe(true))
  it('registos do programa (sem autor) só o admin', () => {
    expect(canModify({ createdById: null }, autor)).toBe(false)
    expect(canModify({}, outro)).toBe(false)
    expect(canModify({ createdById: null }, admin)).toBe(true)
  })
})

describe('campos protegidos dos exercícios', () => {
  it('um instrutor não marca um exercício como do programa CFP/BIB', () => {
    expect(guardExerciseFields({ title: 'X', isCustom: false, source: 'CFP' }, autor)).toEqual({
      title: 'X',
      isCustom: true,
      source: null,
    })
  })
  it('o admin pode', () => {
    expect(guardExerciseFields({ isCustom: false, source: 'CFP' }, admin)).toEqual({ isCustom: false, source: 'CFP' })
  })
})
