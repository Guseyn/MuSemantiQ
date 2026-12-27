# Breath Marks — MuSemantiQ docs

> Show a singer or a wind player where to breathe: breath marks in MSQ, with their shapes and position, on one or several staves.

# Breath Marks

A breath mark shows a singer or a wind player where to take a breath. You add it before a unit:

As you can see, `mark` is optional: `with breath before` means the same as `with breath mark before`.

## [](https://musemantiq.com/docs/language/breath-marks#1-shapes)1. Shapes

By default, a breath mark is drawn as a comma. But you can easily change its shape:

These are all the shapes supported at the moment:

| Shape | Key words |
| comma | `comma` |
| double slashes | `double slashes`, `double slash` |

You can also write the shape with `as`, or together with `mark`, if it reads better to you:

## [](https://musemantiq.com/docs/language/breath-marks#2-before-not-after)2. Before, Not After

It's important to mention that a breath mark always belongs to the unit *after* the breath. So a breath at the end of a measure is written on the first unit of the next measure. It is drawn after the barline, right before that unit:

## [](https://musemantiq.com/docs/language/breath-marks#3-vertical-position)3. Vertical Position

A breath mark is placed above the stave, but you can move it up or down:

`1 down` moves the breath mark down by one interval between stave lines, and `2 up` moves it up by two.

## [](https://musemantiq.com/docs/language/breath-marks#4-breath-marks-on-several-staves)4. Breath Marks on Several Staves

A breath mark before a unit is added on the other staves too, so the units on all the staves stay in line:

**Side note:** a breath mark is also heard. In playback, it adds a pause before its unit, on every stave at once.

Read next: [Arpeggiated chords](https://musemantiq.com/docs/language/arpeggiated-chords)
