import crypto from 'crypto'

/** The address of the browser. nodes gives it only with HTTP/2, which all browsers use here. */
export function addressOf(stream) {
  const session = stream.session
  return (session && session.socket && session.socket.remoteAddress) || 'unknown'
}

/**
 * A code for a value (an address, a user agent) that is the same during one day (UTC).
 * It is hashed with a random salt that is deleted when the day is over, and after that
 * nobody can check which address a code was made from, or connect the codes of two days.
 */
export function dailyCode(db, value, time) {
  const day = new Date(time).toISOString().slice(0, 10)
  return crypto.createHash('sha256').update(`${saltOf(db, day)}|${value}`).digest('hex').slice(0, 24)
}

function saltOf(db, day) {
  const select = db.prepare(/*sql*/`
    SELECT
      salt
    FROM salts
    WHERE day = ?
  `)
  const saved = select.get(day)
  if (saved) {
    return saved.salt
  }
  // another worker can do the same at this moment: the first salt stays
  db.prepare(/*sql*/`
    INSERT OR IGNORE INTO salts (
      day,
      salt
    )
    VALUES (?, ?)
  `).run(day, crypto.randomBytes(32).toString('hex'))
  db.prepare(/*sql*/`
    DELETE FROM salts
    WHERE day < ?
  `).run(day)
  return select.get(day).salt
}
