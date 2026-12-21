# Parentheses — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Parentheses

Notes and chords can have parentheses. Usually they mean that a note is optional, or that it's there only as a reminder. It's up to you what exactly they mean.

Let's start with how you can add parentheses to a note:

Instead of `parentheses` you can use `brackets`:

## [](https://musemantiq.com/docs/language/parentheses#1-parentheses-around-a-chord)1. Parentheses Around a Chord

`with parentheses` on the `chord` line puts parentheses around the whole chord:

This is how you put parentheses around only some notes of a chord:

Notes are counted from the top of the chord, so **note 1** is the highest note.

Numbers from 1 to 10 can also be written as words, and any number can have its postfix. So `note 2`, `2nd note`, `second note` and `the second note` all mean the same:

One chord can have several parentheses. It's easier to read if each of them goes on its own line under the `chord` line:

## [](https://musemantiq.com/docs/language/parentheses#2-parentheses-around-one-note-of-a-chord)2. Parentheses Around One Note of a Chord

You can also add parentheses to one note in a chord, right where you write that note:

## [](https://musemantiq.com/docs/language/parentheses#3-parentheses-around-an-accidental)3. Parentheses Around an Accidental

As you remember from [Accidentals](https://musemantiq.com/docs/language/accidentals), an accidental has its own parentheses. It's important to mention that they are not the same as the parentheses of a note. `with parentheses` right after an accidental belongs to the accidental.

To put parentheses around a note with an accidental, you write them separately. Commas are optional, but they make it easier to see where each command ends:

You can write parentheses for the note and for its accidental in any order:

Read next: [Breath marks](https://musemantiq.com/docs/language/breath-marks)
