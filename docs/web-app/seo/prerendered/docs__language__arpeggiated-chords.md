# Arpeggiated Chords — MuSemantiQ docs

> Draw rolled chords with a wavy line in MSQ, with or without arrows, in several voices and across staves.

# Arpeggiated Chords

An arpeggiated (rolled) chord is played one note after another, not all at once. It's drawn with a wavy line in front of it. Any chord can be arpeggiated:

As you remember from [Chords](https://musemantiq.com/docs/language/chords), everything about a chord goes on the `chord` line, and `is arpeggiated` too. You can also write `is arpeggio`, or leave out `is`:

The wave is as tall as its chord, so a wider chord gets a longer wave:

## [](https://musemantiq.com/docs/language/arpeggiated-chords#1-arrows)1. Arrows

You can add an arrow to the wave to show the direction:

If you write just `with arrow`, the arrow points up.

By default, the notes are played from the lowest one up. With an arrow down, they are played from the highest one down.

## [](https://musemantiq.com/docs/language/arpeggiated-chords#2-arpeggiated-chords-in-several-voices)2. Arpeggiated Chords in Several Voices

If chords in different voices are arpeggiated, you can join their waves into one. You just need to write `with chord below` on the upper chord:

It's important to mention that the chord below has to be arpeggiated too, because `with chord below` only joins two waves. It doesn't create the second one.

## [](https://musemantiq.com/docs/language/arpeggiated-chords#3-arpeggiated-chords-across-staves)3. Arpeggiated Chords Across Staves

In the same way, you can join arpeggiated chords on different staves, so one wave goes through both of them:

Joined waves are also played as one roll, through all the chords they connect.

Read next: [Chord letters](https://musemantiq.com/docs/language/chord-letters)
