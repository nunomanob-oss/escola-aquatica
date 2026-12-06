// Aprova (ou revoga) o acesso de uma conta até existir UI de admin.
// Uso:
//   npm run db:approve -- instrutor@escola.local
//   npm run db:approve -- --revoke alguem@escola.local
//   npm run db:approve -- --list
import { eq } from 'drizzle-orm'
import { db, schema } from '../src/db'

function usage() {
  console.log(`Uso:
  npm run db:approve -- <email>          Aprova a conta
  npm run db:approve -- --revoke <email> Revoga a aprovação (e termina sessões)
  npm run db:approve -- --list           Lista contas pendentes e aprovadas
`)
}

async function listUsers() {
  const users = await db
    .select({
      email: schema.user.email,
      name: schema.user.name,
      role: schema.user.role,
      approved: schema.user.approved,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .orderBy(schema.user.createdAt)

  if (!users.length) {
    console.log('Nenhuma conta na base de dados.')
    return
  }

  const pending = users.filter((u) => !u.approved)
  const approved = users.filter((u) => u.approved)

  console.log(`Pendentes (${pending.length}):`)
  for (const u of pending) {
    console.log(`  · ${u.email}  (${u.name}, ${u.role})`)
  }
  console.log(`Aprovadas (${approved.length}):`)
  for (const u of approved) {
    console.log(`  · ${u.email}  (${u.name}, ${u.role})`)
  }
}

async function setApproved(email: string, approved: boolean) {
  const [user] = await db
    .select({ id: schema.user.id, email: schema.user.email, approved: schema.user.approved })
    .from(schema.user)
    .where(eq(schema.user.email, email))
    .limit(1)

  if (!user) {
    console.error(`Conta não encontrada: ${email}`)
    process.exit(1)
  }

  await db
    .update(schema.user)
    // Aprovar pela linha de comandos também dá o email como confirmado (serve para criar o primeiro admin).
    .set(approved ? { approved, emailVerified: true, updatedAt: new Date() } : { approved, updatedAt: new Date() })
    .where(eq(schema.user.id, user.id))

  if (!approved) {
    await db.delete(schema.session).where(eq(schema.session.userId, user.id))
  }

  console.log(
    approved
      ? `Aprovado: ${user.email} — já pode entrar.`
      : `Revogado: ${user.email} — sessões terminadas; não pode entrar até nova aprovação.`,
  )
}

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== '--')
  if (args.includes('--help') || args.includes('-h') || args.length === 0) {
    usage()
    process.exit(0)
  }
  if (args.includes('--list')) {
    await listUsers()
    process.exit(0)
  }

  const revoke = args.includes('--revoke')
  const email = args.find((a) => !a.startsWith('--'))
  if (!email) {
    usage()
    process.exit(1)
  }

  await setApproved(email.toLowerCase(), !revoke)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
