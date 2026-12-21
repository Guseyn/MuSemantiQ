# Colours — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Colours

You can set four colours on a page: the background, the font, the stave lines and the page border. You write each one as its name, `is`, and a value.

Let's start with the background:

By default, the background is **#FDF5E6**. You can write a colour in three ways:

- a CSS colour name, like **lavenderblush**;
- a hex value;
- `rgb()`.

So these two pages look the same as the one above:

- A hex value can have **3**, **4**, **6** or **8** digits, so it can have transparency.
- `rgba()` works too, with the alpha as the fourth number.
- A colour name must be in lower case, as in CSS: **lavenderblush** works, **LavenderBlush** doesn't.

## [](https://musemantiq.com/docs/language/colours#1-font-colour-and-stave-lines-colour)1. Font Colour and Stave Lines Colour

In the same way you can set `font color` and `stave lines color`:

The font colour is not only for text. It's the colour of everything on the page except the stave lines: note heads, stems, beams, clefs, barlines, slurs, titles and labels. By default, it's **#121212**.

The stave lines have their own colour, **#343434** by default, so you can make them lighter than the music.

## [](https://musemantiq.com/docs/language/colours#2-page-border-colour)2. Page Border Colour

By default, the page border is transparent, so you don't see it. Give it a colour, and it's drawn:

The border's thickness is a size, not a colour, so it's in [Page format](https://musemantiq.com/docs/language/page-format).

## [](https://musemantiq.com/docs/language/colours#3-spellings)3. Spellings

You can write `color` or `colour`, and some names have other forms:

| Style | Also written as |
| `background color` | `background colour`, `bg color`, `bg colour` |
| `font color` | `font colour` |
| `stave lines color` | `stave lines colour`, `staff lines color`, `staff lines colour` |
| `page border color` | `page border colour`, `border color`, `border colour` |

## [](https://musemantiq.com/docs/language/colours#4-where-to-write-them)4. Where to Write Them

A colour is set for the whole page, wherever you write it. It's easier to read when all the styles are at the top, before the music. If you set the same colour twice, the last one wins.

Read next: [Fonts](https://musemantiq.com/docs/language/fonts)
