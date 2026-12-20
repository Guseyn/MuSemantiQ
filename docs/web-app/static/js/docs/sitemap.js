/*
  The documentation, as data. One list, read by three things:

    the sidebar   — renders sections, groups and pages in this order
    the router    — turns /docs/<section>/<page> into a markdown URL
    the lint      — derives, from this order, which concepts an example on a
                    given page is allowed to use (see docs/concepts.js)

  Order is meaning here. The language section is deliberately NOT in the order of
  the reference material it came from: it is in the order the language is learnt,
  because every example is gradual — no page shows a concept an earlier page has
  not introduced. Moving a page up or down re-checks every example under it.

  A section lists its `pages`, or, when it is long, `groups` of them: { title,
  pages }, each a collapsible heading in the sidebar. A page is { slug, title }.
  Its markdown lives at /md/<section.slug>/<page.slug>.md and its URL is
  /docs/<section.slug>/<page.slug>. The nesting is there because the sidebar is
  an e-for-each over this list, and a template can only follow a shape, not work
  one out.

  A section of exactly one page is that page: the sidebar shows it as a single
  link, with the section's icon and title, rather than a heading to open. Its page
  keeps a slug, so its URL is still /docs/<section.slug>/<page.slug>.

  A section may also carry `links`: { title, href, icon } entries the sidebar
  lists after its pages. They leave the site, so they are not pages — allPages
  never sees them, and neither do the router and the lint.

  Each section's sidebar icon is /images/sidebar/<section.slug>.svg.

  A section may belong to a feature flag: `feature: 'omr'`. While the server has
  that flag off (window.docsFeatures, from /js/features.js) the section is left
  out of the sitemap, so the sidebar doesn't list it and the router finds no page
  at its URLs. Outside a browser there are no flags, and every section is in.
*/

import mdVersions from '#docs/md-versions.js'
const everySection = [
  {
    slug: 'getting-started',
    title: 'Getting started',
    pages: [
      { slug: 'what-it-is', title: 'What MuSemantiQ is' },
      { slug: 'full-setup', title: 'Full setup' },
      { slug: 'where-to-go-next', title: 'Where to go next' }
    ]
  },
  {
    slug: 'language',
    title: 'MSQ Language',
    groups: [
      {
        title: 'Notes on a Page',
        pages: [
          { slug: 'first-notes', title: 'Your First Notes' },
          { slug: 'octaves', title: 'Octaves' },
          { slug: 'durations', title: 'Durations' },
          { slug: 'dots', title: 'Dots' },
          { slug: 'rests', title: 'Rests' },
          { slug: 'accidentals', title: 'Accidentals' },
          { slug: 'comments', title: 'Comments' }
        ]
      },
      {
        title: 'Grouping Notes',
        pages: [
          { slug: 'chords', title: 'Chords' },
          { slug: 'beams', title: 'Beams' },
          { slug: 'stems', title: 'Stems' },
          { slug: 'ties', title: 'Ties' },
          { slug: 'tuplets', title: 'Tuplets' }
        ]
      },
      {
        title: 'The Page',
        pages: [
          { slug: 'measures', title: 'Measures' },
          { slug: 'clefs', title: 'Clefs' },
          { slug: 'key-signatures', title: 'Key Signatures' },
          { slug: 'time-signatures', title: 'Time Signatures' },
          { slug: 'staves', title: 'Staves' },
          { slug: 'voices', title: 'Voices' },
          { slug: 'page-lines', title: 'Page Lines' },
          { slug: 'titles-and-page-meta', title: 'Titles and Page Meta' }
        ]
      },
      {
        title: 'Marks on Units',
        pages: [
          { slug: 'articulations', title: 'Articulations' },
          { slug: 'ornaments', title: 'Ornaments' },
          { slug: 'dynamics', title: 'Dynamics' },
          { slug: 'text-labels', title: 'Text Labels' },
          { slug: 'grace-units', title: 'Grace Units' },
          { slug: 'ghost-units', title: 'Ghost Units' },
          { slug: 'parentheses', title: 'Parentheses' },
          { slug: 'breath-marks', title: 'Breath Marks' },
          { slug: 'arpeggiated-chords', title: 'Arpeggiated Chords' },
          { slug: 'chord-letters', title: 'Chord Letters' },
          { slug: 'lyrics', title: 'Lyrics' },
          { slug: 'mid-measure-clefs', title: 'Mid-Measure Clefs' },
          { slug: 'mid-measure-key-signatures', title: 'Mid-Measure Key Signatures' },
          { slug: 'centralized-units', title: 'Centralized Units' },
          { slug: 'adjusting-units', title: 'Adjusting Units' }
        ]
      },
      {
        title: 'Spans',
        pages: [
          { slug: 'slurs', title: 'Slurs' },
          { slug: 'crescendo-and-diminuendo', title: 'Crescendo and Diminuendo' },
          { slug: 'octave-signs', title: 'Octave Signs' },
          { slug: 'glissando', title: 'Glissando' },
          { slug: 'tremolo', title: 'Tremolo' },
          { slug: 'pedal-marks', title: 'Pedal Marks' }
        ]
      },
      {
        title: 'Measure Furniture',
        pages: [
          { slug: 'barlines', title: 'Barlines' },
          { slug: 'repeat-signs', title: 'Repeat Signs' },
          { slug: 'volta-brackets', title: 'Volta Brackets' },
          { slug: 'sign', title: 'Sign (Segno)' },
          { slug: 'coda', title: 'Coda' },
          { slug: 'repetition-instructions', title: 'Repetition Instructions' },
          { slug: 'fermata-over-barline', title: 'Fermata Over Barline' },
          { slug: 'tempo-and-metronome-marks', title: 'Tempo and Metronome Marks' },
          { slug: 'measure-numbers', title: 'Measure Numbers' },
          { slug: 'instrument-titles', title: 'Instrument Titles' },
          { slug: 'cross-stave-connections', title: 'Cross-Stave Connections' },
          { slug: 'cross-stave-chords', title: 'Cross-Stave Chords' },
          { slug: 'similes', title: 'Similes' }
        ]
      },
      {
        title: 'Layout and Styles',
        pages: [
          { slug: 'unit-spacing', title: 'Unit Spacing' },
          { slug: 'colours', title: 'Colours' },
          { slug: 'fonts', title: 'Fonts' },
          { slug: 'page-format', title: 'Page Format' },
          { slug: 'style-reference', title: 'The Full Style Reference' }
        ]
      },
      {
        title: 'Operational',
        pages: [
          { slug: 'handling-errors', title: 'Handling Errors' },
          { slug: 'midi-settings', title: 'MIDI Settings' }
        ]
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'command-index', title: 'Command Index' }
        ]
      }
    ]
  },
  {
    slug: 'api',
    title: 'Low-Level API',
    pages: [
      { slug: 'overview', title: 'Low-Level API' }
    ]
  },
  {
    slug: 'worker',
    title: 'Worker',
    pages: [
      { slug: 'overview', title: 'Worker' }
    ]
  },
  {
    slug: 'components',
    title: 'Web Components',
    pages: [
      { slug: 'overview', title: 'Web Components' }
    ]
  },
  {
    slug: 'showdown',
    title: 'Showdown Extensions',
    pages: [
      { slug: 'overview', title: 'Showdown Extensions' }
    ]
  },
  {
    slug: 'ehtml',
    title: 'With EHTML',
    pages: [
      { slug: 'overview', title: 'With EHTML' }
    ]
  },
  {
    slug: 'omr',
    title: 'Sheet Music Recognition',
    feature: 'omr',
    pages: [
      { slug: 'overview', title: 'Sheet Music Recognition' },
      { slug: 'setup', title: 'Setup' },
      { slug: 'api', title: 'API' },
      { slug: 'worker', title: 'In a Worker' },
      { slug: 'components', title: 'Web Components' },
      { slug: 'accuracy', title: 'How Well It Reads' }
    ]
  },
  {
    slug: 'examples',
    title: 'Example apps',
    pages: [
      { slug: 'browser-app', title: 'Browser app' },
      { slug: 'cli', title: 'CLI' }
    ]
  },
  {
    slug: 'tools',
    title: 'Tools, natively',
    pages: [
      { slug: 'smufl-font-generator', title: 'SMuFL to music-js font' },
      { slug: 'magenta-soundfont-builder', title: 'Magenta soundfont builder' }
    ]
  },
  {
    slug: 'dev-tools',
    title: 'Dev tools',
    pages: [
      { slug: 'overview', title: 'Overview' },
      { slug: 'font-viewer', title: 'Font viewer' },
      { slug: 'music-font-generator', title: 'Music font generator' },
      { slug: 'soundfont-generator', title: 'Magenta soundfont generator' },
      { slug: 'test-viewer', title: 'Test viewer' }
    ]
  },
  {
    slug: 'testing',
    title: 'Testing',
    pages: [
      { slug: 'the-suites', title: 'The four suites' },
      { slug: 'baselines', title: 'Baselines' },
      { slug: 'coverage', title: 'Coverage' }
    ]
  },
  {
    slug: 'reference',
    title: 'Reference',
    pages: [
      { slug: 'glossary', title: 'Glossary' },
      { slug: 'faq', title: 'FAQ and limitations' },
      { slug: 'license', title: 'License' },
      { slug: 'changelog', title: 'Changelog' }
    ],
    links: [
      { title: 'GitHub', href: 'https://github.com/Guseyn/MuSemantiQ', icon: '/images/sidebar/github.svg' }
    ]
  }
]

function isShown(section) {
  if (!section.feature || typeof window === 'undefined') {
    return true
  }
  return window.docsFeatures?.[section.feature] === true
}

export const sitemap = everySection.filter(isShown)

/** A page's markdown, with its ?v= when caching is on (see md-versions.js) */
function mdUrl(ref) {
  const version = mdVersions[ref]
  return version ? `/md/${ref}.md?v=${version}` : `/md/${ref}.md`
}

/** Every page, flattened, in reading order. The lint's page index is this order. */
export function allPages() {
  const flat = []
  for (const section of sitemap) {
    const groups = section.groups || [{ title: null, pages: section.pages }]
    for (const group of groups) for (const page of group.pages) {
      flat.push({
        ...page,
        group: group.title,
        section: section.slug,
        sectionTitle: section.title,
        url: `/docs/${section.slug}/${page.slug}`,
        md: mdUrl(`${section.slug}/${page.slug}`),
        ref: `${section.slug}/${page.slug}`
      })
    }
  }
  return flat
}

/** The page a /docs/... pathname names, or null. */
export function pageByPath(pathname) {
  const parts = pathname.split('/').filter((part) => part !== '')
  if (parts[0] !== 'docs') {
    return null
  }
  if (parts.length < 3) {
    return allPages()[0]
  }
  return allPages().find(
    (page) => page.section === parts[1] && page.slug === parts[2]
  ) || null
}
