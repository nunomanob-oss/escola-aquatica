import { describe, expect, it } from 'vitest'
import { securityHeaders } from '@/server/security-headers'

describe('headers de segurança (A4)', () => {
  const prod = securityHeaders({ production: true })
  const dev = securityHeaders({ production: false })

  it('impede a app de ser metida num iframe de outro site', () => {
    expect(prod['X-Frame-Options']).toBe('DENY')
    expect(prod['Content-Security-Policy']).toContain("frame-ancestors 'none'")
  })

  it('tem nosniff, Referrer-Policy e Permissions-Policy', () => {
    expect(prod['X-Content-Type-Options']).toBe('nosniff')
    expect(prod['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(prod['Permissions-Policy']).toContain('camera=()')
  })

  it('CSP: só scripts da própria app, sem plugins, iframes só YouTube/Vimeo', () => {
    const csp = prod['Content-Security-Policy']
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toMatch(/frame-src [^;]*https:\/\/www\.youtube-nocookie\.com/)
    expect(csp).toMatch(/frame-src [^;]*https:\/\/player\.vimeo\.com/)
    expect(csp).not.toMatch(/script-src [^;]*https:/)
  })

  it('HSTS só em produção (em local não há HTTPS)', () => {
    expect(prod['Strict-Transport-Security']).toMatch(/max-age=\d{7,}/)
    expect(dev['Strict-Transport-Security']).toBeUndefined()
  })
})
