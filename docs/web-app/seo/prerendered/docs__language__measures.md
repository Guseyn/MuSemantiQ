# Measures — MuSemantiQ docs

> Open a measure in MSQ with one word, and see when a measure is created for you and how to write a rest for a whole measure.

# Measures

A page is made of measures, and every unit you write belongs to one of them. You open a measure with the key word `measure`.

Let's start with a simple example:

As you can see, each `measure` ends the previous measure with a bar line and starts a new one. The last measure on a line takes the rest of the space on that line.

## [](https://musemantiq.com/docs/language/measures#1-writing-a-measure)1. Writing a Measure

`measure` must be the first word on its line, and the units of the measure start on the next line. Notes on the same line as `measure` are not recognised:

The parser ignores indentation and empty lines, so you can use them to make the text easier to read:

A measure can be empty. Then it's drawn as an empty piece of stave:

## [](https://musemantiq.com/docs/language/measures#2-a-measure-is-created-for-you)2. A Measure Is Created for You

You didn't need `measure` on the previous pages, because if you don't declare one, MSQ creates it for you. So these notes go into one measure:

It's important to mention that notes before the first `measure` still get their own measure, and `measure` then starts the second one:

## [](https://musemantiq.com/docs/language/measures#3-nothing-is-counted)3. Nothing Is Counted

A measure is not limited by a time signature. You can put as many units into a measure as you want, and MSQ doesn't tell you that it's too full or not full enough:

So you can write the melody first and fix it later.

## [](https://musemantiq.com/docs/language/measures#4-measure-rests)4. Measure Rests

A whole measure of silence belongs to the measure, it's not a unit. You just need to write `measure rest` inside the measure:

If the rest lasts several measures, write `multi measure rest N times`. The number is drawn above the rest:

The word `multi` is optional. The number can be written in digits or as a word from **one** to **ten**:

`measure rest` can be on any line of the measure. If you write it without `measure`, and the current measure is already a measure rest, a new measure is created for it. So two rests in a row give you two measures:

## [](https://musemantiq.com/docs/language/measures#5-commands-that-start-with-with)5. Commands That Start With `with`

You can also write the properties of a measure on the same line as `measure`, after `with`:

You can put a comma after `measure`, or move the `with …` part to the next line:

These commands work only right after `measure`. You have to remember the following rules:

1. A `with …` command of a measure must come right after `measure`, on the same line or on the next one.
2. If there is an empty line between them, the `with …` line is not recognised.
3. The same happens if there is any other command between them: a clef, a key signature, a time signature or a connection between staves.

So write the `with …` commands first, and everything else after them. The same rule works for all the other commands of a measure, like bar lines and fermatas, which you will see on later pages.

Read next: [Clefs](https://musemantiq.com/docs/language/clefs)
