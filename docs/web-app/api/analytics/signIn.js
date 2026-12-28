import openDatabase from './lib/database.js'
import { BadRequestError, jsonBody, streamErrorResponse, streamSuccessResponse } from './lib/http.js'
import { isPasswordRight, savedPasswordHash } from './lib/password.js'
import { sessionCookie } from './lib/session.js'
import { addressOf, dailyCode } from './lib/visitor.js'

const MAXIMAL_FAILED_ATTEMPTS = 10
const ATTEMPTS_ARE_KEPT_FOR = 15 * 60 * 1000

// POST /analytics/session { password }
export default async function ({ stream }) {
  try {
    const { password } = await jsonBody(stream)
    const hash = savedPasswordHash()
    if (!hash) {
      throw new BadRequestError('No password is set yet: set it in the deployer, on the Analytics page', 503)
    }

    const db = openDatabase()
    const time = Date.now()
    const address = dailyCode(db, addressOf(stream), time)
    db.prepare(/*sql*/`
      DELETE FROM sign_in_attempts
      WHERE time < ?
    `).run(time - ATTEMPTS_ARE_KEPT_FOR)
    const { count } = db.prepare(/*sql*/`
      SELECT
        COUNT(*) AS count
      FROM sign_in_attempts
      WHERE address = ?
    `).get(address)
    if (count >= MAXIMAL_FAILED_ATTEMPTS) {
      throw new BadRequestError('Too many attempts. Try again in 15 minutes.', 429)
    }
    // before the check, so that attempts made at the same time are counted too
    db.prepare(/*sql*/`
      INSERT INTO sign_in_attempts (
        address,
        time
      )
      VALUES (?, ?)
    `).run(address, time)
    if (!await isPasswordRight(password, hash)) {
      throw new BadRequestError('Wrong password', 401)
    }
    db.prepare(/*sql*/`
      DELETE FROM sign_in_attempts
      WHERE address = ?
    `).run(address)

    streamSuccessResponse(stream, { signedIn: true }, { 'set-cookie': sessionCookie(hash) })
  } catch (error) {
    streamErrorResponse(stream, error)
  }
}
