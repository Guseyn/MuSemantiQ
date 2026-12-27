# Adjusting Units — MuSemantiQ docs

> Move a note, a chord or a rest to the left or to the right in MSQ, when the default position is not what you need.

# Adjusting Units

Sometimes it's useful to move a unit to the left or to the right.

Let's start with the following example:

As you can see, you just add `is left by N` or `is right by N` to a unit. The word `is` can be left out, and the number can be a decimal, or even a word:

The number is in intervals between stave lines, like everything else on the page. So **1** moves a unit by one space of the stave, and if you change the interval between stave lines, the move changes with it.

A chord is adjusted on its `chord` line:

It's important to mention that when you move a unit, everything in front of it that belongs to it moves too: its accidentals, its arpeggio, and so on, as you can see above.

## [](https://musemantiq.com/docs/language/adjusting-units#1-what-else-moves)1. What Else Moves

Units in different voices and staves stay in sync. Everything that sounds at the same time moves together:

And all the units after it move as well:

## [](https://musemantiq.com/docs/language/adjusting-units#2-when-you-need-it)2. When You Need It

In most cases, you don't need to move units:

- By default, MSQ keeps enough space between units.
- If a page is too tight or too loose, try [Unit spacing](https://musemantiq.com/docs/language/unit-spacing) first.

But there are so many edge cases where it's not clear whether units should be moved, that it was decided to give you full control. Here are some examples where it's useful.

Let's start with [tuplets](https://musemantiq.com/docs/language/tuplets). By default, the spaces between units in a tuplet are uneven when there are units in other voices or staves:

If you move a few units, the spaces become even:

Now it looks much better. Let's take a look at another example:

There is a wide gap before the arpeggiated chord. We can easily fix it:

Read next: [Slurs](https://musemantiq.com/docs/language/slurs)
