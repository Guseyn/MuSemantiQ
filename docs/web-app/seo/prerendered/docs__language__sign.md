# Sign (Segno) — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Sign (Segno)

Each measure can have a sign (segno). You add it with `sign` inside the measure:

You can also write `segno` instead of `sign`:

As you can see, by default the segno is at the start of the measure. It's because it's usually used with "Dal segno", which tells the performer to go back to the last segno and play from there.

If you want the segno at the end of the measure, or want to say explicitly that it's at the start, just write it:

You can skip `the`: `at start of measure` and `at end of measure` work as well.

The sign moves up or down by itself, depending on the notes in the measure:

But you can correct it:

Here we moved the sign up by one interval between stave lines.

The MIDI player also follows the segno: when it meets a "D.S." instruction, it jumps back to it. The instructions are written with `repetition note`, see [Repetition instructions](https://musemantiq.com/docs/language/repetition-instructions).

Read next: [Coda](https://musemantiq.com/docs/language/coda)
