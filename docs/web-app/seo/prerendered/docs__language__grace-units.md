# Grace Units — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Grace Units

A grace unit is a small note or chord played quickly before the next unit. It doesn't take any time in the measure.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/grace-units#1-marking-a-unit-as-grace)1. Marking a Unit as Grace

To make a note a grace note, just mark it. `is grace` and `grace` mean the same:

It's important to mention that, unlike most attributes, `grace` doesn't carry over to the next unit. You have to mark every grace unit:

## [](https://musemantiq.com/docs/language/grace-units#2-durations)2. Durations

A grace unit has a duration like any other unit. The duration sets how it is drawn: its note head, flags and beams. This is how grace notes with different durations look:

In playback, a grace unit sounds for a quarter of its written duration.

## [](https://musemantiq.com/docs/language/grace-units#3-crush-line)3. Crush Line

A grace note can have a crush line, the slash through its stem. You can write `is crushed grace`, `crushed grace`, or `is grace with crush line`:

## [](https://musemantiq.com/docs/language/grace-units#4-everything-else-still-applies)4. Everything Else Still Applies

Everything that works for simple notes works for grace notes too. Grace notes can be beamed together, and they can have stems, accidentals and articulations:

## [](https://musemantiq.com/docs/language/grace-units#5-chords)5. Chords

To make a chord grace, mark it on the `chord` line:

If you mark just one note in a chord as grace, the whole chord becomes grace. It works, but it's not recommended, mostly for the sake of better readability:

## [](https://musemantiq.com/docs/language/grace-units#6-grace-units-on-several-staves)6. Grace Units on Several Staves

Grace units don't break the alignment of other units. Here the grace notes on the first stave don't push the notes on the second stave out of line:

**Side note:** to write an appoggiatura or an acciaccatura, join a grace note to its main note with a slur. Slurs have their own page: [Slurs](https://musemantiq.com/docs/language/slurs).

Read next: [Ghost units](https://musemantiq.com/docs/language/ghost-units)
