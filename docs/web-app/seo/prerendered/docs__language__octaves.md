# Octaves — MuSemantiQ docs

> Choose the octave of a note in MSQ by putting its number after the name: c4 is the middle C, and c5 is one octave higher.

# Octaves

To set the octave of a note, put its number right after the note name, without a space:

The octaves are numbered the usual way: `c4` is the middle C, `c5` is one octave higher, and each octave goes from `c` up to `b`. So `b4` and `c5` are next to each other:

A note without a number gets the default octave of its clef. For the treble clef, which is also what you get with no clef, it's **4**. So `c` and `c4` are the same note:

It's important to mention that an octave belongs only to its note. The next notes don't get it, so every note without a number is in the default octave:

As you can see, the second note is the middle C again, not `c3`. If you want many notes in another octave, you give the number to each of them:

The octave is one digit from **1** to **9**. `c0` or `c10` is not a note. Keep in mind that notes far from the stave get a lot of ledger lines:

For such notes you would usually use another clef ([Clefs](https://musemantiq.com/docs/language/clefs)) or an octave sign ([Octave signs](https://musemantiq.com/docs/language/octave-signs)).

Read next: [Durations](https://musemantiq.com/docs/language/durations)
