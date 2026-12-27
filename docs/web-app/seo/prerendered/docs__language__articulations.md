# Articulations — MuSemantiQ docs

> Add staccato, accents and other articulations to notes in MSQ, put several on one note, and choose where they are drawn.

# Articulations

You write an articulation after a unit, with the key word `with`.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/articulations#1-supported-articulations)1. Supported Articulations

These are all the articulations supported at the moment:

Some of them have shorter names as well:

| Articulation | Key words |
| staccato | `staccato` |
| spiccato | `spiccato` |
| accent | `accent` |
| tenuto | `tenuto` |
| marcato | `marcato` |
| fermata | `fermata` |
| left hand pizzicato | `left hand pizzicato`, `left pizzicato`, `left hand pizz`, `left pizz` |
| snap pizzicato | `snap pizzicato`, `snap pizz` |
| natural harmonic | `natural harmonic`, `natural harm` |
| up bow | `up bow` |
| down bow | `down bow` |

So this is the same thing written shorter:

## [](https://musemantiq.com/docs/language/articulations#2-several-articulations-on-one-unit)2. Several Articulations on One Unit

A unit can have as many articulations as you need. Separate them with a comma or `and`, or put each one on its own line:

For a chord, the articulation goes on the `chord` line:

## [](https://musemantiq.com/docs/language/articulations#3-direction)3. Direction

By default, an articulation is drawn above the unit. But you can easily change that with `up` and `down`, or with `above` and `below`, which mean the same:

As you may notice, an articulation on the same side as the stem goes at the end of the stem. On the other side, it goes next to the note head.

You can also write `over` and `under`, and put `is` in front of any of them, like `with staccato is down`:

## [](https://musemantiq.com/docs/language/articulations#4-above-or-below-the-stave)4. Above or Below the Stave

`above stave` and `below stave` put an articulation above or below the stave, no matter where the unit is:

You can also write `staff` instead of `stave`, and `over` and `under` instead of `above` and `below`: `with fermata over staff`.

## [](https://musemantiq.com/docs/language/articulations#5-vertical-correction)5. Vertical Correction

An articulation is always placed so that it doesn't collide with its unit. But you can still move it yourself: `2 up` moves it up by two intervals between stave lines, and `2 down` moves it down by two:

The number can be fractional, and it works without a direction too:

**Side note:** articulations are also heard in playback:

- `staccato` and `spiccato` make a note shorter.
- `accent` and `marcato` make it louder.
- Both pizzicatos and `natural harmonic` play the note with another instrument.
- How long a `fermata` holds is a MIDI setting. More about that you can read in [MIDI settings](https://musemantiq.com/docs/language/midi-settings).

Read next: [Ornaments](https://musemantiq.com/docs/language/ornaments)
