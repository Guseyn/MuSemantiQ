# Repetition Instructions — MuSemantiQ docs

> Write D.C. al Fine, D.S. al Coda, Fine and other instructions in MSQ, and see what the MIDI player does with them.

# Repetition Instructions

Repetition instructions are the words that tell a performer where to go next: "D.C. al Fine", "D.S. al Coda", "Fine" and others. Each measure can have one. You add it with `repetition note`:

You can also write `repetition mark` or `repetition instruction`, and you can put `is` before the text: `repetition instruction is "Fine"`.

You can write any text in the quotes. Let's take a look at instructions together with a [sign](https://musemantiq.com/docs/language/sign) and [codas](https://musemantiq.com/docs/language/coda):

Like codas and signs, a repetition instruction is at the start of the measure by default, and you can say explicitly where to put it:

Like codas and signs, a repetition instruction moves up or down by itself. But you can correct it:

Here we moved the repetition instruction up by two intervals between stave lines.

## [](https://musemantiq.com/docs/language/repetition-instructions#what-the-midi-player-does-with-them)What the MIDI Player Does With Them

Any text is drawn, but only a few texts are also played. You have to write them exactly as in the table, with the same letters, dots and capitals:

| Text | What is played |
| **D.C. al Fine** | back to the beginning, and then until the measure with "Fine" |
| **D.S. al Fine** | back to the sign, and then until the measure with "Fine" |
| **D.C. al Coda** | back to the beginning, until the first coda, and then from the next coda |
| **D.S. al Coda** | back to the sign, until the first coda, and then from the next coda |
| **Fine** | where the music ends after a "D.C. al Fine" or a "D.S. al Fine" |
| **Coda** | counts as a coda mark, like the `coda` command |

Any other text, like "CODA" in the example above, is only drawn.

Here, after the last measure, the music goes back to the beginning and ends at "Fine":

Read next: [Fermata over barline](https://musemantiq.com/docs/language/fermata-over-barline)
