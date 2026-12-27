# Cross-Stave Connections — MuSemantiQ docs

> Join staves with braces and brackets in MSQ, like the two staves of a piano or the parts of a string section.

# Cross-Stave Connections

A cross-stave connection is a brace or a bracket at the left of several staves. Usually:

- a brace joins the staves of one instrument, like the two staves of a piano;
- a bracket joins the staves of a group of instruments, like a string section.

You set them in a measure with `brace` and `bracket`.

## [](https://musemantiq.com/docs/language/cross-stave-connections#1-braces)1. Braces

Let's start with a simple example:

A connection belongs to the measure where you write it, and it's drawn at the left edge of that measure. So usually you write it in the first measure of a line. The staves can be written as `stave 1` or as `first stave`:

If you want a brace on each line, just add `for each line`:

You can change braces in the middle of a page. A new `for each line` connection replaces the old one from that line on:

You can also write `for lines below`. It works the same way, but it makes it clearer that braces can change further down:

You can even set a brace for just one stave, with `for`:

If you set a brace for staves that don't exist, it's still drawn:

It's very important to let a user see errors or inaccuracies visually.

## [](https://musemantiq.com/docs/language/cross-stave-connections#2-brackets)2. Brackets

All the rules above work for brackets as well:

You can combine braces and brackets in one measure:

The number of a stave can also be written as a word after it:

It's important to mention that `brace` and `bracket` must be the first words on their line.

Read next: [Cross-stave chords](https://musemantiq.com/docs/language/cross-stave-chords)
