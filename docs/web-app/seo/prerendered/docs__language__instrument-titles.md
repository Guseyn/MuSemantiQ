# Instrument Titles — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Instrument Titles

An instrument title is the name written at the left of a stave. Like a clef or a barline, you set it in a measure:

You can write just `instrument` instead of `instrument title`, and you can skip `is`. The stave can be written as `stave 1` or `first stave`. If you don't write a stave, the title goes to the first stave:

One title for several staves, like the two staves of a grand staff:

By default, a title is drawn only on the line where you write it. To draw it on each line, just add `for each line`:

Usually, the first line has the full name of an instrument, and the next lines have a short one, so the music has more space. That's why there is `for lines below`. It works the same as `for each line`, but it reads better when you write a title on a later line, for that line and the lines after it:

You can also change the instruments in the middle of a page. The new titles replace the old ones from that line on:

If you set an instrument for staves that don't exist, it's still drawn:

It's very important to let a user see errors or inaccuracies visually.

The size of instrument titles is set by the `instrument title font size` style (or `instrument font size`), in intervals between stave lines. By default it's **3.4**. More about styles you can read in [Page format](https://musemantiq.com/docs/language/page-format).

The MIDI player also uses the instrument title to choose the sound of a stave. If the title is an instrument name the player knows, like **Piano**, **Violin** or **Flute**, the stave is played with that instrument. The full list of names is in [MIDI settings](https://musemantiq.com/docs/language/midi-settings).

Read next: [Cross-stave connections](https://musemantiq.com/docs/language/cross-stave-connections)
