# Tempo and Metronome Marks — MuSemantiQ docs

> Write tempo and metronome marks in MSQ, like Andante or a note with a number, and hear the score at that tempo.

# Tempo and Metronome Marks

Each measure can have a tempo or metronome mark. You write it as a text: a word, a metronome mark, or both. Durations in the text are drawn as note symbols.

Let's start with a simple example, with only a word:

You can write `tempo`, `tempo mark`, `tempo note`, `metronome`, `metronome mark` or `metro`. They all mean the same thing. You can skip `is`.

Let's add a note to the mark:

Each duration in the text is drawn as its note symbol. These are all the supported ones:

The durations can also be written as words: `whole`, `half`, `quarter`, `eighth`, `sixteenth`, `thirty second` and `sixty fourth`:

To add a dot to a duration, write `dotted` or `with dot` after it:

A tempo mark moves up or down by itself, but you can correct it:

Here we moved the tempo mark up by two intervals between stave lines.

A tempo mark belongs to its measure, so it can change the tempo in the middle of a piece:

It's important to mention that a tempo mark is not only drawn. The MIDI player also plays at that tempo:

- If the text has a metronome mark like **1/4 = 120**, that is the tempo.
- If it has only a tempo word, like **Andante** or **Presto**, the player picks a tempo for that word.
- Words like **accelerando** or **rit.** change the tempo gradually.
- Without any tempo mark, the music is played at **120** quarters per minute. The `default tempo` setting from [MIDI settings](https://musemantiq.com/docs/language/midi-settings) changes that, but only when the first measure has no tempo mark of its own.

Read next: [Measure numbers](https://musemantiq.com/docs/language/measure-numbers)
