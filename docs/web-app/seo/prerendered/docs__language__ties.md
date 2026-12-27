# Ties — MuSemantiQ docs

> Join two notes of the same pitch with a tie in MSQ, choose its direction and roundness, and tie whole chords.

# Ties

A tie joins two notes of the same pitch into one sound. The second note is not played again, it just makes the first one longer. You connect notes with ties like this:

You can skip `is`, and write just `tied with next`.

## [](https://musemantiq.com/docs/language/ties#1-direction-of-a-tie)1. Direction of a Tie

The direction of a tie depends on the stems and the positions of the tied notes:

But you can set it with `up` or `down` right after the tie:

You can also write `above` or `over` instead of `up`, and `below` or `under` instead of `down`:

## [](https://musemantiq.com/docs/language/ties#2-roundness-of-a-tie)2. Roundness of a Tie

You can also set how round a tie is. All you need is to write `with roundness` and a number from **1** to **10**. The bigger the number, the rounder the tie:

`with convex` works the same as `with roundness`. By default, the roundness depends on the distance between the tied units.

## [](https://musemantiq.com/docs/language/ties#3-tied-chords)3. Tied Chords

You tie chords the same way:

As you can see, a chord without whole tones and a chord with whole tones are tied differently. Let's change the direction of the ties:

In the chord without whole tones, all the ties change direction. In the chord with whole tones, the top tie still goes up and the bottom tie still goes down, so ties don't cross notes.

If a note in a chord is tied, the whole chord is tied with the next one:

## [](https://musemantiq.com/docs/language/ties#4-what-a-tie-connects-to)4. What a Tie Connects To

A tie doesn't connect notes, it connects positions of notes. A tie looks for a note on the same position in the next units of the same voice. This way ties look nicer, especially for chords with whole tones.

So a tied chord can connect to separate notes, and separate tied notes to a chord:

And a tie skips the units that have nothing on its position:

If a tie can't find a note, it's drawn to the end of the line:

## [](https://musemantiq.com/docs/language/ties#5-ties-before-and-after)5. Ties Before and After

A tie can also come from before a unit, or go on after it, without a second note. You write `is tied before` or `is tied after`. You can skip `is` here too:

The direction and the roundness work the same for them:

This is how you write a tie that comes from the previous page line, or goes on to the next one.

A tie before or after can also go into another measure. For that, add the number of a measure on the same page line:

- `is tied before measure 2` draws the tie from the start of the second measure of the line.
- `is tied after measure 4` draws it to the end of the fourth measure.

The measure must not be empty. It's useful with [volta brackets](https://musemantiq.com/docs/language/volta-brackets). You will see how to write measures in [Measures](https://musemantiq.com/docs/language/measures).

It's important to mention how a tie is different from a slur:

- A tie joins notes on the same position into one longer sound, and it finds its second note itself.
- A slur can connect any units, of any pitch, and you say exactly where it starts and where it finishes.

You can read about slurs in [Slurs](https://musemantiq.com/docs/language/slurs).

Read next: [Tuplets](https://musemantiq.com/docs/language/tuplets)
