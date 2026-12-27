# Mid-Measure Clefs — MuSemantiQ docs

> Change the clef in the middle of a measure in MSQ, right before a note or a chord, on its own or together with the key.

# Mid-Measure Clefs

A mid-measure clef is a clef before a unit. It's drawn smaller than the clef at the start of a stave, right in front of its unit.

Let's start with a simple example:

All you need is to write `with <clef> clef before` after the unit. Every clef from [Clefs](https://musemantiq.com/docs/language/clefs) can be used here, with the same names and the same short forms:

It's usually used when the notes go so low or so high that they would need a lot of ledger lines. With another clef, they are much easier to read:

## [](https://musemantiq.com/docs/language/mid-measure-clefs#1-what-a-mid-measure-clef-changes)1. What a Mid-Measure Clef Changes

A mid-measure clef is not only for its unit. Everything after it on the same stave is read in this clef, until the next clef. As you can see, the notes in the next measure are still read in bass clef:

It also works for all the following page lines:

It's important to mention that a clef belongs to a stave, not to a voice. So if a stave has several voices, the other voices on that stave are read in the new clef too.

Units in other voices and on other staves adjust their position too, so they stay in sync:

## [](https://musemantiq.com/docs/language/mid-measure-clefs#2-mid-measure-clefs-on-chords)2. Mid-Measure Clefs on Chords

A chord gets a mid-measure clef in the same way, on its `chord` line:

## [](https://musemantiq.com/docs/language/mid-measure-clefs#3-changing-clef-and-key-signature-at-once)3. Changing Clef and Key Signature at Once

You can change the clef and the key signature before the same unit with one command, `with <clef> clef and key signature <key signature> before`:

The words `and key signature` can be left out, so `with bass clef f major before` means the same thing:

The key signature in this command is a mid-measure key signature, with the same rules. More about that you can read on the next page.

Read next: [Mid-measure key signatures](https://musemantiq.com/docs/language/mid-measure-key-signatures)
