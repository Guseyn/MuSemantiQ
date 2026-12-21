# Text Labels — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Text Labels

A text label is a short text on a unit: a fingering, a string number, a word. It's useful for fingerpicking, or for anything else you want next to a note.

Let's start with a simple example:

As you can see, by default a text label is placed on the left of the note, where an accidental would be.

## [](https://musemantiq.com/docs/language/text-labels#1-the-key-word)1. The Key Word

The text goes in quotes, double or single. You can omit the `text` key word:

## [](https://musemantiq.com/docs/language/text-labels#2-above-below-and-beside)2. Above, Below and Beside

A text label can be above a unit, below it, or beside it:

`up` and `down`, and `over` and `under`, mean the same as `above` and `below`:

## [](https://musemantiq.com/docs/language/text-labels#3-chords)3. Chords

For a chord, the text label goes on the `chord` line, above or below the chord. By default, it's above:

Or you can give each note in a chord its own label, the same way as for a single note:

`beside` works only for notes. A whole chord can't have a label beside it, because it doesn't have one note head to stand next to.

## [](https://musemantiq.com/docs/language/text-labels#4-above-or-below-the-stave)4. Above or Below the Stave

If you want a text label above or below the stave, not next to the unit, add `stave`:

You can also write `staff` instead of `stave`: `with text "a" under staff`.

## [](https://musemantiq.com/docs/language/text-labels#5-vertical-correction)5. Vertical Correction

A text label above or below a unit is always placed for you. But you can still move it yourself: `1 up` moves it up by one interval between stave lines, and `1 down` moves it down by one:

It's important to mention that a label `beside` a note can't be moved, because it is placed exactly like an accidental.

**Side note:** a text label belongs to one unit only. Sung words are different: they are lined up with each other across the whole page line, so they have their own command. More about that you can read in [Lyrics](https://musemantiq.com/docs/language/lyrics).

Read next: [Grace units](https://musemantiq.com/docs/language/grace-units)
