# Voices — MuSemantiQ docs

> Write two or more voices on one stave in MSQ, each with its own rhythm and stem direction, like a melody over an accompaniment.

# Voices

Each stave consists of voices. A voice is a separate line of music. Two voices on one stave play at the same time, each with its own rhythm.

Let's start with a simple example:

As you can see, each `voice` starts a new voice on the current stave. The units after it, until the next `voice`, belong to it.

## [](https://musemantiq.com/docs/language/voices#1-declaring-a-voice)1. Declaring a Voice

`voice` must be the first word on its line, and the units of the voice start on the next line. You don't need `stave` for voices. Without it, the voices go on the stave that MSQ creates for you.

You see a voice only when it has units. You can declare as many voices on a stave as you need:

## [](https://musemantiq.com/docs/language/voices#2-stems)2. Stems

By default, the first voice has stems up, and all the other voices have stems down. This way the voices don't get in each other's way, and that's why you didn't need to write any stem direction above. As you remember from [Stems](https://musemantiq.com/docs/language/stems), you can still change the direction of any unit.

## [](https://musemantiq.com/docs/language/voices#3-each-voice-remembers-its-own-duration)3. Each Voice Remembers Its Own Duration

As you remember from [Durations](https://musemantiq.com/docs/language/durations), a duration stays until you write another one. It's important to mention that this works for each voice separately. Each voice keeps its own duration and its own stem direction, from one measure to the next.

As you may notice, in the second measure no voice has a duration, but the first voice is still in quarters and the second one in halves.

## [](https://musemantiq.com/docs/language/voices#4-voices-across-staves)4. Voices Across Staves

Voices are inside a stave. So each stave has its own voices, and they are numbered from one on every stave:

## [](https://musemantiq.com/docs/language/voices#5-when-rhythms-do-not-line-up)5. When Rhythms Do Not Line Up

The units of different voices are placed by time, not by their order. If a unit starts at the same time as a unit in another voice, it's drawn above or below it. Units that start in between are placed in between:

Voices don't have to be the same length. You can put as many units into a voice as you want. Other voices and the time signature don't limit it. So you can write the melody first and fix the details later:

When a voice has a pause, give it a rest, so that the other voice stays in its place:

Read next: [Page lines](https://musemantiq.com/docs/language/page-lines)
