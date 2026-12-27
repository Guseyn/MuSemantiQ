# Dynamics — MuSemantiQ docs

> Add dynamic marks to a score in MSQ, from pianissimo to fortissimo, put them above or below, and hear them in playback.

# Dynamics

You add a dynamic mark to a unit with `with dynamic`. The letters go in quotes.

Let's start with a simple example:

It's important to mention that the quotes are required: `with dynamic p` doesn't work. Double or single quotes are both fine.

## [](https://musemantiq.com/docs/language/dynamics#1-supported-letters)1. Supported Letters

The music font has a glyph for each of these values, so they look like dynamics in printed music:

|  |  |
| soft | **pppppp**, **ppppp**, **pppp**, **ppp**, **pp**, **p**, **mp** |
| loud | **mf**, **f**, **ff**, **fff**, **ffff**, **fffff**, **ffffff** |
| accents | **fp**, **fz**, **sf**, **sfp**, **sfpp**, **sfz**, **sfzp**, **sffz**, **rf**, **rfz**, **pf** |
| single letters | **p**, **m**, **f**, **r**, **s**, **z** |

Anything else in the quotes is still drawn, but as plain text in the dynamics font, not as a glyph:

## [](https://musemantiq.com/docs/language/dynamics#2-direction)2. Direction

By default, a dynamic mark is above the stave. But you can easily change that with `up` and `down`:

You can also write `above` and `below`, `over` and `under`, or `is down`:

A dynamic mark is always outside the stave. So `above stave` and `below stave` don't change anything here, but you can still write them if you like:

## [](https://musemantiq.com/docs/language/dynamics#3-vertical-correction)3. Vertical Correction

A dynamic mark is always placed so that it doesn't cross other elements. But you can still move it yourself: `1 up` moves it up by one interval between stave lines, and `1 down` moves it down by one:

## [](https://musemantiq.com/docs/language/dynamics#4-chords)4. Chords

For a chord, the dynamic mark goes on the `chord` line:

## [](https://musemantiq.com/docs/language/dynamics#5-dynamics-in-playback)5. Dynamics in Playback

A dynamic mark sets how loud the music is played, from its unit until the next dynamic mark:

These are the MIDI velocities for each value, out of **127**. A unit before any dynamic mark is played at **100**:

| Value | Velocity | Value | Velocity | Value | Velocity |
| **pppppp** | 20 | **mf** | 70 | **fp** | 55 |
| **ppppp** | 25 | **pf** | 75 | **fz** | 65 |
| **pppp** | 30 | **f** | 80 | **sf** | 85 |
| **ppp** | 35 | **ff** | 90 | **sfp** | 95 |
| **pp** | 45 | **fff** | 110 | **sfpp** | 105 |
| **p** | 50 | **ffff** | 115 | **sfz** | 112 |
| **mp** | 55 | **fffff** | 120 | **sfzp** | 117 |
| **m** | 60 | **ffffff** | 125 | **sffz** | 122 |
| **r** | 100 | **rf** | 47 | **rfz** | 57 |
| **s** | 120 | **z** | 127 |  |  |

A gradual change of dynamics, a hairpin, goes across several units, not one. So it has its own page: [Crescendo and diminuendo](https://musemantiq.com/docs/language/crescendo-and-diminuendo).

Read next: [Text labels](https://musemantiq.com/docs/language/text-labels)
