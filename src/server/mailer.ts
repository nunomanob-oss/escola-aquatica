import nodemailer, { type Transporter } from 'nodemailer'

/**
 * Envio de emails por SMTP (funciona com Gmail, Outlook, Brevo, Resend, Mailgun, etc.).
 * Variáveis: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM (e SMTP_SECURE opcional).
 *
 * Sem SMTP_HOST:
 *  - em desenvolvimento o email (com o link) aparece no terminal;
 *  - em produção nada é enviado e regista-se só um aviso, sem o link (o link dá acesso à conta).
 */

type Mail = {
  to: string
  subject: string
  /** Texto do email; o link vai à parte para não aparecer no log de produção. */
  intro: string
  action?: { label: string; url: string }
  outro?: string
}

let transporter: Transporter | null | undefined

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter
  const host = process.env.SMTP_HOST
  if (!host) {
    transporter = null
    return transporter
  }
  const port = Number(process.env.SMTP_PORT || 587)
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  })
  return transporter
}

export function emailConfigured() {
  return Boolean(process.env.SMTP_HOST)
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function render(mail: Mail) {
  const text = [mail.intro, mail.action ? `${mail.action.label}: ${mail.action.url}` : '', mail.outro ?? '']
    .filter(Boolean)
    .join('\n\n')
  const button = mail.action
    ? `<p style="margin:28px 0"><a href="${escapeHtml(mail.action.url)}" style="background:#0b6fb8;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">${escapeHtml(mail.action.label)}</a></p>
       <p style="font-size:12px;color:#5b7486">Se o botão não funcionar, copia este endereço para o browser:<br>${escapeHtml(mail.action.url)}</p>`
    : ''
  const html = `<!doctype html><html><body style="margin:0;background:#eef6fb;font-family:Arial,Helvetica,sans-serif;color:#0f2a3d">
  <div style="max-width:520px;margin:0 auto;padding:32px 20px">
    <div style="background:#fff;border-radius:16px;padding:28px">
      <p style="margin:0 0 18px;font-size:18px;font-weight:700;color:#0b6fb8">Escola Aquática</p>
      ${mail.intro
        .split('\n\n')
        .map((p) => `<p style="line-height:1.5">${escapeHtml(p)}</p>`)
        .join('')}
      ${button}
      ${mail.outro ? `<p style="font-size:13px;color:#5b7486;line-height:1.5">${escapeHtml(mail.outro)}</p>` : ''}
    </div>
  </div></body></html>`
  return { text, html }
}

export async function sendMail(mail: Mail) {
  const t = getTransporter()
  if (!t) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(`[email] SMTP por configurar: email "${mail.subject}" não foi enviado`)
      return
    }
    console.info(`[email] (dev, sem SMTP) para ${mail.to} — ${mail.subject}${mail.action ? `\n  ${mail.action.url}` : ''}`)
    return
  }
  const { text, html } = render(mail)
  try {
    await t.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: mail.to,
      subject: mail.subject,
      text,
      html,
    })
  } catch (error) {
    // Não revelar ao browser se o envio falhou (evita descobrir contas); fica no log.
    console.error(`[email] falhou o envio de "${mail.subject}":`, error instanceof Error ? error.message : error)
  }
}
