const MAXIMAL_LENGTH = 300
const MAXIMAL_SOURCE_LENGTH = 60

// host of the referrer → name. Subdomains count too: l.facebook.com, old.reddit.com…
const SOURCES = [
  ['Google', /^(www\.)?google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/],
  ['Gemini', /^gemini\.google\.com$/],
  ['Gmail', /^mail\.google\.com$|^com\.google\.android\.gm$/],
  ['Bing', /(^|\.)bing\.com$/],
  ['DuckDuckGo', /(^|\.)duckduckgo\.com$/],
  ['Yandex', /(^|\.)(yandex\.[a-z.]+|ya\.ru)$/],
  ['Yahoo', /(^|\.)yahoo\.(com|co\.[a-z]+)$/],
  ['Ecosia', /(^|\.)ecosia\.org$/],
  ['Brave Search', /^search\.brave\.com$/],
  ['Baidu', /(^|\.)baidu\.com$/],
  ['ChatGPT', /(^|\.)(chatgpt\.com|chat\.openai\.com)$/],
  ['Claude', /(^|\.)claude\.ai$/],
  ['Perplexity', /(^|\.)perplexity\.ai$/],
  ['Copilot', /^copilot\.microsoft\.com$/],
  ['Telegram', /(^|\.)(t\.me|telegram\.(org|me))$|^org\.telegram\./],
  ['WhatsApp', /(^|\.)(whatsapp\.com|wa\.me)$/],
  ['X', /(^|\.)(x\.com|twitter\.com|t\.co)$/],
  ['Facebook', /(^|\.)(facebook\.com|fb\.com|fb\.me)$/],
  ['Instagram', /(^|\.)instagram\.com$/],
  ['LinkedIn', /(^|\.)(linkedin\.com|lnkd\.in)$|^com\.linkedin\./],
  ['Reddit', /(^|\.)(reddit\.com|redd\.it)$|^com\.reddit\./],
  ['YouTube', /(^|\.)(youtube\.com|youtu\.be)$/],
  ['Hacker News', /^news\.ycombinator\.com$/],
  ['GitHub', /(^|\.)github\.(com|io)$/],
  ['VK', /(^|\.)vk\.(com|ru)$/]
]

/**
 * Where a visit came from:
 *   source    a name: utm_source of the link, else the site it was on, else "Direct"
 *   referrer  the page with the link, without its query: "news.ycombinator.com/item"
 * Both are null for a page opened from another page of this site.
 */
export default function sourceOf({ isEntry, referrer, source }, authority) {
  if (isEntry !== true) {
    return { source: null, referrer: null }
  }
  const url = urlOf(referrer)
  const isOwnPage = url !== null && hostWithoutWww(url.hostname) === hostWithoutWww(String(authority || '').split(':')[0])
  const campaign = typeof source === 'string' ? source.trim().slice(0, MAXIMAL_SOURCE_LENGTH) : ''
  if (isOwnPage && !campaign) {
    return { source: null, referrer: null }
  }
  return {
    source: campaign ? nameOfCampaign(campaign) : url ? nameOfHost(url.hostname) : 'Direct',
    referrer: url && !isOwnPage ? `${hostWithoutWww(url.hostname)}${url.pathname.replace(/\/$/, '')}`.slice(0, MAXIMAL_LENGTH) : null
  }
}

function urlOf(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return null
  }
  const url = new URL(value)
  return url.hostname ? url : null
}

function hostWithoutWww(host) {
  return host.toLowerCase().replace(/^www\./, '')
}

function nameOfHost(host) {
  const known = SOURCES.find(([, pattern]) => pattern.test(host.toLowerCase()))
  return known ? known[0] : hostWithoutWww(host)
}

// utm_source=telegram and a link from t.me are the same source
function nameOfCampaign(campaign) {
  const known = SOURCES.find(([name]) => name.toLowerCase() === campaign.toLowerCase())
  return known ? known[0] : nameOfHost(campaign)
}
