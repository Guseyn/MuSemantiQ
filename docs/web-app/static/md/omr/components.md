# Sheet Music Recognition: Web Components

<nav is="docs-contents"></nav>

Two [web components](/docs/components/overview) read pictures of sheet music on a web page, with no code of your own: `<template is="msq-omr-models-loader">` names the recognition models, and `<template is="msq-omr">` reads a picture and shows the MSQ in an editor, to compare with the picture. `<template is="msq-editor">` can read pictures too: with the [`data-omr-models`](/docs/components/overview#5-template-ismsq-editor) attribute, its toolbar gets a button that reads a photo or a PDF into its text.

They import like the other components, and recognition runs in a worker of its own, next to the one that draws scores:

```js
import '#msq/web-components/msq-omr-models-loader-template.js'
import '#msq/web-components/msq-omr-template.js'
```

## 1. `<template is="msq-omr-models-loader">`

```html
<template is="msq-omr-models-loader" data-omr-models-reference data-omr-model-config data-omr-model-config-src>
  …elements that read pictures…
</template>
```

<details is="e-details">
<summary>Purpose</summary>

Names the [sheet music recognition](/docs/omr/overview) models, the way `<template is="msq-font-loader">` names fonts, and puts its own content on the page at once. Unlike the font loader, it loads nothing yet: the models are tens of megabytes, and many visitors never read a picture. They are loaded the first time an element inside reads one, once for the whole page, into the worker recognition runs in.

The models aren't in MuSemantiQ: you download them with `npm run omr:fetch-models` and serve the folder, as [Setup](/docs/omr/setup) says.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-omr-models-reference` attribute: the name the models are registered under; required, and a name can be registered only once per page.

```html
data-omr-models-reference="myOmrModels"
```

`data-omr-model-config` attribute: the model config, inline, as JSON: what `setupOmrModels` takes in the browser, so `modelUrl` at least; give this or the `data-omr-model-config-src` attribute, not both.

```html
data-omr-model-config='{ "modelUrl": "/omr-model/" }'
```

`data-omr-model-config-src` attribute: a URL the model config is fetched from, which must answer successfully with JSON.

```html
data-omr-model-config-src="/js/omr-model-config.json"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- its own content, at once.

</details>

## 2. `<template is="msq-omr">`

```html
<template is="msq-omr" data-omr-models data-font-sources data-src data-alt data-file-name></template>
```

<details is="e-details">
<summary>Purpose</summary>

Reads a picture of printed music into MSQ, and shows the MSQ in a `<template is="msq-editor">`, so you can compare it with the picture and correct what it read wrong. The picture is an image or a PDF, all of whose pages are read. Each page gets an editor of its own, under *Page 2 of 3* and so on, with its own sizes; with `data-file-name="sonata"`, page 2's editor downloads as `sonata-page-2`. It's read when you press the button, not when the page loads, because that takes seconds.

It has to be inside a `<template is="msq-omr-models-loader">`, for the models, and inside a `<template is="msq-font-loader">`, for the editor's fonts.

</details>

<details is="e-details">
<summary>Attributes</summary>

`data-omr-models` attribute: the name a `<template is="msq-omr-models-loader">` registered the models under; required.

```html
data-omr-models="myOmrModels"
```

`data-font-sources` attribute: the name a `<template is="msq-font-loader">` registered its fonts under, for the editor; required.

```html
data-font-sources="myFonts"
```

`data-src` attribute: the URL of a picture to show at first; without it, the element waits for one to be chosen.

```html
data-src="/images/sonata-page-1.png"
```

`data-alt` attribute: what the picture shows, for a screen reader; **The sheet music to read** by default.

```html
data-alt="Clementi, Rondo, Op. 36 No. 2: page 1"
```

`data-file-name` attribute: the name of the files the editor downloads, without the extension.

```html
data-file-name="sonata"
```

</details>

<details is="e-details">
<summary>Renders</summary>

- three views, as tabs, each the whole width: **Picture**, **MSQ** and **Side by side**. The last two can be chosen once the picture has been read.
- the picture, and buttons to choose another one and to read it; a picture can also be dropped on it.
- while it reads, the picture dimmed under a card in the middle of the window, with a progress bar and a button to cancel.
- when it's read, the **MSQ** view, with how long it took and how many places to check it listed at the top of the MSQ.
- the MSQ, in a `<template is="msq-editor">`; **Side by side** puts the picture beside it, or above it on a narrow screen, and the picture stays in view while the score scrolls. Reading again makes a new editor.

For example:

```html
<template
  is="msq-omr-models-loader"
  data-omr-models-reference="myOmrModels"
  data-omr-model-config='{ "modelUrl": "/omr-model/" }'
>
  <template
    is="msq-omr"
    data-omr-models="myOmrModels"
    data-font-sources="myFonts"
    data-src="/images/sonata-page-1.png"
  ></template>
</template>
```

The [browser app](/docs/examples/browser-app) has one live, with a photo of a page to read.

</details>

Read next: [How Well It Reads](/docs/omr/accuracy)
