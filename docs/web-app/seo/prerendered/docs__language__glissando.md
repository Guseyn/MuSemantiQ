# Glissando — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Glissando

A glissando is a slide from one sound to another. You can write it in two ways: as an attribute of a unit, or as a separate command that connects two units.

## [](https://musemantiq.com/docs/language/glissando#1-glissando-as-a-unit-attribute)1. Glissando as a Unit Attribute

If a glissando goes out of a unit and finishes after the measure, you just need to write `with glissando`:

You can set a direction, and also say that the glissando finishes after the measure:

In the same way, you can say that a glissando comes into a unit from before the measure:

You can also write the number of the measure that a glissando finishes after or starts before. It's important to mention that those measures can't be empty:

As you can see, this is how a glissando goes from one page line to the next: with `before` and `after` and a measure number. The measures are counted within the page line of the unit.

## [](https://musemantiq.com/docs/language/glissando#2-glissando-as-a-separate-command)2. Glissando as a Separate Command

To connect two units, you write `glissando` as a separate command after the music, like a [slur](https://musemantiq.com/docs/language/slurs):

Let's take a look at glissandos between notes and chords in different measures:

Like slurs, glissandos can go from one measure to another:

A glissando can also connect units on different staves:

A glissando can also start before a unit or finish after a unit:

By default, a glissando is drawn as a wave. But you can say that it's a `wave` or a `line`:

You can also write `as waves` and `as lines`.

The coordinates of units work the same as for [slurs](https://musemantiq.com/docs/language/slurs). You have to remember the following rules:

1. If you don't write `line` after `glissando`, it applies to the last line above it.
2. If you don't write `measure`, `stave` and `voice`, it means the first measure, the first stave and the first voice.
3. Next to a `unit` you can write only `measure` and `stave` (like `first note in first measure, in second stave`). `voice` goes right after `glissando`, for the whole glissando, because a glissando can't go from one voice to another. `line` can't go next to a unit, because each glissando, or each part of it, belongs to the line where it's written.
4. If `measure` and `stave` of the second unit are the same as of the first one, you don't need to repeat them.

You can also write `glissando` as `gliss` or `gliss.`, both as a command and in `with glissando`:

You also hear both kinds of glissando: the MIDI player plays a glissando as a quick run of notes. For a glissando on one unit, it goes in the direction you set.

Read next: [Tremolo](https://musemantiq.com/docs/language/tremolo)
