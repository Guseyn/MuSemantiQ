# Lyrics — MuSemantiQ docs

> Put lyrics under the notes in MSQ, syllable by syllable, with dashes, underscores and several lines of text.

# Lyrics

Lyrics are a little different from other marks on units:

- They are read as one line of text under the music.
- But each syllable belongs to one unit, and these units can be in different voices, and sometimes on different staves.

So you add each syllable to its unit, and MSQ puts all the syllables in one line, with dashes and underscores where needed.

Let's start with a very basic example:

The syllable is always in quotes. Instead of `with lyrics`, you can also write `with lyric`, `with new lyrics` or `with new lyric`.

## [](https://musemantiq.com/docs/language/lyrics#1-dashes)1. Dashes

When a word is split between several units, its syllables need a dash between them. You just need to write `followed by dash` after a syllable:

You can also write `is followed by dash`, and `hyphen` instead of `dash`.

## [](https://musemantiq.com/docs/language/lyrics#2-underscores)2. Underscores

When one syllable is held over several units (a melisma), an underscore is drawn under them. You mark where it starts and where it finishes:

As you can see, the underscore can go over a barline. The unit where it finishes can have its own syllable, or no syllable at all, just `with lyrics where underscore ends`:

These are all the ways to write it:

| Where | Key words |
| start | `where underscore starts`, `where underscore begins`, `with underscore starts`, `with underscore begins`, `underscore starts`, `underscore begins` |
| finish | `where underscore finishes`, `where underscore ends`, `with underscore finishes`, `with underscore ends`, `underscore finishes`, `underscore ends` |

## [](https://musemantiq.com/docs/language/lyrics#3-lyrics-across-voices-and-staves)3. Lyrics Across Voices and Staves

Lyrics can come from different voices and staves. Each syllable is placed under its own unit, and they are all read as one line:

## [](https://musemantiq.com/docs/language/lyrics#4-lyrics-under-another-stave)4. Lyrics Under Another Stave

By default, lyrics are placed under the first stave. You can put them under another stave with this command:

It's a command of the whole page, so you can write it anywhere, and it works for every measure. Also:

- `is` is optional.
- `below` means the same as `under`.
- The stave can be written as `stave 2`, `second stave` or `2nd stave`.

## [](https://musemantiq.com/docs/language/lyrics#5-vertical-position)5. Vertical Position

The vertical position of lyrics is set automatically, but you can correct it:

`1 down` moves the syllable down by one interval between stave lines. As you may notice, **deo** has no correction of its own, but it still sits with **in**. Lyrics are a line, so the syllables after a correction keep it, until another correction changes it.

The correction can go before the syllable or after it. `with lyrics 1 down "a"` means the same as `with lyrics "a" 1 down`.

## [](https://musemantiq.com/docs/language/lyrics#6-several-lines-of-lyrics)6. Several Lines of Lyrics

A unit can have several syllables, one for each line (verse) of lyrics. The first `with lyrics` is the first line, the second one is the line under it, and so on:

If you correct the vertical position of the first line, the lines under it move with it:

**Side note:** [Text labels](https://musemantiq.com/docs/language/text-labels) are placed next to their own unit. Lyrics are always placed as a line under the stave.

Read next: [Mid-measure clefs](https://musemantiq.com/docs/language/mid-measure-clefs)
