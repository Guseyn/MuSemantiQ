import scrollToScreen from '/js/landing/scrollToScreen.js'
import isFlaggedOff from '/js/landing/isFlaggedOff.js'

/*
  <nav is="landing-rail" data-rail aria-label="Sections"></nav>

  One notehead per screen, built from the screens themselves, so there is one
  list to change. The screens do not all exist at load: everything that engraves
  is inside the font loader, which is a <template> until the fonts are registered.
  So the rail is rebuilt, in document order, whenever a screen says it has
  arrived in the document, and a screen that turns up late still lands in the
  right place rather than on the end.

  A screen behind a feature flag that is off is hidden (see /css/features.css),
  so it gets no notehead, and the screens after it are numbered on, without a gap.

  The address follows the screen being read (#toolkit, #how, and none for the
  first one), so the address bar is always a link to it that can be shared, as
  a docs heading's share link is. replaceState, not location.hash: the page must
  not jump, and reading down the page should not fill the back button.

  An address that names a screen is honoured even when that screen arrives late
  (inside the font loader): the rail scrolls to it when it turns up, and leaves
  the address alone until the reader has got there, so the first screen being
  current at load doesn't overwrite the link someone was sent.
*/
class LandingRail extends HTMLElement {
  /*
    Kept rather than read back off the dots, because the dots do not last: the
    rail is rebuilt when the rest of the screens come in, and the first screen
    has usually been marked current by then. It does not become current again
    until the reader scrolls, so without this the rebuilt rail would show none.
  */
  #currentId = null
  #rebuildIsQueued = false
  // The screen the address named at load, until the reader is on it
  #arrivingAt = decodeURIComponent(window.location.hash.slice(1)) || null

  connectedCallback() {
    this.#rebuild()
    // Fonts, images and the engraved examples change the heights above it once more
    window.addEventListener('load', this.#onLoad, { once: true })
    // Once the reader moves the page themselves, the address follows them
    for (const name of [ 'wheel', 'touchmove', 'keydown' ]) {
      window.addEventListener(name, this.#readerMoved, { once: true, passive: true })
    }
    document.addEventListener('landing:screen-connected', this.#queueRebuild)
    document.addEventListener('landing:screen-current', this.#onCurrent)
    this.addEventListener('click', this.#onClick)
  }

  disconnectedCallback() {
    window.removeEventListener('load', this.#onLoad)
    for (const name of [ 'wheel', 'touchmove', 'keydown' ]) {
      window.removeEventListener(name, this.#readerMoved)
    }
    document.removeEventListener('landing:screen-connected', this.#queueRebuild)
    document.removeEventListener('landing:screen-current', this.#onCurrent)
    this.removeEventListener('click', this.#onClick)
  }

  // The screens inside the font loader all arrive in one insertion: one rebuild.
  #queueRebuild = () => {
    if (this.#rebuildIsQueued) {
      return
    }
    this.#rebuildIsQueued = true
    queueMicrotask(() => {
      this.#rebuildIsQueued = false
      this.#rebuild()
    })
  }

  #rebuild() {
    const dots = document.createDocumentFragment()
    const screens = [ ...document.querySelectorAll('[data-screen]') ]
      .filter((screen) => !isFlaggedOff(screen))
    screens.forEach((screen, index) => {
      screen.setAttribute('data-number', String(index).padStart(2, '0'))
    })
    for (const screen of screens) {
      const label = screen.getAttribute('data-label') || screen.id
      const dot = document.createElement('a')
      dot.href = `#${screen.id}`
      dot.setAttribute('data-label', label)
      dot.setAttribute('aria-label', label)
      dots.appendChild(dot)
    }
    this.replaceChildren(dots)
    this.#mark()
    this.#goToArriving()
  }

  #onLoad = () => {
    this.#goToArriving()
    /*
      Something by that name that isn't a screen to read (an anchor elsewhere, or
      a screen whose feature is off): nothing to wait for. A name not in the page
      at all may still be on its way in the font loader, so that one waits, until
      the reader moves the page.
    */
    const element = this.#arrivingAt && document.getElementById(this.#arrivingAt)
    if (element && (!element.hasAttribute('data-screen') || isFlaggedOff(element))) {
      this.#arrivingAt = null
    }
  }

  #readerMoved = () => {
    this.#arrivingAt = null
  }

  #goToArriving = () => {
    if (!this.#arrivingAt) {
      return
    }
    const screen = document.getElementById(this.#arrivingAt)
    if (!screen || !screen.hasAttribute('data-screen') || isFlaggedOff(screen)) {
      // Not a screen (yet): an ordinary anchor, or one still inside the font loader
      return
    }
    screen.scrollIntoView({ block: 'start' })
  }

  #onCurrent = (event) => {
    this.#currentId = event.detail.id
    this.#mark()
    if (this.#arrivingAt) {
      if (this.#currentId !== this.#arrivingAt) {
        return
      }
      this.#arrivingAt = null
    }
    this.#showInAddress(this.#currentId)
  }

  #showInAddress(id) {
    const first = document.querySelector('[data-screen]')
    const hash = first && first.id === id ? '' : `#${id}`
    if (window.location.hash !== hash) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`)
    }
  }

  #mark() {
    for (const dot of this.children) {
      if (this.#currentId && dot.getAttribute('href') === `#${this.#currentId}`) {
        dot.setAttribute('aria-current', 'true')
      } else {
        dot.removeAttribute('aria-current')
      }
    }
  }

  #onClick = (event) => {
    const dot = event.target.closest('a[href^="#"]')
    if (dot && scrollToScreen(dot.getAttribute('href').slice(1))) {
      event.preventDefault()
      // The reader chose where to go: a link they were sent no longer applies
      this.#arrivingAt = null
      this.#showInAddress(dot.getAttribute('href').slice(1))
    }
  }
}

customElements.define('landing-rail', LandingRail, { extends: 'nav' })
