import crypto from 'crypto'

import { BadRequestError } from './http.js'
import { savedPasswordHash } from './password.js'

const COOKIE = 'analytics_session'
const DAYS = 30
// JavaScript can't read it, and it goes only to /analytics/... of this site
const ATTRIBUTES = 'Path=/analytics; HttpOnly; Secure; SameSite=Strict'

// "<when it ends>.<signature>", signed with the password's hash: a new password ends all sessions
export function sessionCookie(passwordHash) {
  const endsAt = Date.now() + DAYS * 24 * 60 * 60 * 1000
  return `${COOKIE}=${endsAt}.${signatureOf(endsAt, passwordHash)}; Max-Age=${DAYS * 24 * 60 * 60}; ${ATTRIBUTES}`
}

export function expiredSessionCookie() {
  return `${COOKIE}=; Max-Age=0; ${ATTRIBUTES}`
}

export function signedInOrThrow401(headers) {
  const passwordHash = savedPasswordHash()
  const cookie = String(headers.cookie || '').split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`))
  if (!passwordHash || !cookie || !isValid(cookie.slice(COOKIE.length + 1), passwordHash)) {
    throw new BadRequestError('Sign in first', 401)
  }
}

function isValid(value, passwordHash) {
  const [endsAt, signature] = value.split('.')
  const expected = signatureOf(endsAt, passwordHash)
  return Number(endsAt) > Date.now() &&
    Boolean(signature) &&
    signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
}

function signatureOf(endsAt, passwordHash) {
  return crypto.createHmac('sha256', passwordHash).update(String(endsAt)).digest('base64url')
}
