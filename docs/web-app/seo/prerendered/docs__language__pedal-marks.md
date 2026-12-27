# Pedal Marks — MuSemantiQ docs

> Write piano pedal marks in MSQ, simple ones or with brackets, peaks and releases, on several staves and voices.

# Pedal Marks

Pedal marks can be on units in different voices, and sometimes in different voices on different staves. To make it simpler, pedal marks are attributes of units. From how you write them, MSQ decides where to draw them, and which of them to connect or separate.

## [](https://musemantiq.com/docs/language/pedal-marks#1-simple-pedal-marks)1. Simple Pedal Marks

Let's start with a simple pair, `with pedal` on one unit and `with release` on another:

By default, the text of a pedal mark is **Ped.**, but you can set your own:

You can also write `with sustain pedal` instead of `with pedal`, and `with pedal release` instead of `with release`.

You can choose the stave that a pedal mark is drawn under:

As you can see, each pedal mark is set up separately. This is on purpose, and the next section shows why. Instead of `under` you can write `below`, and the stave can be `second stave` or `stave 2`.

Pedal marks are moved up or down automatically, so they don't cross other elements. But you can still move them yourself:

Here the pedal mark goes down by two intervals between stave lines.

## [](https://musemantiq.com/docs/language/pedal-marks#2-pedal-marks-with-brackets-variable-peaks-and-releases)2. Pedal Marks With Brackets, Variable Peaks and Releases

Now, let's see how you can make more complex pedal structures. First, a pedal and its release on a grand staff:

If you want an opening bracket instead of the text, use `opens with bracket`:

As you can see, we also set the stave for the pedal marks. You can also write `starts with bracket` or `begins with bracket`.

You can use a closing bracket instead of the release mark, with `with release bracket`:

You can add variable peaks in between, for a half release of the pedal:

You can also put a text on top of a variable peak:

Each `pedal` starts a new pedal structure. Let's take a look at the following example:

As you can see, all the marks are right under their units. You can easily change that with `before` and `after`, so the marks are drawn before or after their units:

You can also put the release at the end of the measure:

Or you can say that the release is after the measure:

Moving the `pedal` up or down moves the whole pedal structure:

And as you saw before, the stave you set on the `pedal` is where the whole pedal structure is drawn:

## [](https://musemantiq.com/docs/language/pedal-marks#3-pedal-marks-on-several-staves-and-voices)3. Pedal Marks on Several Staves and Voices

If several instruments have pedals, you can make pedal structures for several staves. By default, a structure is drawn under the stave where its marks are written, but you can still set a stave for it, like in the example above:

For pedal structures on several staves, it's better to keep them under their own staves, so it's not confusing:

A pedal structure can be built from marks in different voices:

As you remember, each `pedal` starts a new pedal structure. Without it, the other pedal marks are not drawn:

It's very important to let a user see errors or inaccuracies visually.

A pedal structure can also be built from marks in different voices and on different staves:

You also hear a pedal: from the `pedal` to its release, the MIDI player holds the sustain pedal down.

Read next: [Barlines](https://musemantiq.com/docs/language/barlines)
