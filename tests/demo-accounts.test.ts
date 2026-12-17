import { describe, expect, it } from 'vitest'
import { demoAccountsAllowed, isDemoEmail } from '@/lib/demo-accounts'

describe('contas demo (C1)', () => {
  it('são permitidas em desenvolvimento e testes', () => {
    expect(demoAccountsAllowed({ NODE_ENV: 'development' })).toBe(true)
    expect(demoAccountsAllowed({ NODE_ENV: 'test' })).toBe(true)
    expect(demoAccountsAllowed({})).toBe(true)
  })

  it('são recusadas em produção', () => {
    expect(demoAccountsAllowed({ NODE_ENV: 'production' })).toBe(false)
    expect(demoAccountsAllowed({ NODE_ENV: ' Production ' })).toBe(false)
  })

  it('reconhece os emails demo, sem distinguir maiúsculas', () => {
    expect(isDemoEmail('admin@escola.local')).toBe(true)
    expect(isDemoEmail('Instrutor@Escola.Local')).toBe(true)
    expect(isDemoEmail('nuno@clube.pt')).toBe(false)
    expect(isDemoEmail('escola.local@clube.pt')).toBe(false)
    expect(isDemoEmail(undefined)).toBe(false)
  })
})
