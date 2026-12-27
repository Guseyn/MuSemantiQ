# Chord Letters — MuSemantiQ docs

> Write chord symbols above the music in MSQ, like in lead sheets and guitar parts, with superscripts and special symbols.

# Chord Letters

Chord letters (chord symbols) show the harmony above the music, like in lead sheets and guitar parts. You add a chord letter to a unit with `with chord` and the symbol in quotes:

## [](https://musemantiq.com/docs/language/chord-letters#1-any-unit-in-any-voice-and-on-any-stave)1. Any Unit, in Any Voice and on Any Stave

You can add a chord letter to any unit, in any voice and on any stave. So you choose exactly where in time it is:

As you can see, no matter where you declare chord letters, they are drawn above the whole measure, over their units. This is different from other marks on units. A chord letter belongs to the whole measure, not to the stave of its unit, because it shows the harmony of all the staves at once.

A chord can carry a chord letter too, on its `chord` line:

## [](https://musemantiq.com/docs/language/chord-letters#2-below-the-measure)2. Below the Measure

If you want a chord letter below the measure, you just write it:

As you may notice, you write `below measure` only once. All the following chord letters stay below, until you write `above measure`.

The word `measure` is optional. `over` and `under` mean the same as `above` and `below`. You can also use `up` and `down`:

## [](https://musemantiq.com/docs/language/chord-letters#3-vertical-position)3. Vertical Position

The vertical position of chord letters is set automatically, but you can correct it:

`1 up` moves the chord letter up by one interval between stave lines.

## [](https://musemantiq.com/docs/language/chord-letters#4-superscripts)4. Superscripts

Let's see how you can write a superscript in a chord letter:

Everything after `^` is a superscript. A slash `/` ends it. After the slash you write the bass note of a slash chord, and it can have its own superscript:

You have to remember the following rules:

1. There is at most one `/` in a chord letter.
2. There is at most one `^` on each side of the `/`.

If a chord letter breaks one of them, it's not recognised, and you get an error.

## [](https://musemantiq.com/docs/language/chord-letters#5-symbols)5. Symbols

As you may notice, the `flat` key word becomes the flat symbol. These are all the symbols supported at the moment, and their key words:

| Symbol | Key words |
| ♯ | `sharp`, `#` |
| ♭ | `flat` |
| o | `diminished`, `dim` |
| ø | `half-diminished`, `half-dim`, `half dim`, `halfdim`, `hf dim`, `hfdim` |
| Δ | `major sign`, `major`, `maj` |

It's important to mention that these key words are replaced anywhere in the quotes, in any letter case. So `"Cmaj7"` is drawn as **CΔ7**. At the moment, you can't write the letters `maj` or `dim` as they are.

Let's take a look at some chord letters with these symbols:

**Side note:** chord letters have their own font, which you can change. More about that you can read in [Fonts](https://musemantiq.com/docs/language/fonts).

Read next: [Lyrics](https://musemantiq.com/docs/language/lyrics)
