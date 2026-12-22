import type { EmailAdapter, Payload, SendEmailOptions } from 'payload'

import {
  DSM_OPTIONS,
  PROBLEMATIEK_OPTIONS,
  SIBLING_TYPE_OPTIONS,
  VORM_VAN_HULP_OPTIONS,
  labelFor,
} from './aanmeldingOptions'
import { envEmail, envText } from './env'
import { LogCode, logCode } from './logCode'

/**
 * Email for the Buro J.A.Z.Z. site, delivered through Cloudflare Email Routing.
 *
 * The Worker gets a `send_email` binding (see wrangler.jsonc) that can send FROM
 * a burojazz.com address TO the verified team destination address. We wrap it in a
 * Payload email adapter so the rest of the app just calls `payload.sendEmail(...)`
 * and swapping providers later is a one-file change.
 *
 * Requirements (one-time, in Cloudflare):
 *  1. Enable Email Routing on burojazz.com (⚠ this sets Cloudflare MX records).
 *  2. Verify the destination address (EMAIL_TO) as an Email Routing destination.
 *  3. Keep the `send_email` binding name in sync: AANMELDING_EMAIL.
 *
 * In local dev / the Payload CLI the binding does not exist, so mail is logged
 * instead of sent — production (accp) sends for real.
 */

const EMAIL_FROM = envEmail('EMAIL_FROM_ADDRESS', 'aanmelden@burojazz.com')
const EMAIL_FROM_NAME = envText('EMAIL_FROM_NAME', 'Buro J.A.Z.Z. website')
const EMAIL_TO = envEmail('AANMELDING_NOTIFY_TO', 'aanmeldingen@burojazz.com')

/**
 * From address for the confirmation sent back to the submitter. Unlike the team
 * notification (Email Routing → verified team inbox), this goes to an arbitrary
 * referrer, so it must send FROM a domain onboarded onto Cloudflare Email
 * Sending — see the AANMELDING_CONFIRM_EMAIL binding in wrangler.jsonc.
 */
const EMAIL_CONFIRM_FROM = envEmail(
  'EMAIL_CONFIRM_FROM_ADDRESS',
  'aanmelding@noreply.burojazz.com',
)

/** `send_email` binding names (see wrangler.jsonc). */
const NOTIFY_BINDING = 'AANMELDING_EMAIL'
const CONFIRM_BINDING = 'AANMELDING_CONFIRM_EMAIL'

/** The `send_email` binding shape (a subset of Cloudflare's SendEmail). */
type SendEmailBinding = { send: (message: unknown) => Promise<void> }

/** Resolve a Cloudflare `send_email` binding by name at runtime, or null outside the Worker. */
async function getEmailBinding(name: string): Promise<SendEmailBinding | null> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')
    const ctx = await getCloudflareContext({ async: true })
    const binding = (ctx.env as unknown as Record<string, unknown>)[name]
    return binding && typeof (binding as SendEmailBinding).send === 'function'
      ? (binding as SendEmailBinding)
      : null
  } catch {
    logCode('warn', LogCode.EMAIL_BINDING_UNAVAILABLE, { binding: name })
    return null
  }
}

function firstString(value: unknown): string | undefined {
  if (typeof value === 'string' && value !== '') return value
  if (!Array.isArray(value)) return undefined
  for (const item of value) {
    if (typeof item === 'string' && item !== '') return item
  }
  return undefined
}

/** Build a raw MIME message and hand it to the Cloudflare Email Routing binding. */
async function sendViaCloudflare(
  binding: SendEmailBinding,
  message: SendEmailOptions,
): Promise<void> {
  // `cloudflare:email` is a Workers built-in; keep it a runtime import so neither
  // the Node dev/CLI build nor the OpenNext esbuild bundling pass tries to resolve
  // it. The specifier is assembled at runtime (underscore stripped) so no bundler
  // can constant-fold it to a literal and attempt resolution — same guard style as
  // the sharp/wrangler imports in payload.config.ts.
  const emailSpecifier = 'cloudflare:_email'.replaceAll('_', '')
  const { EmailMessage } = (await import(
    /* webpackIgnore: true */ emailSpecifier
  )) as { EmailMessage: new (from: string, to: string, raw: string) => unknown }
  const { createMimeMessage, Mailbox } = await import('mimetext')

  // SendEmailOptions pulls `to` / `subject` from nodemailer. When that module
  // is unresolved the fields are an error type; read them as unknown instead.
  const fields = message as {
    to?: unknown
    from?: unknown
    subject?: unknown
    text?: unknown
    html?: unknown
    replyTo?: unknown
  }
  const to = firstString(fields.to) ?? EMAIL_TO
  const from = typeof fields.from === 'string' && fields.from !== '' ? fields.from : `${EMAIL_FROM_NAME} <${EMAIL_FROM}>`
  const fromAddr = from.match(/<([^>]+)>/)?.[1] ?? from
  const subject = typeof fields.subject === 'string' ? fields.subject : ''
  const text = typeof fields.text === 'string' ? fields.text : undefined
  const html = typeof fields.html === 'string' ? fields.html : undefined
  const replyTo = typeof fields.replyTo === 'string' ? fields.replyTo : undefined

  const mime = createMimeMessage()
  mime.setSender({ name: EMAIL_FROM_NAME, addr: fromAddr })
  mime.setRecipient(to)
  mime.setSubject(subject)
  // Reply-To must be a Mailbox instance — mimetext's address-header validator
  // rejects a plain string/object outright ("header value is invalid").
  if (replyTo) mime.setHeader('Reply-To', new Mailbox(replyTo))
  if (text) mime.addMessage({ contentType: 'text/plain', data: text })
  if (html) mime.addMessage({ contentType: 'text/html', data: html })
  if (!text && !html) {
    mime.addMessage({ contentType: 'text/plain', data: '' })
  }

  await binding.send(new EmailMessage(fromAddr, to, mime.asRaw()))
}

/** Payload email adapter backed by Cloudflare Email Sending (arbitrary `to`). */
export const cloudflareEmailAdapter: EmailAdapter = ({ payload }) => ({
  name: 'cloudflare-email-sending',
  defaultFromAddress: EMAIL_CONFIRM_FROM,
  defaultFromName: EMAIL_FROM_NAME,
  sendEmail: async (message: SendEmailOptions) => {
    // Auth mail (forgot-password) and any payload.sendEmail must reach arbitrary
    // inboxes — Email Routing cannot. Reuse the confirm Sending binding.
    const binding = await getEmailBinding(CONFIRM_BINDING)
    if (!binding) {
      payload.logger.info({
        msg: '[email] no Email Sending binding (dev/CLI) — logging instead of sending',
      })
      return
    }
    await sendViaCloudflare(binding, {
      ...message,
      from: message.from ?? `${EMAIL_FROM_NAME} <${EMAIL_CONFIRM_FROM}>`,
    })
  },
})

// ---------------------------------------------------------------------------
// Aanmelding notification
// ---------------------------------------------------------------------------

/** Strings and finite scalars only. Objects become '' so a row cannot render as "[object Object]". */
function textOf(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  return ''
}

const esc = (v: unknown): string =>
  textOf(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const nl2 = (v: unknown): string => esc(v).replace(/\n/g, '<br>')

type AanmeldingDoc = Record<string, unknown> & { id: string | number }

export function headerSafeSubject(subject: string): string {
  return subject
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
    .trim()
    .slice(0, 200)
}

/** Turn a stored aanmelding into { subject, text, html } for the team email. */
function buildAanmeldingEmail(doc: AanmeldingDoc): {
  subject: string
  text: string
  html: string
} {
  const g = (k: string) => textOf(doc[k])
  const arr = (k: string) => (Array.isArray(doc[k]) ? (doc[k] as string[]) : [])

  const problematiek = arr('problematiek').map((v) => labelFor(PROBLEMATIEK_OPTIONS, v))
  if (g('problematiekOverig')) problematiek.push(`Overig: ${g('problematiekOverig')}`)
  const vormVanHulp = arr('vormVanHulp').map((v) => labelFor(VORM_VAN_HULP_OPTIONS, v))
  const dsm = labelFor(DSM_OPTIONS, g('dsmDiagnoseBekend'))

  const siblings = (Array.isArray(doc.siblings) ? doc.siblings : []) as Record<string, unknown>[]
  const siblingLines = siblings
    .map((s) => `${textOf(s.leeftijd)} — ${labelFor(SIBLING_TYPE_OPTIONS, textOf(s.type))}`.trim())
    .filter((l) => l !== '—')

  const subject = headerSafeSubject(`Nieuwe aanmelding — ${g('clientNaam') || 'onbekend'}`)

  const rows: [string, string][] = [
    ['— Persoonsgegevens', ''],
    ['Naam client', g('clientNaam')],
    ['Geboortedatum', g('clientGeboortedatum')],
    ['Adres en woonplaats', g('clientAdres')],
    ['— Verwijzer', ''],
    ['Naam verwijzer', g('verwijzerNaam')],
    ['Organisatie', g('verwijzerOrganisatie')],
    ['Email', g('verwijzerEmail')],
    ['Telefoon', g('verwijzerTelefoon')],
    ['— Ouders / verzorgers', ''],
    ['Naam moeder/verzorgster', g('moederNaam')],
    ['Adres', g('moederAdres')],
    ['Email', g('moederEmail')],
    ['Telefoon', g('moederTelefoon')],
    ['Naam vader/verzorger', g('vaderNaam')],
    ['Adres (indien afwijkend)', g('vaderAdres')],
    ['Email (indien afwijkend)', g('vaderEmail')],
    ['Telefoon (indien afwijkend)', g('vaderTelefoon')],
    ['Zusjes/broertjes', siblingLines.join('; ')],
    ['— Reden van aanmelden', ''],
    ['Reden', g('redenAanmelden')],
    ['Hulpverleningsgeschiedenis', g('hulpverleningsgeschiedenis')],
    ['— Hulpvraag', ''],
    ['Problematiek', problematiek.join(', ')],
    ['DSM diagnose bekend?', dsm],
    ['Gewenste vorm van hulp', vormVanHulp.join(', ')],
  ]

  const text = rows
    .map(([k, v]) => (v === '' && k.startsWith('—') ? `\n${k.slice(2)}` : `${k}: ${v}`))
    .join('\n')

  const html = `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#291f09;line-height:1.5">
    <h2 style="color:#51c2cc">Nieuwe aanmelding via de website</h2>
    <table cellpadding="6" style="border-collapse:collapse;font-size:14px">
      ${rows
        .map(([k, v]) =>
          v === '' && k.startsWith('—')
            ? `<tr><td colspan="2" style="padding-top:14px;font-weight:700;color:#51c2cc">${esc(
                k.slice(2),
              )}</td></tr>`
            : `<tr><td style="vertical-align:top;color:#6b6455;white-space:nowrap">${esc(
                k,
              )}</td><td style="vertical-align:top;font-weight:600">${nl2(v)}</td></tr>`,
        )
        .join('')}
    </table>
    <p style="font-size:12px;color:#8a8577;margin-top:20px">Aanmelding #${esc(
      doc.id,
    )} · verstuurd vanaf de Buro J.A.Z.Z. website.</p>
  </body></html>`

  return { subject, text, html }
}

/** Email the team about a new aanmelding. Throws are handled by the caller. */
export async function sendAanmeldingNotification({
  payload,
  doc,
}: {
  payload: Payload
  doc: AanmeldingDoc
}): Promise<void> {
  const { subject, text, html } = buildAanmeldingEmail(doc)
  const replyTo = textOf(doc.verwijzerEmail).trim() || undefined
  // Team inbox stays on Email Routing (verified destination), not Payload's
  // Sending adapter used for auth / arbitrary recipients.
  const binding = await getEmailBinding(NOTIFY_BINDING)
  if (!binding) {
    payload.logger.info({
      msg: '[email] no team notify binding (dev/CLI) — logging instead of sending',
      to: EMAIL_TO,
      subject,
    })
    return
  }
  await sendViaCloudflare(binding, {
    to: EMAIL_TO,
    from: `${EMAIL_FROM_NAME} <${EMAIL_FROM}>`,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
  })
}

// ---------------------------------------------------------------------------
// Aanmelding confirmation (to the submitter)
// ---------------------------------------------------------------------------

/**
 * Confirmation email for the person who submitted the form (the verwijzer).
 * Deliberately minimal — it must NOT echo the sensitive intake data (health,
 * DSM, reason) back over email; it only acknowledges receipt.
 */
function buildAanmeldingConfirmation(
  doc: AanmeldingDoc,
  /** Optional staff message from the CMS (aanmelding-instellingen global). */
  extraMessage = '',
): {
  subject: string
  text: string
  html: string
} {
  const naam = textOf(doc.verwijzerNaam).trim()
  const client = textOf(doc.clientNaam).trim()
  const greeting = naam ? `Beste ${naam},` : 'Beste,'
  const voor = client ? ` voor ${client}` : ''
  const subject = 'Bevestiging van uw aanmelding — Buro J.A.Z.Z.'
  const message = extraMessage.trim()

  const text = `${greeting}

We hebben uw aanmelding${voor} in goede orde ontvangen. We nemen zo spoedig mogelijk contact met u op.
${message ? `\n${message}\n` : ''}
Heeft u vragen? U kunt deze e-mail beantwoorden.

Met vriendelijke groet,
Buro J.A.Z.Z.

— Dit is een automatische bevestiging (aanmelding #${doc.id}). Reageren op deze e-mail komt bij ons team terecht.`

  const html = `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#291f09;line-height:1.6">
    <h2 style="color:#51c2cc">Bedankt voor uw aanmelding</h2>
    <p>${esc(greeting)}</p>
    <p>We hebben uw aanmelding${esc(voor)} in goede orde ontvangen. We nemen zo spoedig mogelijk contact met u op.</p>
    ${message ? `<p>${nl2(message)}</p>` : ''}
    <p>Heeft u vragen? U kunt deze e-mail beantwoorden.</p>
    <p>Met vriendelijke groet,<br><strong>Buro J.A.Z.Z.</strong></p>
    <p style="font-size:12px;color:#8a8577;margin-top:20px">Dit is een automatische bevestiging (aanmelding #${esc(
      doc.id,
    )}). Reageren op deze e-mail komt bij ons team terecht.</p>
  </body></html>`

  return { subject, text, html }
}

/**
 * Email the submitter a receipt confirmation. Sent FROM the Email-Sending
 * subdomain (arbitrary recipient) via the CONFIRM_BINDING, with Reply-To set to
 * the team so replies land where they're read. Throws are handled by the caller.
 */
export async function sendAanmeldingConfirmation({
  payload,
  doc,
}: {
  payload: Payload
  doc: AanmeldingDoc
}): Promise<void> {
  const to = textOf(doc.verwijzerEmail).trim()
  if (!to) return

  // Optional staff message from the CMS. Best-effort: if the global/table is not
  // there yet (migration not applied) just send the standard acknowledgement.
  let extraMessage = ''
  try {
    const settings = (await payload.findGlobal({
      // Cast: the slug joins the typed GlobalSlug union only after `pnpm generate:types`.
      slug: 'aanmelding-instellingen' as never,
      overrideAccess: true,
    })) as { bevestigingBericht?: string | null } | null
    if (settings && typeof settings.bevestigingBericht === 'string') {
      extraMessage = settings.bevestigingBericht
    }
  } catch {
    logCode('warn', LogCode.EMAIL_SETTINGS_READ_FAILED, undefined, payload.logger)
  }

  const binding = await getEmailBinding(CONFIRM_BINDING)
  const { subject, text, html } = buildAanmeldingConfirmation(doc, extraMessage)
  if (!binding) {
    payload.logger.info({
      msg: '[email] no confirm send_email binding (dev/CLI) — logging instead of sending',
      to,
      subject,
    })
    return
  }
  await sendViaCloudflare(binding, {
    to,
    from: `Buro J.A.Z.Z. <${EMAIL_CONFIRM_FROM}>`,
    subject,
    text,
    html,
    replyTo: EMAIL_TO,
  })
}
