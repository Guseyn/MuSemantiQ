# Ornaments — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Ornaments

Ornaments are attributes of a unit, just like [articulations](https://musemantiq.com/docs/language/articulations). There are three of them: trill, mordent and turn. A mordent and a turn can be inverted.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/ornaments#1-trill)1. Trill

A trill is an attribute of a unit:

`with wave after` adds a wave to a trill. The wave goes from the trill to the next unit:

You can set its direction with `up` and `down`, or with `above` and `below`:

You can also force it above or below the stave:

A trill is always placed for you, but you can still move it yourself. `1 down` moves it down by one interval between stave lines, and `1 up` moves it up by one:

## [](https://musemantiq.com/docs/language/ornaments#2-mordent)2. Mordent

A mordent is an attribute of a unit:

You can make it inverted:

You can add keys to a mordent, above it or below it:

You can have both at once. It's easier to read when each one is on its own line:

The keys have shorter names as well:

| Key | Key words |
| sharp | `sharp`, `sh`, `#` |
| flat | `flat`, `fl` |
| natural | `natural`, `n` |

The direction, `above stave`, `below stave` and moving up or down work for a mordent the same way as for a trill:

## [](https://musemantiq.com/docs/language/ornaments#3-turn)3. Turn

A turn is an attribute of a unit:

You can make it inverted:

You can add keys to it, the same way as to a mordent:

With `after`, a turn is placed after a unit, not over it:

And you can move a turn up or down in the same way:

## [](https://musemantiq.com/docs/language/ornaments#4-keys-on-a-trill)4. Keys on a Trill

A trill can have keys too. They tell which note it alternates with:

## [](https://musemantiq.com/docs/language/ornaments#5-chords)5. Chords

For a chord, the ornament goes on the `chord` line:

**Side note:** ornaments are also heard in playback:

- A trill alternates with the note above it.
- A mordent and a turn play their notes around the unit. An inverted one goes the other way.
- The keys you add change the notes they go to.

Appoggiatura and acciaccatura are not ornaments in MSQ. You write them with a [grace unit](https://musemantiq.com/docs/language/grace-units) and a slur.

Read next: [Dynamics](https://musemantiq.com/docs/language/dynamics)
