# Fermata Over Barline — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Fermata Over Barline

A fermata over a barline belongs to the measure, not to a unit. It's drawn over the closing barline of the measure, and it means the music pauses there. You add it right after `measure`:

The same can be written on one line with `measure`:

It works like `ends with double barline` from [Barlines](https://musemantiq.com/docs/language/barlines): `ends with fermata` must come right after `measure`, before anything else: before a clef, a stave or a unit.

You can also write the fermata as a separate command. It belongs to the current measure and can go anywhere in it:

`fermata` on its own works as well.

It's important to mention that this is not the same as `with fermata` on a unit, which you know from [Articulations](https://musemantiq.com/docs/language/articulations):

- a unit fermata is drawn over (or under) its unit and holds that unit;
- a fermata over a barline is drawn over the barline and holds the end of the whole measure.

Here are both:

When the music is played, a fermata over a barline adds a pause of **2.5** seconds after the measure, and a unit fermata adds a pause of **2** seconds after its unit. You can change both with the `fermata duration` setting, see [MIDI settings](https://musemantiq.com/docs/language/midi-settings).

Read next: [Tempo and metronome marks](https://musemantiq.com/docs/language/tempo-and-metronome-marks)
