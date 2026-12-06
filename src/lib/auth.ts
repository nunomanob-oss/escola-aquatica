import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { db, schema } from '@/db'

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : undefined

const PENDING_MESSAGE = 'A tua conta aguarda aprovação de um administrador.'

export const auth = betterAuth({
  appName: 'Escola Aquática',
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Sem sessão após registo: a conta fica pendente de aprovação.
    autoSignIn: false,
    // A recuperação de palavra-passe precisa de um serviço de email (ainda não ligado).
    // O link dá acesso à conta, por isso só aparece no terminal em desenvolvimento;
    // em produção regista-se apenas o pedido, sem o link.
    sendResetPassword: async ({ user, url }) => {
      if (process.env.NODE_ENV === 'production') {
        console.info(`[auth] pedido de reposição de palavra-passe (${user.id}); serviço de email por configurar`)
        return
      }
      console.info(`[auth] (dev) reposição de palavra-passe para ${user.email}: ${url}`)
    },
  },
  socialProviders: google,
  user: {
    additionalFields: {
      role: { type: 'string', defaultValue: 'user', input: false },
      approved: { type: 'boolean', defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          return {
            data: {
              ...user,
              approved: false,
            },
          }
        },
      },
    },
    session: {
      create: {
        // Bloqueia qualquer sessão (email, social, etc.) enquanto a conta não for aprovada.
        async before(session, ctx) {
          if (!ctx) return
          const user = await ctx.context.internalAdapter.findUserById(session.userId)
          if (user && (user as { approved?: boolean }).approved === false) {
            throw new APIError('FORBIDDEN', {
              message: PENDING_MESSAGE,
              code: 'ACCOUNT_PENDING_APPROVAL',
            })
          }
        },
      },
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (!ctx.path.startsWith('/sign-up')) return
      console.info(`[auth] nova conta pendente de aprovação: ${ctx.body?.email ?? '(sem email)'}`)
    }),
  },
  plugins: [tanstackStartCookies()],
})
