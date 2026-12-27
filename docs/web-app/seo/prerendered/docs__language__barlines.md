# Barlines — MuSemantiQ docs

> Choose the barlines of each measure in MSQ, at its start and at its end, or leave the opening one out.

# Barlines

A barline belongs to a measure. A measure can open with a barline and close with one. By default, the first measure on each page line opens with a barline, and every measure closes with a plain barline. But you can easily change that:

There are two ways to write a barline:

1. As a part of the `measure` command: `measure ends with double barline` on one line, or `ends with double barline` on the lines right after `measure`. They must come right after `measure`, before anything else: before a clef, a stave or a unit.
2. As a separate command: `closing double barline`, `opening double bold barline`, `no opening barline`. They also belong to the current measure, but you can write them anywhere in it.

Here is the second way, written after the music of the measure:

## [](https://musemantiq.com/docs/language/barlines#1-measure-without-an-opening-barline)1. Measure Without an Opening Barline

The first measure on each line starts with a barline. To start a measure without it:

You can also write:

- `measure without opening barline`
- `measure starts without barline`
- `measure opens without barline`
- `measure with no start barline`

`bar line` as two words works as well.

Or as a separate command:

`no start barline` is the same command.

## [](https://musemantiq.com/docs/language/barlines#2-opening-barlines)2. Opening Barlines

There are two opening barlines: plain and double bold. The first measure on a line gets a plain one by default, but you can also write it explicitly:

You can also write `measure opens with barline` or `measure begins with barline`. As a separate command, it's `opening barline` or `start barline`.

It's important to mention that a plain opening barline is drawn only on the first measure of a line, because in the middle of a line the previous measure already has a closing barline there.

A double bold barline can open any measure:

You can write `bold double barline` as well. Or as a separate command:

## [](https://musemantiq.com/docs/language/barlines#3-closing-barlines)3. Closing Barlines

There are four closing barlines: plain, double, dotted and double bold. Plain is the default, but you can also write it explicitly:

A double barline:

A dotted barline:

And a double bold barline, the one that usually ends a piece:

Instead of `closes` you can write `finishes` or `ends`. As separate commands, they are `closing barline`, `closing double barline`, `closing dotted barline` and `closing double bold barline`:

A measure can have both an opening and a closing barline, written on the lines after `measure`:

Read next: [Repeat signs](https://musemantiq.com/docs/language/repeat-signs)
