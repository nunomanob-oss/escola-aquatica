import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import PageBackdrop from '@/components/swim/PageBackdrop'

type Props = {
  icon: LucideIcon
  title: string
  subtitle?: string
  footer?: ReactNode
  children?: ReactNode
}

// Cartão centrado usado pelas páginas de entrar, registo e recuperação.
export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }: Props) {
  return (
    <div className="piscina relative isolate flex min-h-screen items-center justify-center px-4 text-white">
      <PageBackdrop image="/exercicios/BIB-INI-001.webp" />
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#9fd8ff]">
            <Icon className="h-7 w-7 text-[#071c2b]" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-4xl page-title">{title}</h1>
          {subtitle && <p className="mt-2 text-[#8fb4cc]">{subtitle}</p>}
        </div>
        <Card className="glass rounded-3xl ring-white/10">
          <CardHeader className="sr-only">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{subtitle}</CardDescription>
          </CardHeader>
          <CardContent className="p-6">{children}</CardContent>
          {footer && <CardFooter className="justify-center text-sm text-[#8fb4cc]">{footer}</CardFooter>}
        </Card>
      </div>
    </div>
  )
}
