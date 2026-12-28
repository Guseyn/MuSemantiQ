const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|monitor|curl|wget|python|java\/|okhttp|axios|node|go-http|scrapy|phantom/i

// The first match wins: most browsers also call themselves Chrome and Safari
const BROWSERS = [
  ['Edge', /\bEdgA?\/|\bEdgiOS\//],
  ['Opera', /\bOPR\/|\bOPiOS\/|\bOPT\//],
  ['Yandex Browser', /\bYaBrowser\//],
  ['Samsung Internet', /\bSamsungBrowser\//],
  ['DuckDuckGo', /\bDuckDuckGo\/|\bDdg\//],
  ['Vivaldi', /\bVivaldi\//],
  ['Firefox', /\bFirefox\/|\bFxiOS\//],
  ['Chrome', /\bChrome\/|\bChromium\/|\bCriOS\//],
  ['Safari', /\bSafari\//]
]

export function isBot(userAgent) {
  return !userAgent || BOTS.test(userAgent)
}

export default function browserOf(headers) {
  // Brave has the user agent of Chrome, and says its name only here
  if (/"Brave"/.test(String(headers['sec-ch-ua'] || ''))) {
    return 'Brave'
  }
  const userAgent = String(headers['user-agent'] || '')
  const browser = BROWSERS.find(([, pattern]) => pattern.test(userAgent))
  return browser ? browser[0] : 'Other'
}
