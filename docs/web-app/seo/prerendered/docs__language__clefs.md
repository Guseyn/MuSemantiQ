# Clefs — MuSemantiQ docs

> All the clefs of MSQ, from treble and bass to octave clefs, how to declare them, and what happens when a page has no clef.

# Clefs

A clef says which note each line of the stave is. You write it on its own line: the name of the clef and then the word `clef`.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/clefs#1-a-clef-applies-from-there-on)1. A Clef Applies From There On

A clef is drawn in the measure where you declare it, and it works for the next measures until another clef. You don't need to repeat it in every measure:

As you can see, the second measure has no clef, but its notes are still in the bass clef.

It doesn't matter on which line of the measure you write the clef. It's always drawn at the start of the measure, and it works for all units in the measure. To change the clef in the middle of a measure, see [Mid-measure clefs](https://musemantiq.com/docs/language/mid-measure-clefs).

## [](https://musemantiq.com/docs/language/clefs#2-no-clef-at-all)2. No Clef at All

If you don't declare a clef, no clef is drawn, but the notes are placed as if it was a treble clef. That's why the examples on the previous pages looked right without one:

## [](https://musemantiq.com/docs/language/clefs#3-all-clefs)3. All Clefs

MSQ supports eleven clefs. Some of them have other names, aliases, which you can use instead:

| Clef | Aliases |
| `treble clef` | `g clef` |
| `bass clef` | `f clef` |
| `alto clef` | `c clef` |
| `tenor clef` | – |
| `soprano clef` | – |
| `mezzo soprano clef` | `mezzo clef` |
| `baritone clef` | – |
| `octave up clef` | `octave clef`, `octave eight up clef`, `octave 8 up clef` |
| `octave down clef` | `octave eight down clef`, `octave 8 down clef` |
| `two octaves up clef` | `2 octaves up clef`, `octave fifteen up clef`, `octave 15 up clef` |
| `two octaves down clef` | `2 octaves down clef`, `octave fifteen down clef`, `octave 15 down clef` |

Here are the clefs that name a line of the stave. Each one has the same notes written, so they sound different in each clef:

The aliases draw the same clefs:

## [](https://musemantiq.com/docs/language/clefs#4-octave-clefs)4. Octave Clefs

The octave clefs are treble clefs with a small **8** or **15** above or below them. They move everything on the stave one or two octaves up or down:

The same with the other names from the table:

## [](https://musemantiq.com/docs/language/clefs#5-notes-without-an-octave-number)5. Notes Without an Octave Number

It's important to mention that a note without an octave number gets a default octave. The default octave depends on the clef, so that the note is somewhere around the stave:

| Clef | Default octave |
| treble | **4** |
| bass | **2** |
| alto, tenor, mezzo soprano, baritone | **3** |
| soprano | **4** |
| octave up | **5** |
| octave down | **3** |
| two octaves up | **6** |
| two octaves down | **2** |

So the same letters are in different octaves in different clefs:

When you change the clef, it's easier to write the octave numbers, like the examples above do.

**Side note:** A measure has one clef for each stave. If you write two clefs in the same measure, the second one doesn't replace the first one. It starts a second stave. More about that you can read in [Staves](https://musemantiq.com/docs/language/staves).

Read next: [Key signatures](https://musemantiq.com/docs/language/key-signatures)
