# Titles and Page Meta — MuSemantiQ docs

> Documentation for MuSemantiQ: the MSQ language, the JavaScript API, the web components and the tools.

# Titles and Page Meta

Every page can have a title, subtitles and a page number. MSQ calls them page meta, because they belong to the page, not to a measure.

Let's start with a simple example:

## [](https://musemantiq.com/docs/language/titles-and-page-meta#1-title-and-subtitles)1. Title and Subtitles

There are four text fields at the top of a page. You write each of them as the name of the field, `is`, and the text in quotes:

The title and the subtitle are in the centre above the music. The left subtitle is on the left, and the right subtitle is on the right.

Some fields have other names, and you can use any of them:

| Field | You can also write |
| `subtitle` | `author`, `description` |
| `left subtitle` | `composer`, `arrangement` |

## [](https://musemantiq.com/docs/language/titles-and-page-meta#2-page-number)2. Page Number

It's really easy to set a number for a page:

It's shown at the bottom of the page, in the centre. The value is in quotes, so you can write the number in any format:

## [](https://musemantiq.com/docs/language/titles-and-page-meta#3-the-value-is-always-in-quotes)3. The Value Is Always in Quotes

It's important to mention that the value is always in quotes. Without them, it's not recognised as page meta. The value is everything between the first and the last quote, so you can use quotes inside it:

To write a title or a subtitle on several lines, separate the lines with **\n**:

## [](https://musemantiq.com/docs/language/titles-and-page-meta#4-one-field-per-line)4. One Field per Line

Each field must be on its own line. If you put two fields on one line, everything between the first and the last quote becomes the title:

Page meta can be anywhere in the text: before the music, after it, or between two measures. It doesn't start a measure or a stave, and it doesn't change anything around it:

Read next: [Articulations](https://musemantiq.com/docs/language/articulations)
