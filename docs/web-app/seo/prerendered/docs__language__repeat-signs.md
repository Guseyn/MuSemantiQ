# Repeat Signs — MuSemantiQ docs

> Add repeat signs at the start or at the end of a measure in MSQ, and combine them with the barline you want.

# Repeat Signs

A repeat sign belongs to a measure, like a barline. You can add it at the start of a measure, at the end, or both:

It's important to mention that a repeat sign draws only the dots. The barline next to them is the usual barline of the measure, so you choose it yourself. Usually it's a double bold barline:

As you remember from [Barlines](https://musemantiq.com/docs/language/barlines), the lines right after `measure` must come before anything else in the measure. The same goes for `with repeat sign at the start` and `with repeat sign at the end`.

Instead of `repeat sign`, you can write `colon`:

You can also write a repeat sign as a separate command. It belongs to the current measure and can go anywhere in it:

**Important note:** if a separate `repeat sign` comes right after a line of units, put an empty line before it. Otherwise `repeat` is read as "repeat the last unit", which is a [simile](https://musemantiq.com/docs/language/similes). `colon` doesn't have this problem:

If you write just `repeat sign` (or `with repeat sign`), without a side, the dots are drawn on both sides of the measure:

`at start` and `at end`, without `the`, work as well.

Repeat signs are also played. When the MIDI player reaches a repeat sign at the end of a measure, it goes back to the last repeat sign at the start of a measure, or to the beginning if there is none, and plays that part once more. More about playback you can read in [MIDI settings](https://musemantiq.com/docs/language/midi-settings).

Read next: [Volta brackets](https://musemantiq.com/docs/language/volta-brackets)
