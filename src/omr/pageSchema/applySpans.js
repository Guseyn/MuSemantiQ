'use strict'

/**
 * The reading's spans, put on the units their ends fell on, as the page schema
 * keeps them: the same key on the first unit and, with `finish`, on the last.
 *
 * - A tie goes on the unit of its first note: `tiedWithNext` in one line, and
 *   `tiedAfter` and `tiedBefore` on its two units when a line break cuts it.
 * - A slur, a hairpin, an octave sign and a pedal take a numbered key.
 * - An octave sign over one unit is that unit's mark, not a span.
 *
 * A span whose ends are missing, or that would need a mark a unit already has,
 * is left out and recorded in `context.repairs`.
 */

export default function applySpans (reading, context) {
  const { unitOfEvent, eventOfNote, counters, repairs } = context
  const ends = (span) => {
    const fromEvent = span.kind === 'tie' ? eventOfNote.get(span.from) : span.from
    const toEvent = span.kind === 'tie' ? eventOfNote.get(span.to) : span.to
    return [ unitOfEvent.get(fromEvent), unitOfEvent.get(toEvent) ]
  }
  for (const span of reading.spans) {
    const [ from, to ] = ends(span)
    if (!from || !to) {
      repairs.push({ ...(from || to || {}).where, kind: 'spanEnd', text: `a ${span.kind} without both ends was left out` })
      continue
    }
    if (span.kind === 'tie') {
      if (from.where.line === to.where.line) {
        from.unit.tiedWithNext = {}
      } else {
        from.unit.tiedAfter = {}
        to.unit.tiedBefore = {}
      }
    } else if (span.kind === 'slur') {
      if (from.unit === to.unit) {
        continue
      }
      const key = `slur-${++counters.slur}`
      from.unit.slurMarks = [ ...(from.unit.slurMarks || []), { key } ]
      to.unit.slurMarks = [ ...(to.unit.slurMarks || []), { key, finish: true } ]
    } else if (span.kind === 'hairpin') {
      if (from.unit === to.unit || from.unit.dynamicChangeMark || to.unit.dynamicChangeMark) {
        repairs.push({ ...from.where, kind: 'hairpin', text: `a ${span.type} that could not be placed was left out` })
        continue
      }
      const key = `crescendo-or-diminuendo-${++counters.hairpin}`
      from.unit.dynamicChangeMark = { key, type: span.type === 'diminuendo' ? 'diminuendo' : 'crescendo', direction: span.below ? 'down' : 'up' }
      to.unit.dynamicChangeMark = { key, finish: true }
    } else if (span.kind === 'octave') {
      const octaveNumber = span.size === 15 ? '15' : '8'
      const octavePostfix = span.size === 15 ? 'ma' : 'va'
      if (from.unit === to.unit) {
        from.unit.articulationParams = [
          ...(from.unit.articulationParams || []),
          { name: 'octaveSign', aboveBelowOverUnderStaveLines: true, direction: span.direction, textValue: octaveNumber, subTextValue: octavePostfix }
        ]
        continue
      }
      if (from.unit.octaveSignMark || to.unit.octaveSignMark) {
        repairs.push({ ...from.where, kind: 'octave', text: 'an octave sign that overlaps another was left out' })
        continue
      }
      const key = `octave-sign-${++counters.octave}`
      from.unit.octaveSignMark = { key, octaveNumber, octavePostfix, direction: span.direction }
      to.unit.octaveSignMark = { key, finish: true }
    } else if (span.kind === 'pedal') {
      if (from.unit === to.unit || from.unit.pedalMark || to.unit.pedalMark) {
        repairs.push({ ...from.where, kind: 'pedal', text: 'a pedal mark that could not be placed was left out' })
        continue
      }
      const key = `pedal-${++counters.pedal}`
      from.unit.pedalMark = { key, textValue: 'Ped.', start: true, finish: false }
      to.unit.pedalMark = { key, release: true, finish: true }
    }
  }
}
