# Tuplets — MuSemantiQ docs

> Write triplets and other tuplets in MSQ: name the range of notes, choose the value and the bracket, and nest one tuplet in another.

# Tuplets

A tuplet puts some number of units into the time of a different number of units, like three eighths in the time of two. In MSQ, a tuplet is written after its notes, not before, because it points at those notes by their positions.

Let's start with a basic example:

A tuplet starts on a new line. It's good to put an empty line before it, so it's easy to see where the notes end.

## [](https://musemantiq.com/docs/language/tuplets#1-naming-the-range)1. Naming the Range

After `tuplet` and its value, you say where the tuplet starts and where it finishes. The units are counted from the start of the measure. Chords and rests are counted too, like notes:

As you can see, you can have as many tuplets as you need, one per line of text.

Numbers from 1 to 10 can be words. For example, `1` is `first`, or `one`, or `1st`. Other numbers are digits, or digits with a suffix like `11th` or `12th`. The number can go before or after the key word, so `first unit` and `unit 1` are the same:

Instead of `unit` you can write `note` or `chord`. To say where a tuplet starts and finishes, you can write:

- `from ... to ...`
- `starts at ... finishes at ...`
- `begins from ... ends with ...`

You can also put this on the next line:

It's important to mention that a tuplet has to be written after its units. If you write it before them, there are no units yet, and MSQ tells you that the units are not found.

## [](https://musemantiq.com/docs/language/tuplets#2-tuplet-values)2. Tuplet Values

You can write all sorts of tuplets:

But keep in mind that the value `3` actually means `3:2`: three units in the time of two. If you need another ratio, you can write it in full:

Both numbers of the ratio are whole numbers, so `3/2` or `2.5` is not a tuplet value. The default ratios for values with one number:

| Tuplet value | Default ratio |
| `2` | 2:3 |
| `3` | 3:2 |
| `5` | 5:4 |
| `6` | 6:4 |
| `7` | 7:4 |
| `9` | 9:8 |
| `12` | 12:8 |
| `n`, if it's not one of the values above | n:(n - 1) |

The playback uses the ratio. On the page you see the value exactly as you wrote it.

## [](https://musemantiq.com/docs/language/tuplets#3-brackets)3. Brackets

By default, a tuplet over one beamed group has no bracket. But you can add one with `with brackets`:

If the units of a tuplet are not beamed together, or they are quarters or longer, the bracket is always drawn, because without it you couldn't see which units are in the tuplet:

## [](https://musemantiq.com/docs/language/tuplets#4-placement)4. Placement

You can set the direction of a tuplet with `up` or `down`, `above` or `below`, `over` or `under`:

There are also `above stave` and `below stave`. The difference is that `below stave` always draws the tuplet below the stave, and `below` doesn't:

Tuplets are always moved so they don't cross other elements, but you can still move them yourself. Just say how much up or down, in intervals between stave lines:

Here the tuplet moves down by half of an interval between stave lines.

## [](https://musemantiq.com/docs/language/tuplets#5-starting-before-and-finishing-after)5. Starting Before and Finishing After

A tuplet can also start before a unit or finish after a unit:

`before first unit` and `after third unit` without `starts` and `finishes` work the same.

## [](https://musemantiq.com/docs/language/tuplets#6-nested-tuplets)6. Nested Tuplets

Tuplets can be inside other tuplets, and the playback takes all of them into account:

A tuplet can also go from one measure to another, and it can be set to a specific measure, stave and voice. This works exactly the same as for slurs, which you can read about in [Slurs](https://musemantiq.com/docs/language/slurs).

Read next: [Measures](https://musemantiq.com/docs/language/measures)
