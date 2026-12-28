import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { promisify } from 'util'

// The deployer writes this file, and it is in .gitignore. It is read each time,
// so a new password works without a restart.
const PASSWORD_FILE = path.join('docs/web-app', 'data', 'analytics-password.json')

const scrypt = promisify(crypto.scrypt)

/** The hash is saved, not the password: "<salt>:<hash>" */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = await scrypt(password, salt, 64)
  return `${salt}:${hash.toString('hex')}`
}

export function savedPasswordHash(file = PASSWORD_FILE) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8')).passwordHash || null
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null
    }
    throw error
  }
}

export async function isPasswordRight(password, savedHash) {
  if (typeof password !== 'string') {
    return false
  }
  const [salt, hash] = savedHash.split(':')
  const expected = Buffer.from(hash, 'hex')
  return crypto.timingSafeEqual(await scrypt(password, salt, expected.length), expected)
}
