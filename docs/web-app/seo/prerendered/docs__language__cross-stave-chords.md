# Cross-Stave Chords — MuSemantiQ docs

> Draw a note or a chord on the neighbouring stave in MSQ, while it stays in its own voice, as piano music often does.

# Cross-Stave Chords

A note or a chord can be drawn on the stave below or above the one where you write it. Piano music often does this: a hand's notes move to the other stave but stay in the same voice:

You can write:

- `on next stave`;
- `on previous stave` or `on prev stave`;
- `on current stave` or `on cur stave`, for the stave where you write the unit.

`in` and `at` work instead of `on`, and `staff` instead of `stave`.

A single note inside a chord can move as well:

If you move notes to a stave that doesn't exist, they are drawn on the stave where you wrote them:

To move a whole chord to the next or the previous stave, write the position right after `chord`:

As you can see above, when you move a whole chord, the next chords in the same voice are drawn on that stave too, until an empty line. To stop that, say that a chord must be drawn on the current stave:

A single note (not in a chord) moves alone. It doesn't affect the units after it, like `g3` in the first example on this page.

Keep in mind that a moved note or chord still belongs to the stave and the voice where you wrote it. It's only drawn somewhere else. Below, the chords of the second voice are written on the first stave, and they stay a part of it, while some of their notes are drawn on the next stave:

It also means that a moved unit is still counted in its own stave and voice, for example when a [slur](https://musemantiq.com/docs/language/slurs) points to it by its position.

Beamed units can cross between staves too. The beam then goes across both staves, and the stems reach between them:

As you may notice, each single note needs its own `on next stave`, because it doesn't carry over to the next unit.

Cross-stave chords that collide are moved apart:

And notes drawn on the next or the previous stave follow the clef of that stave:

Read next: [Similes](https://musemantiq.com/docs/language/similes)
