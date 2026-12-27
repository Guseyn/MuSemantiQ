# Durations — MuSemantiQ docs

> Write whole notes, halves, quarters, eighths and shorter notes in MSQ, and see how a duration stays until you change it.

# Durations

By default, a note is a quarter. But you can easily change that by putting the duration before the note, with a space:

The duration is a separate word, so the space is required: `1/2c` is not recognised. And it always goes before the note, never after.

## [](https://musemantiq.com/docs/language/durations#1-all-the-durations)1. All the Durations

A duration is a whole number or a fraction. Let's take a look at the short ones first:

And the long ones:

All the durations supported at the moment:

| Duration | Name |
| `4` | quadruple whole note (longa) |
| `2` | double whole note (breve) |
| `1` | whole note |
| `1/2` | half note |
| `1/4` | quarter note |
| `1/8` | eighth note |
| `1/16` | sixteenth note |
| `1/32` | thirty-second note |
| `1/64` | sixty-fourth note |
| `1/128` | hundred twenty-eighth note |
| `1/256` | two hundred fifty-sixth note |

Any other number, like `3` or `1/3`, is not a duration. For other lengths there are [dots](https://musemantiq.com/docs/language/dots) and [tuplets](https://musemantiq.com/docs/language/tuplets).

## [](https://musemantiq.com/docs/language/durations#2-a-duration-sticks)2. A Duration Sticks

You write a duration only once, before the first note. All the next notes get the same duration until you write another one:

As you can see, new lines don't change the duration either. So the first note on a line doesn't need a duration if it's the same as before:

Only the notes before the first duration on a page are quarters by default:

It's important to mention that the last duration is remembered for each stave and each voice separately. So a duration in one voice never goes into another one. More about that you can read in [Staves](https://musemantiq.com/docs/language/staves) and [Voices](https://musemantiq.com/docs/language/voices).

Read next: [Dots](https://musemantiq.com/docs/language/dots)
