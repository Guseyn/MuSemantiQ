# Dots — MuSemantiQ docs

> Make a note longer by half with a dot in MSQ: dotted quarters and halves, notes with more than one dot, and which note a dot belongs to.

# Dots

A dot makes a note longer by half of its duration. A dotted quarter is a quarter plus an eighth. A dotted half is a half plus a quarter. To add a dot, write `dotted` after the note:

You can also write it in other ways. They all mean the same:

## [](https://musemantiq.com/docs/language/dots#1-more-than-one-dot)1. More Than One Dot

You can add more than one dot. Each next dot adds half of what the previous dot added, so a quarter with two dots is a quarter plus an eighth plus a sixteenth. For more dots, write `with N dots`:

The number can be a digit or a word: `with 2 dots` is the same as `with two dots`. The number is from **1** to **9**:

## [](https://musemantiq.com/docs/language/dots#2-a-dot-belongs-to-one-note)2. A Dot Belongs to One Note

Unlike a duration, a dot belongs only to its note. The next note is not dotted unless you write it:

It's important to mention that a dot doesn't change the duration you wrote. In the [page schema](https://musemantiq.com/docs/api/overview), a dotted quarter is stored as two separate things: the duration **1/4** and the number of dots **1**. That's why a dot doesn't change the duration of the next notes:

As you can see, `d` and `f` are plain halves.

Read next: [Rests](https://musemantiq.com/docs/language/rests)
