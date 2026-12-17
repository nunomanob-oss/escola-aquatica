import { describe, expect, it } from 'vitest'
import { resetBlockedReason } from '../scripts/reset-guard'

const local = 'postgres://escola:escola@localhost:5432/escola_aquatica'
const remote = 'postgres://app:x@db.clube.pt:5432/escola'

describe('proteção do db:reset (M4)', () => {
  it('base local em desenvolvimento: pode', () => {
    expect(resetBlockedReason({ NODE_ENV: 'development', DATABASE_URL: local }, [])).toBeNull()
    expect(resetBlockedReason({ DATABASE_URL: 'postgres://u:p@127.0.0.1/x' }, [])).toBeNull()
  })
  it('produção: nunca, nem com confirmação', () => {
    expect(resetBlockedReason({ NODE_ENV: 'production', DATABASE_URL: local }, ['--confirmar-apagar-tudo'])).toMatch(/produção/)
  })
  it('base remota: só com confirmação explícita', () => {
    expect(resetBlockedReason({ DATABASE_URL: remote }, [])).toMatch(/--confirmar-apagar-tudo/)
    expect(resetBlockedReason({ DATABASE_URL: remote }, ['--confirmar-apagar-tudo'])).toBeNull()
  })
  it('sem DATABASE_URL ou URL inválida: não', () => {
    expect(resetBlockedReason({}, [])).toMatch(/DATABASE_URL/)
    expect(resetBlockedReason({ DATABASE_URL: 'lixo' }, [])).toMatch(/DATABASE_URL/)
  })
})
