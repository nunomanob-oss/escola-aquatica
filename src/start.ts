import { createMiddleware, createStart } from '@tanstack/react-start'
import { securityHeaders } from '@/server/security-headers'

// Acrescenta os headers de segurança a todas as respostas do servidor (páginas e funções de servidor).
const securityHeadersMiddleware = createMiddleware({ type: 'request' }).server(async ({ next }) => {
  const result = await next()
  const headers = securityHeaders({ production: process.env.NODE_ENV === 'production' })
  for (const [name, value] of Object.entries(headers)) {
    if (!result.response.headers.has(name)) result.response.headers.set(name, value)
  }
  return result
})

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeadersMiddleware],
}))
