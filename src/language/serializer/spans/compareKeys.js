'use strict'

/**
 * Keys compare by their kind and then by their number, so `slur-10` comes after
 * `slur-9`.
 */

const numberOf = (key) => {
  const found = /(\d+)$/.exec(key)
  return found ? Number(found[1]) : 0
}

const prefixOf = (key) => key.replace(/\d+$/, '')

export default function compareKeys (one, other) {
  return prefixOf(one).localeCompare(prefixOf(other)) || numberOf(one) - numberOf(other)
}
