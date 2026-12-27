# Accidentals — MuSemantiQ docs

> Sharps, flats, naturals, double and quarter-tone accidentals in MSQ, with cautionary ones and how long an accidental lasts.

# Accidentals

A note can have an accidental. In MSQ it's called a key. The simplest way to add one is to write its name right after the note:

## [](https://musemantiq.com/docs/language/accidentals#1-all-the-keys)1. All the Keys

Besides the usual five, there are four quarter-tone keys. Here are all the keys supported at the moment:

- **demisharp** raises a note by a quarter tone.
- **sesquisharp** raises it by three quarter tones.
- **demiflat** lowers it by a quarter tone.
- **sesquiflat** lowers it by three quarter tones.

The key goes after the note with its octave. The duration, as usual, goes before:

## [](https://musemantiq.com/docs/language/accidentals#2-the-long-form-and-its-aliases)2. The Long Form and Its Aliases

Another way to write a key is `with ... key`:

It's longer, but in this form you can use short aliases of the key names:

| Key name | Aliases |
| **sharp** | `#`, `sh` |
| **flat** | `fl` |
| **natural** | `n` |
| **double sharp** | `2#`, `2 sharp`, `double #`, `double sh` |
| **double flat** | `2fl`, `2 flat`, `double fl` |
| **demisharp** | `1/2#`, `1/2 sh`, `1/2 sharp`, `dm#`, `demi#`, `dmsh`, `demi sharp` |
| **sesquisharp** | `3/2#`, `3/2 sh`, `3/2 sharp`, `sqsh`, `sesqui sharp` |
| **demiflat** | `1/2fl`, `1/2 flat`, `dmfl`, `demi flat` |
| **sesquiflat** | `3/2fl`, `3/2 flat`, `sqfl`, `sesqui flat` |

So you can write the keys shorter:

You cannot use aliases right after the note, mostly for the sake of better readability. `c #` or `c sh` is not recognised. An alias always needs `with` and `key` around it.

## [](https://musemantiq.com/docs/language/accidentals#3-cautionary-keys)3. Cautionary Keys

To make a key cautionary, add `with parentheses` after it. `with brackets` means the same:

## [](https://musemantiq.com/docs/language/accidentals#4-more-than-one-key)4. More Than One Key

If you write several keys for one note, all of them are drawn:

MSQ draws what you wrote and doesn't guess which key you meant, because it's very important to let a user see mistakes visually.

## [](https://musemantiq.com/docs/language/accidentals#5-how-long-a-key-lasts)5. How Long a Key Lasts

A key is drawn only where you write it. But when the page is played, it works like in normal sheet music: the key applies to every next note with the same name and octave, until the end of the measure. So the second `f` below also sounds as F sharp:

In a chord, a key goes after its own note. You will see it in [Chords](https://musemantiq.com/docs/language/chords).

Read next: [Comments](https://musemantiq.com/docs/language/comments)
