import { describe, expect, it, vi } from 'vitest'
import { resolveSession } from '@/lib/offline-session'

const session = { user: { id: 'u1', name: 'Ana', email: 'ana@clube.pt', role: 'user' } }

function storage(initial: unknown = null) {
  let value = initial
  return {
    read: () => value,
    write: vi.fn((v: unknown) => { value = v }),
    clear: vi.fn(() => { value = null }),
    get: () => value,
  }
}

describe('sessão com e sem rede (A2)', () => {
  it('com rede e sessão: usa a do servidor e guarda uma cópia', async () => {
    const s = storage()
    expect(await resolveSession(async () => session, s)).toEqual(session)
    expect(s.get()).toEqual(session)
  })

  it('com rede e sem sessão: apaga a cópia e pede login', async () => {
    const s = storage(session)
    expect(await resolveSession(async () => null, s)).toBeNull()
    expect(s.clear).toHaveBeenCalled()
  })

  it('sem rede: entra com a cópia guardada', async () => {
    const s = storage(session)
    const offline = async () => { throw new TypeError('Failed to fetch') }
    expect(await resolveSession(offline, s)).toEqual(session)
  })

  it('sem rede e sem cópia: pede login', async () => {
    const offline = async () => { throw new TypeError('Failed to fetch') }
    expect(await resolveSession(offline, storage())).toBeNull()
  })

  it('erro do servidor (não de rede) não usa a cópia', async () => {
    const s = storage(session)
    const broken = async () => { throw new Error('Ocorreu um erro no servidor.') }
    await expect(resolveSession(broken, s)).rejects.toThrow()
  })

  it('cópia mal formada é ignorada', async () => {
    const offline = async () => { throw new TypeError('Failed to fetch') }
    expect(await resolveSession(offline, storage({ user: { name: 'x' } }))).toBeNull()
  })
})
