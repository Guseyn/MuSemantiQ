# Comments — MuSemantiQ docs

> Leave notes for yourself in MSQ text. Comments are never drawn in the score, and they can take one line or several.

# Comments

You can add comments to the music. They are not drawn. They are just notes for you or for whoever reads the text after you.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/comments#1-how-to-write-a-comment)1. How to Write a Comment

A comment starts with `comment`, and its text goes in double quotes. You can write `side note` instead of `comment`:

The colon is optional. You can write `is` instead, or nothing at all:

Unlike other text in MSQ, comments use only double quotes. This way you can use single quotes inside a comment:

`comment` and `side note` are lowercase, like every other key word in MSQ.

## [](https://musemantiq.com/docs/language/comments#2-comments-over-several-lines)2. Comments Over Several Lines

A comment can take as many lines as you need. It ends at the closing double quote:

## [](https://musemantiq.com/docs/language/comments#3-where-a-comment-can-be)3. Where a Comment Can Be

A comment can be on its own line anywhere on the page, also between two lines of units:

A comment can also be at the end of a line of units:

But nothing can go after a comment on the same line. Anything after the closing quote is not recognised, so the next units start on a new line.

## [](https://musemantiq.com/docs/language/comments#4-comments-are-kept)4. Comments Are Kept

The parser doesn't throw comments away. It keeps each comment with the lines it was written on. So when the serializer turns a page back into text, every comment goes back to its line, as `comment: "..."`. More about the serializer you can read in [The page schema](https://musemantiq.com/docs/api/overview).

Read next: [Chords](https://musemantiq.com/docs/language/chords)
