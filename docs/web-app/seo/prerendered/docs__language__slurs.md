# Slurs — MuSemantiQ docs

> Draw slurs in MSQ across measures, lines and staves, name the notes where they start and finish, and change their shape.

# Slurs

A slur can connect units from different measures and even from different staves, so it doesn't belong to a measure. It's a separate command, and you write it **after** the music. It names the units by their positions, so those units must already be written above it.

## [](https://musemantiq.com/docs/language/slurs#1-simple-slurs)1. Simple Slurs

Let's start with basics:

You can write a position as a word or as a number, before or after the key word. `first unit`, `1st unit` and `unit 1` are the same.

- Words work only from **1** to **10** (`first` … `tenth`, `one` … `ten`), because it keeps highlighting in the editor fast, and most positions are there anyway.
- For bigger numbers, write `11th` or `unit 11`.
- `unit`, `note` and `chord` are the same here, and rests are counted as units too:

A slur takes its units from the last page line above it. So you can put slurs on several lines like this:

As you can see, each slur applies to the line above it. But you can also write all the slurs after all the lines, and name the line:

Let's see how you can put slurs in different measures:

It's important to mention that measures are counted within their page line. On the second line, `first measure` is the first measure of that line, not of the page.

In the same way, you can put slurs in different staves:

A slur connects units only in one voice, so you name the voice once, for the whole slur:

As you can see, `up` and `down` set the direction of a slur.

A slur is a cross-measure element:

A slur is also a cross-stave element:

It's important to name the unit where a slur changes its stave. Otherwise the slur doesn't know which units are under it, and it crosses or ignores some of them. Here is the same slur without `changes stave`:

As you may notice, you can write a slur over several lines, and join its parts with commas or `and`. Cross-stave slurs look better when they are s-shaped. More about that below, in the section about s-shaped slurs.

If a slur needs to start before a unit or finish after a unit, you just say so:

This is how a slur goes from one page line to the next: its part on the first line `finishes after` a unit, and its part on the next line `starts before` a unit.

You can write the start and the finish in different ways:

| Start | Finish |
| `from`, `starts at`, `starts from`, `begins at`, `begins from` | `to`, `finishes at`, `ends at` |
| `starts before`, `begins before` | `finishes after`, `ends after` |

You can set the direction of a slur with `up` and `down`, or say that it starts or finishes `above` or `below` a unit:

If you write several directions for a simple slur, the last one wins.

## [](https://musemantiq.com/docs/language/slurs#2-coordinates)2. Coordinates

For the coordinates of units in a slur (`line`, `measure`, `stave` and `voice`), you have to remember the following rules:

1. If you don't write `line` after `slur`, the slur applies to the last line above it.
2. If you don't write `measure`, `stave` and `voice`, it means the first measure, the first stave and the first voice.
3. Next to a `unit` you can write only `measure` and `stave` (like `first note in first measure, in second stave`). `voice` goes right after `slur`, for the whole slur, because a slur can't go from one voice to another. `line` can't go next to a unit, because each slur, or each part of a slur, belongs to the line where it's written.
4. If `measure` and `stave` of the next units are the same as of the first unit, you don't need to repeat them.

`stave` and `staff` are the same everywhere in a slur.

## [](https://musemantiq.com/docs/language/slurs#3-shaping-slurs)3. Shaping Slurs

You can set how round a slur is, with a number from **1** to **10** after `roundness` (or `convex`):

You can also move the left and the right points of a slur up or down:

In the second measure we moved both points of the slur up by one interval between stave lines.

A slur adjusts itself, so it doesn't cross the notes and chords under it:

For the right point of a slur, you can also say where it's attached: to the note head, or to the middle of the stem. It's useful for slurs that start from [grace notes](https://musemantiq.com/docs/language/grace-units):

As you may notice, `note head` and `note body` are the same thing.

## [](https://musemantiq.com/docs/language/slurs#4-s-shaped-slurs)4. S-Shaped Slurs

For a cross-stave slur, it's better to make it s-shaped with `with s-shape`:

You can also write `with s shape` or `with sshape`. An s-shaped slur can change its direction on the same stave too, with `goes through`:

`goes through` marks the unit where the slur changes its direction. As you can see, everything that works for simple slurs works for s-shaped slurs too.

Read next: [Crescendo and diminuendo](https://musemantiq.com/docs/language/crescendo-and-diminuendo)
