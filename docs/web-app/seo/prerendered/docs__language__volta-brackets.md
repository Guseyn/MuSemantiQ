# Volta Brackets — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Volta Brackets

A volta bracket marks the measures that are played on one pass of a repeat, like the first ending. It covers **measures**, not units. Like every span, it's written after the music it covers. You can write each volta bracket after the line where it belongs, or write all of them after all the measures on the page.

Let's start with a basic example:

You can also write it as `volta starts at first measure and ends at second measure`. Instead of `volta`, you can write `volta bracket` or `volta brackets`.

`with text` sets the number in the bracket. It can be any text:

A volta bracket moves up or down by itself, depending on the notes in the measures it covers:

But you can still correct it:

Here we moved the volta bracket down by one and a half intervals between stave lines.

If a volta bracket continues on the next line, or comes from the previous line, use `starts before` and `finishes after`:

As you may notice, you can skip `starts` and `finishes` and just write `before first measure` or `after third measure`. The text can be in double or single quotes.

As you can see above, each volta belongs to the line where you write it. It's important to mention that measures are counted within their page line, so `first measure` on the second line is the first measure of that line.

If you want to write all voltas after all the measures, name the line for each of them:

Volta brackets are also played. The measures under a bracket are played on the first pass, and skipped after the [repeat sign](https://musemantiq.com/docs/language/repeat-signs) sends the music back. So a typical first and second ending looks like this:

Read next: [Sign (segno)](https://musemantiq.com/docs/language/sign)
