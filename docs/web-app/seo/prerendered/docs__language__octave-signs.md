# Octave Signs — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Octave Signs

An octave sign says that the music under it sounds one or two octaves higher or lower than written. You can put it on one unit, or on a group of units with a bracket.

## [](https://musemantiq.com/docs/language/octave-signs#1-octave-signs-for-single-units)1. Octave Signs for Single Units

Let's see how you can add an octave sign to a single unit:

Instead of `up` and `down`, you can write `higher` and `lower`, and `2` instead of `two`:

An octave sign is placed up or down automatically, but you can still move it:

Here `1 up` moves the octave sign up by one interval between stave lines, and `1 down` moves it down by one interval.

## [](https://musemantiq.com/docs/language/octave-signs#2-octave-signs-with-brackets)2. Octave Signs With Brackets

For several units, you write the octave sign after the music, like a [slur](https://musemantiq.com/docs/language/slurs). The bracket goes from the first unit to the last one:

A bracket can run through several measures:

You can write the start and the finish as `from` and `to`, or as `starts at` and `finishes at` (`begins` and `ends` work too).

You can move an octave sign with a bracket up or down too:

Like slurs, you can write all octave signs after all the lines, and name the line for each of them:

The coordinates of units work almost the same as for [slurs](https://musemantiq.com/docs/language/slurs). You have to remember the following rules:

1. If you don't write `line` after the octave sign, it applies to the last line above it.
2. If you don't write `measure`, `stave` and `voice`, it means the first measure, the first stave and the first voice.
3. Next to a `unit` you can write only `measure` (like `first note in first measure`). `stave` and `voice` go right after the octave sign, for the whole bracket, because an octave sign can't go from one stave or voice to another. `line` can't go next to a unit, because each octave sign belongs to the line where it's written.
4. If the last unit is in the same `measure` as the first one, you don't need to repeat it.

Here is an octave sign on the lower stave of a grand staff:

It's important to mention that an octave sign also changes what you hear: the units under it are played one or two octaves higher or lower. More about playback you can read in [MIDI settings](https://musemantiq.com/docs/language/midi-settings).

Read next: [Glissando](https://musemantiq.com/docs/language/glissando)
