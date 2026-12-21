# Mid-Measure Key Signatures — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Mid-Measure Key Signatures

A mid-measure key signature is a key signature before a unit. With it, you can change the key in the middle of a measure, right in front of the unit where the new key starts.

Let's start with a simple example:

All you need is to write `with key signature <key signature> before` after the unit. The names are the same as in [Key signatures](https://musemantiq.com/docs/language/key-signatures), major and minor:

The words `key signature` can be left out, so `with g major before` means the same thing:

As you may notice, a mid-measure key signature is always drawn with a small clef in front of it:

- If you don't specify a mid-measure clef, it's the clef of the stave.
- If the stave has no clef, it's treble.

A chord gets a mid-measure key signature on its `chord` line:

## [](https://musemantiq.com/docs/language/mid-measure-key-signatures#1-what-a-mid-measure-key-signature-changes)1. What a Mid-Measure Key Signature Changes

A key signature is for all staves. So a mid-measure key signature is drawn on every stave of the measure, even though you write it on one unit:

Units in other voices and on other staves adjust their position too, so they stay in sync.

It's important to mention how it works with [accidentals](https://musemantiq.com/docs/language/accidentals). An accidental lasts until the end of its measure, but only until the mid-measure key signature. After it, the new key decides. In the example below, the first two notes are **F sharp**, and the last one is **F natural**, because the key of **C major** comes after the sharp:

If you declared the key signature `for each line` or `for lines below`, a mid-measure key signature replaces it for all the following page lines:

## [](https://musemantiq.com/docs/language/mid-measure-key-signatures#2-changing-clef-and-key-signature-at-once)2. Changing Clef and Key Signature at Once

As you remember from [Mid-measure clefs](https://musemantiq.com/docs/language/mid-measure-clefs), you can change the clef and the key signature with one command. You can also write them as two commands on the same unit, separated by a comma:

## [](https://musemantiq.com/docs/language/mid-measure-key-signatures#3-when-to-use-it)3. When to Use It

Use a mid-measure key signature only when the key changes in the middle of a measure. If the new key starts with a measure, it's better to declare it on that measure with `key signature is …`, as described in [Key signatures](https://musemantiq.com/docs/language/key-signatures). Then it's drawn after the barline, where a reader expects it.

Read next: [Centralized units](https://musemantiq.com/docs/language/centralized-units)
