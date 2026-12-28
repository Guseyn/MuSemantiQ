// <visits-graph data-internal-state="${report}">: the views and the visitors of a period
// as two lines. The pointer, or the arrow keys, show the numbers of one point.

const SVG = 'http://www.w3.org/2000/svg'
const HEIGHT = 260
const MARGIN = { top: 12, right: 16, bottom: 28, left: 48 }
const SERIES = [
  { key: 'views', title: 'Views' },
  { key: 'visitors', title: 'Visitors' }
]

class VisitsGraph extends HTMLElement {
  #resizeObserver = null
  #selected = null

  constructor() {
    super()
    this.ehtmlActivated = false
  }

  connectedCallback() {
    this.addEventListener('ehtml:activated', () => this.#onEHTMLActivated(), { once: true })
  }

  disconnectedCallback() {
    if (this.#resizeObserver) {
      this.#resizeObserver.disconnect()
    }
  }

  #onEHTMLActivated() {
    if (this.ehtmlActivated) {
      return
    }
    this.ehtmlActivated = true
    this.removeAttribute('data-internal-state')
    this.tabIndex = 0
    this.setAttribute('role', 'img')
    this.setAttribute('aria-label', 'Views and visitors over time. The same numbers are in the table of the section "Views".')
    this.addEventListener('pointermove', (event) => this.#selectNearest(event))
    this.addEventListener('pointerleave', () => this.#select(null))
    this.addEventListener('blur', () => this.#select(null))
    this.addEventListener('keydown', (event) => this.#selectWithKeys(event))
    this.#resizeObserver = new ResizeObserver(() => this.#draw())
    this.#resizeObserver.observe(this)
  }

  #draw() {
    const width = this.clientWidth
    if (width === 0) {
      return
    }
    const { points, step } = this.internalState
    const ticks = ticksUpTo(Math.max(...points.map(point => point.views)))
    const plotWidth = width - MARGIN.left - MARGIN.right
    const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
    this.x = (i) => MARGIN.left + (points.length === 1 ? plotWidth / 2 : i / (points.length - 1) * plotWidth)
    this.y = (value) => MARGIN.top + plotHeight - value / ticks.at(-1) * plotHeight

    const svg = element('svg', { width, height: HEIGHT, 'aria-hidden': 'true' })
    for (const tick of ticks) {
      svg.append(
        element('line', { x1: MARGIN.left, x2: width - MARGIN.right, y1: this.y(tick), y2: this.y(tick), 'data-elm': 'grid' }),
        element('text', { x: MARGIN.left - 8, y: this.y(tick), dy: '0.35em', 'text-anchor': 'end' }, formatNumber(tick))
      )
    }
    // as many dates as fit, counted from the last one
    const every = Math.ceil(points.length / Math.max(2, Math.floor(plotWidth / 72)))
    points.forEach((point, i) => {
      if ((points.length - 1 - i) % every === 0) {
        svg.append(element('text', { x: this.x(i), y: HEIGHT - 8, 'text-anchor': points.length > 1 && i === points.length - 1 ? 'end' : 'middle' }, pointName(point, step, { isShort: true })))
      }
    })
    svg.append(element('line', { y1: MARGIN.top, y2: MARGIN.top + plotHeight, 'data-elm': 'cursor', visibility: 'hidden' }))
    for (const { key } of SERIES) {
      const line = points.map((point, i) => `${this.x(i)},${this.y(point[key])}`).join(' ')
      if (key === 'views') {
        svg.append(element('polygon', { points: `${this.x(0)},${this.y(0)} ${line} ${this.x(points.length - 1)},${this.y(0)}`, 'data-elm': 'area' }))
      }
      svg.append(element('polyline', { points: line, 'data-series': key }))
      // the last point is always marked, and moves to the one that is selected
      svg.append(element('circle', { r: 5, 'data-series': key }))
    }

    const readout = document.createElement('div')
    readout.setAttribute('data-elm', 'readout')
    readout.hidden = true
    this.replaceChildren(svg, readout)
    this.#select(null)
  }

  #selectNearest(event) {
    const { points } = this.internalState
    const x = event.clientX - this.getBoundingClientRect().left
    const share = (x - MARGIN.left) / (this.clientWidth - MARGIN.left - MARGIN.right)
    this.#select(Math.min(points.length - 1, Math.max(0, Math.round(share * (points.length - 1)))))
  }

  #selectWithKeys(event) {
    const last = this.internalState.points.length - 1
    const current = this.#selected === null ? last : this.#selected
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key]
    if (next === undefined) {
      return
    }
    event.preventDefault()
    this.#select(Math.min(last, Math.max(0, next)))
  }

  #select(i) {
    this.#selected = i
    const readout = this.querySelector('[data-elm="readout"]')
    if (!readout) {
      return
    }
    const { points, step } = this.internalState
    const shown = i === null ? points.length - 1 : i
    for (const { key } of SERIES) {
      const circle = this.querySelector(`circle[data-series="${key}"]`)
      circle.setAttribute('cx', this.x(shown))
      circle.setAttribute('cy', this.y(points[shown][key]))
    }
    const cursor = this.querySelector('[data-elm="cursor"]')
    cursor.setAttribute('x1', this.x(shown))
    cursor.setAttribute('x2', this.x(shown))
    cursor.setAttribute('visibility', i === null ? 'hidden' : 'visible')

    readout.hidden = i === null
    if (i === null) {
      return
    }
    const title = document.createElement('span')
    title.textContent = pointName(points[i], step)
    readout.replaceChildren(title, ...SERIES.map(series => {
      const row = document.createElement('span')
      row.setAttribute('data-series', series.key)
      const number = document.createElement('b')
      number.textContent = formatNumber(points[i][series.key])
      row.append(number, ` ${series.title.toLowerCase()}`)
      return row
    }))
    // on the side of the point where there is more space
    const isRight = this.x(i) > this.clientWidth / 2
    readout.style.left = isRight ? '' : `${this.x(i) + 12}px`
    readout.style.right = isRight ? `${this.clientWidth - this.x(i) + 12}px` : ''
  }
}

function element(name, attributes, text) {
  const node = document.createElementNS(SVG, name)
  for (const [attribute, value] of Object.entries(attributes)) {
    node.setAttribute(attribute, value)
  }
  if (text !== undefined) {
    node.textContent = text
  }
  return node
}

// 0, 50, 100, 150: round numbers, whole ones, up to the largest value or a bit more
function ticksUpTo(largest) {
  const rough = Math.max(largest, 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(1, [1, 2, 5, 10].map(n => n * power).find(n => n >= rough))
  const ticks = [0]
  while (ticks.at(-1) < Math.max(largest, 1)) {
    ticks.push(ticks.at(-1) + step)
  }
  return ticks
}

customElements.define('visits-graph', VisitsGraph)
