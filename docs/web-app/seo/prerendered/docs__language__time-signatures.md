# Time Signatures — MuSemantiQ docs

> Write time signatures in MSQ, change them from one measure to the next, and repeat them at the start of each line.

# Time Signatures

A time signature says how many beats are in a measure. Like a key signature, it belongs to a measure. You declare it with `time signature is` and its value.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/time-signatures#1-values)1. Values

Usually a time signature is two numbers with a colon between them, `is 3:4`. Any two positive numbers work:

There are also two symbols: `c` for common time (**4:4**) and `crossed c` for cut time (**2:2**):

The word `is` is optional here as well:

## [](https://musemantiq.com/docs/language/time-signatures#2-it-belongs-to-the-measure)2. It Belongs to the Measure

A time signature is drawn only in the measure where you declare it. To see it again, declare it again:

A measure can have only one time signature. If you write a second one without `measure` before it, it starts a new measure:

## [](https://musemantiq.com/docs/language/time-signatures#3-nothing-is-enforced)3. Nothing Is Enforced

A time signature doesn't check its measure. MSQ doesn't tell you that a measure is too full or not full enough, and the time signature doesn't change how the music is played:

As you remember from [Measures](https://musemantiq.com/docs/language/measures), you decide what goes into a measure. The time signature is only a sign for the reader.

## [](https://musemantiq.com/docs/language/time-signatures#4-for-each-line)4. For Each Line

Just like a key signature, a time signature can be drawn again at the start of every line with `for each line`:

Or with `for lines below`. It works the same, but it reads better when the time signature changes lower on the page:

What they do on new lines, you can see on the [Page lines](https://musemantiq.com/docs/language/page-lines) page.

Read next: [Staves](https://musemantiq.com/docs/language/staves)
