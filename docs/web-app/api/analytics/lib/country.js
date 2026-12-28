import fs from 'fs'

// Made from the IANA time zone database (zone.tab and its links), which is in the public domain
const COUNTRIES = new Map(Object.entries(
  JSON.parse(fs.readFileSync(new URL('./countriesOfTimeZones.json', import.meta.url), 'utf-8'))
))

/** "Europe/Berlin" → "DE", or null. No address is looked up, and a VPN doesn't change it. */
export default function countryOf(timeZone) {
  return COUNTRIES.get(timeZone) || null
}
