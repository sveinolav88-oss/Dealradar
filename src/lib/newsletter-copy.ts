/** Shown next to the checkbox and stored with the signup. Bump the version when the text changes. */
export const NEWSLETTER_CONSENT_VERSION = '2026-12-16'

export const NEWSLETTER_CONSENT_TEXT =
  'Ja, send meg Ukens beste deals på e-post. DealRadar sender omtrent én e-post i uken. Vi lagrer e-postadressen, tidspunktet og denne teksten til jeg melder meg av eller ber om sletting. Jeg blir ikke med før jeg har bekreftet på e-post, og jeg kan melde meg av når som helst.'

export const signupMessages = {
  confirm_sent: 'Sjekk e-posten din og trykk Bekreft. Se også i søppelpost. Du blir ikke med før du har bekreftet.',
  confirm_queued: 'Vi har lagret påmeldingen. Bekreftelseseposten sendes så snart e-postsending er klar. Du blir ikke med før du har bekreftet.',
  already_confirmed: 'Du er allerede påmeldt. Neste e-post med Ukens beste deals kommer på torsdag.',
  invalid_email: 'Skriv inn en gyldig e-postadresse.',
  consent_required: 'Kryss av i boksen for å si ja til e-posten.',
  unavailable: 'Påmelding er ikke tilgjengelig akkurat nå. Prøv igjen senere.',
} as const

export type SignupMessageKey = keyof typeof signupMessages
