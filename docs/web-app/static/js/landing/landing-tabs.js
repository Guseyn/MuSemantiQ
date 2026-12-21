/*
  <div is="landing-tabs" data-tabs>
    <div data-tab-list> <button data-tab="api">Low-level API</button> … </div>
    <div data-tab-panel="api"> … </div> …
  </div>

  One panel at a time, chosen by the buttons above. The buttons and panels are
  paired by name (data-tab and data-tab-panel), and the roles, ids and keyboard
  are wired here, so the markup stays a plain list of buttons and a plain list of
  panels: ← and → move along the tabs, Home and End go to the first and last.

  The same element is the slideshow of "What you get" and "What it reads". For
  that it takes three optional parts, found anywhere inside it but not inside a
  panel (a panel can hold tabs of its own):

    <button data-tab-prev>   one back, wrapping round to the last
    <button data-tab-next>   one on, wrapping round to the first
    <span data-tab-count>    "03 / 08", kept up to date

  and, with data-swipe, a finger drags the panel sideways and lets go of it:
  far enough and the next or previous one comes in, otherwise it springs back. data-direction says which
  way the last move went ("next" or "prev"), so the styles can slide the new
  panel in from the side it came from.

  Without JavaScript every panel is shown, one after another, which is still the
  whole of the content.

  A tab and its panel behind a feature flag that is off (data-feature, see
  /css/features.css) are hidden, and left out here: the arrows skip them, and
  each slide's own "03 / 08" (data-slide-count) is written again from the slides
  that are left.
*/
import isFlaggedOff from '/js/landing/isFlaggedOff.js'

let tabsOnPage = 0

// How far a finger has to travel sideways, and how much further than it went up
// or down, before it counts as a swipe rather than a scroll or a tap.
const SWIPE_DISTANCE = 48
const SWIPE_RATIO = 1.5
// How far it moves before it is known to be a drag sideways and starts to follow
const DRAG_START = 8

class LandingTabs extends HTMLDivElement {
  #list = null
  #buttons = []
  #panels = []
  #count = null
  #swipeStart = null
  #dragging = false

  connectedCallback() {
    // Its own tabs only: a panel can hold tabs of its own (the web components do)
    const list = this.querySelector(':scope > [data-tab-list], :scope > * > [data-tab-list]')
    this.#buttons = list
      ? [ ...list.querySelectorAll(':scope > [data-tab]') ].filter((button) => !isFlaggedOff(button))
      : []
    this.#panels = [ ...this.querySelectorAll(':scope > [data-tab-panel], :scope > * > [data-tab-panel]') ]
      .filter((panel) => !isFlaggedOff(panel))
    if (!list || !this.#buttons.length) {
      return
    }
    this.#list = list

    const prefix = `landing-tabs-${++tabsOnPage}`
    list.setAttribute('role', 'tablist')
    for (const button of this.#buttons) {
      const panel = this.#panelOf(button)
      button.setAttribute('role', 'tab')
      button.id = `${prefix}-tab-${button.dataset.tab}`
      if (panel) {
        panel.setAttribute('role', 'tabpanel')
        panel.id = `${prefix}-panel-${button.dataset.tab}`
        panel.setAttribute('aria-labelledby', button.id)
        button.setAttribute('aria-controls', panel.id)
      }
      button.addEventListener('click', this.#onClick)
    }
    list.addEventListener('keydown', this.#onKeydown)

    this.#own('[data-tab-prev]')?.addEventListener('click', () => this.#step(-1))
    this.#own('[data-tab-next]')?.addEventListener('click', () => this.#step(1))
    this.#count = this.#own('[data-tab-count]')
    this.#numberSlides()

    if (this.hasAttribute('data-swipe')) {
      for (const panel of this.#panels) {
        panel.addEventListener('pointerdown', this.#onPointerDown)
        panel.addEventListener('pointermove', this.#onPointerMove)
        panel.addEventListener('pointerup', this.#onPointerUp)
        panel.addEventListener('pointercancel', this.#onPointerCancel)
      }
    }

    this.setAttribute('data-enhanced', 'true')
    this.#select(this.#buttons[0], { focus: false, animate: false })
  }

  #numberSlides() {
    const pad = (n) => String(n).padStart(2, '0')
    this.#panels.forEach((panel, index) => {
      const count = panel.querySelector('[data-slide-count]')
      if (count) {
        count.textContent = `${pad(index + 1)} / ${pad(this.#panels.length)}`
      }
    })
  }

  // A part of this element, not of a panel's tabs nested inside it
  #own(selector) {
    return [ ...this.querySelectorAll(selector) ]
      .find((element) => element.closest('[is="landing-tabs"]') === this) || null
  }

  #panelOf(button) {
    return this.#panels.find((panel) => panel.dataset.tabPanel === button.dataset.tab)
  }

  #current() {
    return this.#buttons.findIndex((button) => button.getAttribute('aria-selected') === 'true')
  }

  #step(by) {
    const last = this.#buttons.length - 1
    const index = this.#current() + by
    this.#select(this.#buttons[index > last ? 0 : index < 0 ? last : index], {
      focus: false,
      direction: by > 0 ? 'next' : 'prev'
    })
  }

  #onClick = (event) => {
    this.#select(event.currentTarget, { focus: false })
  }

  #onKeydown = (event) => {
    const index = this.#buttons.indexOf(document.activeElement)
    if (index === -1) {
      return
    }
    const last = this.#buttons.length - 1
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last
    }[event.key]
    if (next === undefined) {
      return
    }
    event.preventDefault()
    this.#select(this.#buttons[next], { focus: true })
  }

  #onPointerDown = (event) => {
    // A mouse drags to select text; only a finger or a pen swipes
    if (event.pointerType === 'mouse') {
      return
    }
    this.#swipeStart = { x: event.clientX, y: event.clientY }
  }

  #onPointerMove = (event) => {
    const start = this.#swipeStart
    if (!start) {
      return
    }
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!this.#dragging) {
      if (Math.abs(dx) < DRAG_START || Math.abs(dx) <= Math.abs(dy) * SWIPE_RATIO) {
        return
      }
      this.#dragging = true
      this.setAttribute('data-dragging', '')
    }
    event.currentTarget.style.translate = `${dx}px 0`
  }

  #onPointerUp = (event) => {
    const start = this.#swipeStart
    const panel = event.currentTarget
    const dragged = this.#dragging
    this.#endDrag(panel)
    if (!start) {
      return
    }
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) >= SWIPE_DISTANCE && (dragged || Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO)) {
      this.#step(dx < 0 ? 1 : -1)
    }
  }

  #onPointerCancel = (event) => {
    this.#endDrag(event.currentTarget)
  }

  // The panel springs back from wherever the finger left it (see landing.css)
  #endDrag(panel) {
    this.#swipeStart = null
    this.#dragging = false
    this.removeAttribute('data-dragging')
    panel.style.translate = ''
  }

  #select(chosen, { focus, animate = true, direction }) {
    const from = this.#current()
    const to = this.#buttons.indexOf(chosen)
    if (animate && from !== -1 && from !== to) {
      this.setAttribute('data-direction', direction || (to > from ? 'next' : 'prev'))
    }
    for (const button of this.#buttons) {
      const isChosen = button === chosen
      button.setAttribute('aria-selected', String(isChosen))
      // Only the chosen tab is in the Tab order; the arrows move between them
      button.tabIndex = isChosen ? 0 : -1
      const panel = this.#panelOf(button)
      if (panel) {
        panel.hidden = !isChosen
      }
    }
    if (this.#count) {
      const pad = (n) => String(n).padStart(2, '0')
      this.#count.textContent = `${pad(to + 1)} / ${pad(this.#buttons.length)}`
    }
    /*
      Keep the chosen tab in view when the list scrolls sideways (on a phone).
      The list is scrolled, not the tab into view: that would also scroll the
      page, to wherever the list is.
    */
    const list = this.#list
    if (animate && list.scrollWidth > list.clientWidth) {
      list.scrollTo({
        left: chosen.offsetLeft - list.offsetLeft - (list.clientWidth - chosen.offsetWidth) / 2,
        behavior: 'smooth'
      })
    }
    if (focus) {
      chosen.focus()
    }
  }
}

customElements.define('landing-tabs', LandingTabs, { extends: 'div' })
