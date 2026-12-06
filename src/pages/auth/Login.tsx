import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { LogIn, Loader2 } from 'lucide-react'
import AuthLayout from '@/components/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authClient, signIn } from '@/lib/auth-client'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')

  // Regresso do link de confirmação do email (?verificado=1 ou ?error=...).
  // O Better Auth também volta a este endereço depois de entrar: se já há sessão, segue para a app.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.has('verificado')) return
    const linkError = params.get('error')
    window.history.replaceState(null, '', window.location.pathname)
    void authClient.getSession().then(({ data }) => {
      if (data?.session) {
        void navigate({ to: '/niveis' })
        return
      }
      if (linkError) {
        setError(
          linkError === 'TOKEN_EXPIRED'
            ? 'O link de confirmação expirou. Tenta entrar para receberes um novo.'
            : 'O link de confirmação não é válido. Tenta entrar para receberes um novo.',
        )
      } else {
        setNotice('Email confirmado. Assim que um administrador aprovar a conta, já podes entrar.')
      }
    })
  }, [navigate])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    const { error: signInError } = await signIn.email({ email, password, callbackURL: '/login?verificado=1' })
    setLoading(false)
    if (signInError) {
      const pending =
        signInError.code === 'ACCOUNT_PENDING_APPROVAL' ||
        /aguarda aprovação/i.test(signInError.message || '')
      if (signInError.code === 'EMAIL_NOT_VERIFIED') {
        setError('Ainda não confirmaste o teu email. Enviámos-te um link novo; abre-o e depois volta a entrar.')
        return
      }
      setError(
        pending
          ? 'A tua conta aguarda aprovação de um administrador.'
          : signInError.message || 'Email ou palavra-passe inválidos',
      )
      return
    }
    await navigate({ to: '/niveis' })
  }

  return (
    <AuthLayout
      icon={LogIn}
      title="Bem-vindo de volta"
      subtitle="Entra na tua conta"
      footer={
        <>
          Ainda não tens conta?{' '}
          <Link to="/register" className="font-medium text-[#9fd8ff] hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      {notice && <div className="mb-4 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</div>}
      {error && <div className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@exemplo.pt" className="h-12" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Palavra-passe</Label>
            <Link to="/forgot-password" className="text-xs text-[#9fd8ff] hover:underline">
              Esqueceste-te?
            </Link>
          </div>
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="h-12" />
        </div>
        <Button type="submit" className="h-12 w-full font-medium" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {loading ? 'A entrar...' : 'Entrar'}
        </Button>
      </form>
    </AuthLayout>
  )
}
