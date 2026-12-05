'use strict'

/**
 * The sizes of the page as MSQ styles, from the proportions of the picture, so
 * the page is drawn as the one read: as many measures fit on a line, the
 * staves and the lines are as far apart, the headings as big against the
 * music. Each is measured in staff spaces, which MSQ's sizes are in too (all
 * but `page line width`, which is in pixels at the default font size, 8.5).
 *
 * - `page line width`: the widest stave of the page;
 * - `interval between staves`: the median gap between the staves of a system,
 *   from the bottom line of one to the top line of the next;
 * - `interval between lines`: the median gap between systems, the same way;
 * - the font sizes of the title and the subtitles, from the height of their
 *   letters (`size` in the reading's texts).
 *
 * Only what the reading measured is written, and a size far outside what a
 * page has (a stave or a heading read wrong) is left to MSQ's default.
 * Returns the custom styles as the parser gives them: names to strings.
 */

const DEFAULT_FONT_SIZE = 8.5
const LIMITS = {
  pageLineMaxWidth: [ 300, 2400 ],
  intervalBetweenStaves: [ 3, 24 ],
  intervalBetweenPageLines: [ 3, 30 ],
  titleFontSize: [ 1.5, 14 ],
  subtitleFontSize: [ 1.2, 10 ],
  leftSubtitleFontSize: [ 1.2, 10 ],
  rightSubtitleFontSize: [ 1.2, 10 ]
}
const TEXT_SIZE_STYLES = { title: 'titleFontSize', subtitle: 'subtitleFontSize', leftSubtitle: 'leftSubtitleFontSize', rightSubtitle: 'rightSubtitleFontSize' }

export default function calculatePageStyles (reading) {
  const styles = {}
  const set = (name, value, step) => {
    const [ low, high ] = LIMITS[name]
    if (Number.isFinite(value) && value >= low && value <= high) {
      styles[name] = `${Math.round(value / step) * step}`
    }
  }
  const layout = reading.layout || {}
  const sp = layout.staffSpace
  const staves = layout.staves || []
  if (sp > 0 && staves.length > 0) {
    set('pageLineMaxWidth', Math.max(...staves.map((stave) => stave.x1 - stave.x0)) / sp * DEFAULT_FONT_SIZE, 1)
    const systems = new Map()
    for (const stave of staves) {
      systems.set(stave.system, [ ...(systems.get(stave.system) || []), stave ])
    }
    const ordered = [ ...systems.keys() ].sort((one, other) => one - other)
      .map((system) => systems.get(system).sort((one, other) => one.y0 - other.y0))
    const withinSystems = ordered.flatMap((system) => system.slice(1).map((stave, index) => (stave.y0 - system[index].y1) / sp))
    const betweenSystems = ordered.slice(1).map((system, index) => (system[0].y0 - ordered[index][ordered[index].length - 1].y1) / sp)
    set('intervalBetweenStaves', median(withinSystems), 0.5)
    set('intervalBetweenPageLines', median(betweenSystems), 0.5)
  }
  const texts = reading.texts || {}
  for (const [ field, name ] of Object.entries(TEXT_SIZE_STYLES)) {
    if (texts[field] && texts[field].size) {
      set(name, texts[field].size, 0.1)
    }
  }
  // 0.1 steps can come out as 3.3000000000000003
  for (const name of Object.keys(styles)) {
    styles[name] = `${Number(Number(styles[name]).toFixed(1))}`
  }
  return styles
}

function median (values) {
  if (values.length === 0) {
    return NaN
  }
  const sorted = [ ...values ].sort((one, other) => one - other)
  return sorted[Math.floor(sorted.length / 2)]
}
