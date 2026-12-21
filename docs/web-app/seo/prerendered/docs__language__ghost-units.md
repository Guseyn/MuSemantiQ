# Ghost Units — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Ghost Units

A ghost unit is a note or chord played for its rhythm, not its pitch: a muted, percussive note. It is drawn with a cross instead of a regular note head.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/ghost-units#1-marking-a-unit-as-ghost)1. Marking a Unit as Ghost

To make a note a ghost note, just mark it. `is ghost` and `ghost` mean the same:

The shape of a ghost note depends on its duration:

## [](https://musemantiq.com/docs/language/ghost-units#2-ghost-carries-over)2. Ghost Carries Over

As you may notice in the example above, you only need to mark the first note as ghost. All the next units in the same voice become ghosts too, also in the next measures, until you say otherwise.

To stop it, mark a unit with `is not ghost` or `not ghost`:

It's important to mention that this works for each stave separately, so a ghost on one stave doesn't turn the next stave into ghosts:

## [](https://musemantiq.com/docs/language/ghost-units#3-chords)3. Chords

To make a chord ghost, mark it on the `chord` line. Like with notes, the chords after it become ghosts too:

Or you can mark just one note in a chord as ghost. Then it doesn't carry over to other notes or to the next unit:

## [](https://musemantiq.com/docs/language/ghost-units#4-ghost-units-in-playback)4. Ghost Units in Playback

A ghost unit still takes its full duration, like any other unit. But in playback it isn't played by the instrument of its stave. It gets a short percussive sound instead, so you hear only its rhythm.

**Side note:** a ghost unit is not the same as a unit in parentheses. A ghost note changes how a note is played. Parentheses only say that a note is optional or implied, and it is played as usual. Parentheses have their own page: [Parentheses](https://musemantiq.com/docs/language/parentheses).

Read next: [Parentheses](https://musemantiq.com/docs/language/parentheses)
