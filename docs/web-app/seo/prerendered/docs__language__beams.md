# Beams — MuSemantiQ docs

> Join eighths, sixteenths and shorter notes with beams in MSQ, mix durations in one group, and beam chords.

# Beams

Beams work only for units with flags: notes and chords of `1/8`, `1/16` and shorter. In MSQ, a beamed unit is beamed with the *next* unit, not with the previous one:

You can skip `is` and `with next`. It works the same:

## [](https://musemantiq.com/docs/language/beams#1-beaming-is-sticky)1. Beaming Is Sticky

You don't need to mark every unit as beamed. Once a unit is beamed, all the next units in the same voice are beamed too:

Beaming stops at a unit marked `not beamed`. That unit is still connected to the unit before it, because that one is beamed with next. But it's not beamed with the unit after it, so it's the last unit of the group:

You can also write `is not beamed` or `not beamed with next`. They mean the same.

It's important where exactly you put `not beamed`. In the first line below, the group ends at `e`, and `f` and `g` have their own flags. In the second line, the group ends at `f`:

The units after `not beamed` are not beamed until you write `beamed` again. So a new group always starts with `beamed`:

As you can see, like durations, beaming goes on through new lines of the text. But a beamed group never goes from one page line to the next: beaming starts again on every page line. You can read about page lines in [Page lines](https://musemantiq.com/docs/language/page-lines).

## [](https://musemantiq.com/docs/language/beams#2-different-durations-in-one-group)2. Different Durations in One Group

Units in one group can have different durations:

It's very important to see clearly what duration each beamed unit has. So the duration of a beamed note is shown by the bigger number of beam lines on its left or right side.

A quarter or a longer unit has no flags, so it's never beamed. `beamed` on it does nothing, and it doesn't start a group:

## [](https://musemantiq.com/docs/language/beams#3-only-the-primary-beam-line)3. Only the Primary Beam Line

Sometimes we want to split beamed notes into beats, connected by only one primary beam line. For that, mark the last unit of a beat as `beamed with only primary line`:

`beamed with only one line` works the same. It's only for the unit it's written on, and the group goes on after it:

## [](https://musemantiq.com/docs/language/beams#4-beamed-chords)4. Beamed Chords

Chords are beamed the same way as notes:

If at least one note in a chord is `beamed`, the whole chord is beamed:

It's recommended to write `beamed` after `chord`, so it's easy to see where a group starts.

Notes and chords can also be beamed together:

Read next: [Stems](https://musemantiq.com/docs/language/stems)
