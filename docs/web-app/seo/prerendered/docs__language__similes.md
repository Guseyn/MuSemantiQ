# Similes — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Similes

A simile is a mark that says "repeat what came before", so you don't write the same music again. A simile can repeat:

1. a unit: you write it after the unit;
2. a range of units: a separate command after the music;
3. the previous measure: a property of a measure;
4. the two previous measures: a property of a measure.

## [](https://musemantiq.com/docs/language/similes#1-simile-as-a-unit)1. Simile as a Unit

A simile is a sound unit, like notes, rests and chords. Let's start with a simple example, where we repeat a note several times:

As you can see, `repeat` goes right after the unit, and `N times` says how many times. Without `N times`, the unit is repeated once. You can also write `repeat via simile`:

A simile has the same duration as the unit it repeats:

It works for chords as well:

By default, simile marks are in the middle of the stave. But you can easily change that:

All you need is to write a number and a direction. `2 down` moves the mark down by two intervals between stave lines.

## [](https://musemantiq.com/docs/language/similes#2-simile-for-a-range-of-units)2. Simile for a Range of Units

A simile can also repeat a range of units. Here we point to units by their positions, like for [slurs](https://musemantiq.com/docs/language/slurs):

The simile is drawn in the measure, but the `simile` command doesn't have to be written there. You can write all similes after all measures:

As you may notice, we didn't write a page line for the simile above. In this case, it takes the last line before `simile`. That's why `measure 1` is the first measure of the second line.

Let's put the simile before the second line:

You can also just name the line:

If you don't write `measure`, `stave` or `voice`, the simile takes the first measure, the first stave and the first voice of the line. Here we write all of them:

As you can see, the line, the measure, the stave and the voice go right after `simile`, and the units go after `from` and `to` (or `starts at` and `finishes at`).

It's important to mention that similes are sound units. The `simile` command is not a part of the measure, but the simile marks it adds are units of the measure. Let's take a look at the following example:

As you can see, you need to be careful with unit positions: the 4th unit above is actually the first simile. So the range we repeated includes a simile. This is not what we want, so let's fix it:

By default, a simile for a range of units is drawn as if it repeats the previous beat. MSQ doesn't know what your beat is, so you say yourself whether you repeat one beat or several beats:

As you can see, the beat above is 3/8:

- in the first measure, we repeat one previous beat, so the simile mark has just two strokes;
- in the second measure, we repeat two previous beats, so the mark has two strokes and a dot on each side.

You can write `simile` instead of `repeat`, and `prev` or `prev.` instead of `previous`.

**Important note:** if a range simile that starts with `repeat` comes right after a line of units, put an empty line before it. Otherwise `repeat` is read as a simile of the last unit. `simile` doesn't have this problem.

The same example with beams, to show the beats:

Similes are lined up by their durations, like other units:

Like in the previous section, you can move simile marks up or down:

## [](https://musemantiq.com/docs/language/similes#3-simile-of-the-previous-measure)3. Simile of the Previous Measure

Like a [measure rest](https://musemantiq.com/docs/language/measures), a simile of the previous measure is a property of a measure:

It can also be written on one line with `measure`, and you can say how many times:

To repeat the previous measure once, you don't need to write the number:

A simile of the previous measure applies to all the staves:

As a separate command, the number works the same way:

You can write `repeat` instead of `simile`, `for` instead of `of`, and `prev` or `prev.` instead of `previous`.

## [](https://musemantiq.com/docs/language/similes#4-simile-of-the-two-previous-measures)4. Simile of the Two Previous Measures

In the same way, you can repeat the two previous measures:

To repeat them once, you don't need to write the number:

It also applies to all the staves:

You can also write it as a separate command:

`2` can be written instead of `two`.

Similes are not only drawn. The MIDI player plays the repeated units, measures and ranges as if they were written out in full.

Read next: [Unit spacing](https://musemantiq.com/docs/language/unit-spacing)
