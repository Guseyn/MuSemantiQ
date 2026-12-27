# Stems — MuSemantiQ docs

> Set stems up or down in MSQ, for single notes and for chords, and see which direction each voice gets by default.

# Stems

By default, stems go up in the first voice and down in other voices. It doesn't depend on how high or low the notes are, so on a page with one voice every stem goes up:

You will see voices in [Voices](https://musemantiq.com/docs/language/voices).

## [](https://musemantiq.com/docs/language/stems#1-changing-a-stem-direction)1. Changing a Stem Direction

But you can easily change that with `with stem up` or `with stem down`:

You can skip `with`. It works the same:

## [](https://musemantiq.com/docs/language/stems#2-a-stem-direction-sticks)2. A Stem Direction Sticks

As you may notice in the first example of the previous section, the stem of `f` goes down, although nothing is written on it. When you change the stem direction of one note, all the next notes in the same voice get it too, until you change it again:

Like durations, the last stem direction is remembered for each stave and each voice separately, and it goes on through new lines of the text.

A stem direction goes with the other marks of a unit, in any order:

## [](https://musemantiq.com/docs/language/stems#3-stems-of-chords)3. Stems of Chords

For chords it works the same:

If you write a stem direction on a chord and another one on a note in that chord, the last one wins:

A chord has only one stem, and it's very important to let a user see mistakes visually. So for chords, it's recommended to write the stem direction right after `chord`.

## [](https://musemantiq.com/docs/language/stems#4-stems-in-the-serializer)4. Stems in the Serializer

When the serializer turns a page back into text, it writes the stem direction of every note and chord, even where you didn't write one. If the text doesn't say it, the parser figures out the stem direction itself. Writing it out is what lets a page schema turn into text and back without any change. More about that you can read in [The page schema](https://musemantiq.com/docs/api/overview).

Read next: [Ties](https://musemantiq.com/docs/language/ties)
