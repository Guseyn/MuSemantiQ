# Crescendo and Diminuendo — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Crescendo and Diminuendo

A crescendo or a diminuendo (a hairpin) works like a [slur](https://musemantiq.com/docs/language/slurs): it's a separate command, you write it after the music, and it names the units where it starts and finishes.

Let's start with a simple example:

You can write the key words in different ways:

| Hairpin | Key words |
| crescendo | `crescendo`, `cresc`, `cresc.`, `cres`, `cres.` |
| diminuendo | `diminuendo`, `dim`, `dim.` |

A hairpin can also start or finish with a dynamic:

You can skip the dynamic on one side or on both. The letters are in quotes, the same as `with dynamic` in [Dynamics](https://musemantiq.com/docs/language/dynamics).

By default, a hairpin is drawn above the stave. But you can easily change that with `up` and `down`, or with `above stave` and `below stave`:

You can also write `over stave` and `under stave`, and `staff` instead of `stave`.

A hairpin is moved up or down automatically, so it doesn't cross other elements. But you can still move it yourself:

Here the crescendo goes up by one interval between stave lines, and the diminuendo goes down by one interval.

A hairpin can run from one measure into another:

The coordinates of units work almost the same as for [slurs](https://musemantiq.com/docs/language/slurs). You have to remember the following rules:

1. If you don't write `line` after `crescendo` or `diminuendo`, the hairpin applies to the last line above it.
2. If you don't write `measure`, `stave` and `voice`, it means the first measure, the first stave and the first voice.
3. Next to a `unit` you can write only `measure` (like `first note in first measure`). `stave` and `voice` go right after the key word, for the whole hairpin, because a hairpin can't go from one stave or voice to another. `line` can't go next to a unit, because each hairpin belongs to the line where it's written.
4. If the last unit is in the same `measure` as the first one, you don't need to repeat it.

Here is a hairpin on the second stave:

Read next: [Octave signs](https://musemantiq.com/docs/language/octave-signs)
