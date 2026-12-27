# Staves — MuSemantiQ docs

> Write music on several staves in MSQ, like a piano part with a treble and a bass clef, with as many staves as you need.

# Staves

Each measure consists of staves. Until now every example had one stave, and MSQ created it for you. If you need more, you declare them with `stave`.

Let's start with a simple example:

As you can see, each `stave` starts a new stave in the current measure. Everything after it, until the next `stave`, goes on that stave.

## [](https://musemantiq.com/docs/language/staves#1-declaring-a-stave)1. Declaring a Stave

`stave` must be the first word on its line. The only other thing you can write on that line is a clef. So you can declare a stave and its clef in one line, like above, or put the clef on the next line, like on [Clefs](https://musemantiq.com/docs/language/clefs):

Both give the same result. `stave with … clef` works with every clef from [Clefs](https://musemantiq.com/docs/language/clefs), including the octave ones:

You can also write `staff` instead of `stave`, everywhere:

**Side note:** A second clef in the same measure also starts a new stave, because one stave can't start with two clefs. So `treble clef` and then `bass clef` give you two staves even without `stave`. It works, but with `stave` the text is much easier to read.

## [](https://musemantiq.com/docs/language/staves#2-staves-are-per-measure)2. Staves Are per Measure

It's important to mention that staves belong to a measure, not to the page. Every measure declares its own staves, so for a grand staff you write `stave` in every measure:

As you may notice, the clefs are written only in the first measure. A stave takes the clef of the stave with the same number in the previous measures. So the second stave is still in bass clef in the second and the third measure.

If a measure has notes but no `stave`, it has only one stave, and the other staves are gone in that measure:

The only exception is a completely empty measure. It's drawn with as many staves as the measure before it:

## [](https://musemantiq.com/docs/language/staves#3-as-many-staves-as-you-need)3. As Many Staves as You Need

You can declare as many staves in a measure as you need, and a stave can be empty in some measures:

The staves in the first measure have only clefs. That's enough to set them up, and the next measures only need to say which stave the music goes on.

Read next: [Voices](https://musemantiq.com/docs/language/voices)
