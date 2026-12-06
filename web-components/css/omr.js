/**
 * msq-omr: a bar with the views as tabs and the buttons, then the view, the
 * whole width: the picture, the editor with the MSQ read from it, or the two
 * side by side (one above the other where there isn't room). While a picture
 * is read, a card in the middle of the view shows how far along it is.
 */
export default /*css*/`
  div[data-inner-wrapper][data-omr] {
    display: flex;
    flex-direction: column;
    gap: 0.75em;
    width: 100%;
    padding: 0.75em;
    color: var(--font-color);
    font-family: sans-serif;
    /* not clipped, unlike the other elements: the reading card is sticky, and
       it follows the page only if nothing between them clips */
    overflow: visible;
  }
  [hidden] {
    display: none !important;
  }

  /* The bar: the tabs on the left, the buttons on the right */
  div[data-bar] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5em 1em;
  }
  div[role="tablist"] {
    display: inline-flex;
    padding: 0.2em;
    gap: 0.2em;
    border: 1px solid var(--border-color);
    border-radius: 2em;
    background: var(--surface-bg-hovered);
  }
  button[role="tab"] {
    font: inherit;
    font-size: 0.9em;
    padding: 0.35em 1em;
    border: none;
    border-radius: 2em;
    background: transparent;
    color: var(--muted-font-color);
    cursor: pointer;
  }
  button[role="tab"][aria-selected="true"] {
    background: var(--surface-bg);
    color: var(--font-color);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  }
  button[role="tab"]:disabled {
    cursor: default;
    opacity: 0.45;
  }
  button[role="tab"]:not(:disabled):not([aria-selected="true"]):hover {
    color: var(--font-color);
  }
  div[data-controls] {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5em;
  }
  div[data-controls] button,
  div[data-controls] label[data-button],
  div[data-reading-card] button {
    font: inherit;
    font-size: 0.9em;
    padding: 0.45em 1.1em;
    border: 1px solid var(--border-color);
    border-radius: 2em;
    background: var(--surface-bg);
    color: var(--font-color);
    cursor: pointer;
  }
  div[data-controls] button[data-read]:not(:disabled) {
    background: var(--font-color);
    border-color: var(--font-color);
    color: var(--surface-bg);
  }
  div[data-controls] button:disabled {
    cursor: default;
    opacity: 0.5;
  }
  div[data-controls] label[data-button]:hover,
  div[data-reading-card] button:hover {
    background: var(--surface-bg-hovered);
  }
  button:focus-visible,
  div[data-controls] label[data-button]:focus-within {
    outline: 2px solid var(--font-color);
    outline-offset: 2px;
  }
  /* The input is in the label, which is what is seen and clicked; hidden this
     way rather than with display:none, so it can still take focus from Tab. */
  input[data-file] {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  p[data-message] {
    margin: 0;
    color: var(--muted-font-color);
    font-size: 0.9em;
  }

  /* The views */
  div[data-views] {
    position: relative;
    display: grid;
    gap: 1em;
    min-height: 16em;
  }
  div[data-views][data-view="picture"] div[data-result-pane],
  div[data-views][data-view="msq"] div[data-picture-pane] {
    display: none;
  }
  div[data-views][data-view="both"] {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24em), 1fr));
    align-items: start;
  }
  div[data-picture-pane],
  div[data-result-pane] {
    min-width: 0;
  }
  /* a page of several: its label over its editor, a gap before the next page */
  div[data-result-pane] ::slotted(section[data-omr-page]) {
    display: block;
    margin-bottom: 2em;
  }
  /* The picture alone is as wide as reads well, in the middle; beside the
     editor, it keeps its place while the score scrolls past */
  div[data-views][data-view="picture"] div[data-picture] {
    max-width: 52em;
    margin: 0 auto;
  }
  div[data-views][data-view="both"] div[data-picture-pane] {
    position: sticky;
    top: 0.5em;
  }
  div[data-picture] {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 16em;
    border: 1px dashed var(--border-color);
    border-radius: calc(var(--border-radius) / 2);
    overflow: hidden;
    background: var(--surface-bg-hovered);
  }
  div[data-picture][data-dragging] {
    border-color: var(--font-color);
  }
  div[data-picture]:focus-visible {
    outline: 2px solid var(--font-color);
    outline-offset: 2px;
  }
  img[data-image] {
    display: block;
    width: 100%;
    height: auto;
  }
  p[data-hint] {
    margin: 0;
    padding: 0 1em;
    color: var(--muted-font-color);
    font-size: 0.9em;
    text-align: center;
  }
  /* The editor, slotted from the light DOM, takes the pane's width and
     scrolls inside it */
  ::slotted(*) {
    min-width: 0;
    max-width: 100%;
  }

  /* While it reads: the view dimmed, and a card in the middle of what is seen
     of it, which stays there while the page scrolls */
  div[data-reading] {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    border-radius: calc(var(--border-radius) / 2);
    background: rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(2px);
  }
  div[data-reading-card] {
    position: sticky;
    top: calc(50vh - 4em);
    margin-top: min(12em, 30%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75em;
    width: min(22em, 80%);
    padding: 1.25em 1.5em;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    background: var(--surface-bg);
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12);
  }
  p[data-reading-message] {
    margin: 0;
    font-size: 0.95em;
    text-align: center;
  }
  progress[data-progress] {
    width: 100%;
  }
`
