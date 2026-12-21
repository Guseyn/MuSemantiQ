# Page Lines — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Page Lines

Each page consists of lines, and each page line consists of measures. MSQ doesn't break lines for you. A page line ends where you write `new line`.

Let's start with a simple example:

As you can see, `new line` ends the current page line and starts the next one.

## [](https://musemantiq.com/docs/language/page-lines#1-a-new-line-is-also-a-new-measure)1. A New Line Is Also a New Measure

`new line` must be alone on its line. It starts a new measure on the new page line, so you don't need to write `measure` after it. You can still write it if you like, and it doesn't add another measure:

This draws two page lines with two measures on each. The last measure of each line takes the rest of the space on that line, and it grows when you add more to it.

The same goes for a key or a time signature that measure changes: one declared `for each line` is already in the line's first measure, and `key signature is d major` after `measure` changes it there, without opening another measure.

Page lines can be empty:

## [](https://musemantiq.com/docs/language/page-lines#2-what-a-new-line-keeps-and-what-it-does-not)2. What a New Line Keeps, and What It Does Not

A new line keeps the staves of the measure before it. As you remember from [Staves](https://musemantiq.com/docs/language/staves), an empty measure is drawn with as many staves as the previous one. An empty new line works the same way:

A new line doesn't draw again a clef, a key signature or a time signature that you declared once. The music is still in the same clef, but nothing is drawn at the start of the new line:

So on each new line you declare the clef again:

As you remember from [Key signatures](https://musemantiq.com/docs/language/key-signatures) and [Time signatures](https://musemantiq.com/docs/language/time-signatures), you can write `for each line` instead of repeating a key signature or a time signature. Everything declared with `for each line` is drawn again at the start of every new line.

## [](https://musemantiq.com/docs/language/page-lines#3-measures-are-numbered-within-their-page-line)3. Measures Are Numbered Within Their Page Line

It's important to mention that MSQ counts measures in each page line, not in the whole page. The first measure after `new line` is measure **1** again. Page lines are counted from **1** at the top of the page.

You will need this for the commands in [Slurs](https://musemantiq.com/docs/language/slurs) and the next pages. They find the units they connect by their position, `in line 2, in measure 1`. If you don't mention the line, they look in the page line where they are written.

Read next: [Titles and page meta](https://musemantiq.com/docs/language/titles-and-page-meta)
