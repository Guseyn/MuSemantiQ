# Rests — MuSemantiQ docs

> Add rests to a score in MSQ: how to set their duration, move them up or down, and write a rest for a whole measure.

# Rests

Notes, and chords that you will see soon, are called sound units, or just units. A rest is a unit too. It takes its place in the music like a note, but it's silent.

Let's start with a simple one:

## [](https://musemantiq.com/docs/language/rests#1-duration-of-a-rest)1. Duration of a Rest

Like a note, a rest is a quarter by default. You set its duration the same way, before the word `rest`:

All the durations from [Durations](https://musemantiq.com/docs/language/durations) work for rests:

As you remember, a duration stays until you change it. A rest gets it from the units before it, and the units after it get the rest's duration:

Rests can have [dots](https://musemantiq.com/docs/language/dots) as well:

## [](https://musemantiq.com/docs/language/rests#2-vertical-position-of-a-rest)2. Vertical Position of a Rest

By default, a rest is in the middle of the stave. One way to move it is to write `top rest`, `middle rest` or `bottom rest`. You can write `mid` instead of `middle`:

The duration goes before the position:

Another way is to write a note and mark it with `is rest`. Then the rest is drawn where that note would be:

`1/4 rest` and `1/4 g is rest` are both quarter rests. The only difference is that the second one is drawn on the line of `g`. Such a rest can have a duration, an octave and dots like any note, so you can easily mark and unmark notes as rests:

It's important to mention that `rest` alone is a unit, and `is rest` is something you say about a note. So `c is rest` is one silent unit, not a note and then a rest.

## [](https://musemantiq.com/docs/language/rests#3-measure-rests)3. Measure Rests

A rest for a whole measure is not a unit like the rests above. It's a property of the measure. You can read about it in [Measures](https://musemantiq.com/docs/language/measures).

Read next: [Accidentals](https://musemantiq.com/docs/language/accidentals)
