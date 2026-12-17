import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { and, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { sendMail } from '@/server/mailer'
import { demoAccountsAllowed, isDemoEmail } from '@/lib/demo-accounts'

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
    // Só entra quem confirmou o email (as contas Google já vêm confirmadas).
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: 'Repor a palavra-passe — Escola Aquática',
        intro: `Olá ${user.name || ''},\n\nRecebemos um pedido para repor a palavra-passe da tua conta.`.trim(),
        action: { label: 'Escolher nova palavra-passe', url },
        outro: 'O link é válido durante 1 hora. Se não foste tu a pedir, ignora este email.',
      })
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    // Se alguém tentar entrar sem ter confirmado, recebe um link novo.
    sendOnSignIn: true,
    expiresIn: 24 * 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: 'Confirma o teu email — Escola Aquática',
        intro: `Olá ${user.name || ''},\n\nConfirma que este email é teu para ativar a conta na Escola Aquática. Depois de confirmares, um administrador aprova o acesso.`.trim(),
        action: { label: 'Confirmar email', url },
        outro: 'O link é válido durante 24 horas. Se não criaste esta conta, ignora este email.',
      })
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
          // Contas demo (palavras-passe públicas) não entram em produção, mesmo que existam na base.
          if (user && !demoAccountsAllowed() && isDemoEmail(user.email)) {
            throw new APIError('FORBIDDEN', { message: 'Conta indisponível.', code: 'DEMO_ACCOUNT_DISABLED' })
          }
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
      const email = typeof ctx.body?.email === 'string' ? ctx.body.email : ''
      console.info('[auth] nova conta pendente de aprovação')
      if (!email) return
      // Só avisa se a conta foi mesmo criada agora (um email repetido não cria nada).
      const [created] = await db
        .select({ approved: schema.user.approved, createdAt: schema.user.createdAt })
        .from(schema.user)
        .where(eq(schema.user.email, email.toLowerCase()))
        .limit(1)
      if (!created || created.approved || Date.now() - created.createdAt.getTime() > 60_000) return
      // Avisa os administradores para aprovarem a conta.
      const admins = await db
        .select({ email: schema.user.email })
        .from(schema.user)
        .where(and(eq(schema.user.role, 'admin'), eq(schema.user.approved, true)))
      const base = process.env.BETTER_AUTH_URL || ''
      for (const admin of admins) {
        await sendMail({
          to: admin.email,
          subject: 'Nova conta por aprovar — Escola Aquática',
          intro: `${email} criou uma conta e aguarda aprovação.`,
          action: base ? { label: 'Ver contas', url: `${base}/admin/utilizadores` } : undefined,
        })
      }
    }),
  },
  plugins: [tanstackStartCookies()],
})
