# Coda — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Coda

Each measure can have a coda symbol. Like a [sign](https://musemantiq.com/docs/language/sign), you add it with `coda` inside the measure:

By default, a coda is at the start of the measure:

You can say explicitly where to put it, at the start or at the end of the measure:

A coda moves up or down by itself, depending on what's in the measure. But you can still correct it:

Here we moved the coda up by one interval between stave lines.

Usually, codas come in a pair, together with a sign and a repetition instruction:

- the first coda marks where you leave;
- the second coda marks where the coda section starts;
- a "D.S. al Coda" (or "D.C. al Coda") instruction says when to go back.

Here are the two codas and the sign. The instruction itself is on the next page:

The MIDI player follows this: after "D.S. al Coda" it goes back to the sign, plays until the first coda, and then jumps to the next coda on the page. The instructions are described in [Repetition instructions](https://musemantiq.com/docs/language/repetition-instructions).

Read next: [Repetition instructions](https://musemantiq.com/docs/language/repetition-instructions)
