/**
 * msq-omr: the picture and its buttons on one side, the editor with the MSQ
 * read from it on the other, side by side where there is room for both and
 * one above the other where there isn't.
 */
export default /*css*/`
  div[data-inner-wrapper][data-omr] {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22em), 1fr));
    gap: 1em;
    width: 100%;
    padding: 1em;
    color: var(--font-color);
    font-family: sans-serif;
  }
  div[data-picture-panel],
  div[data-result] {
    display: flex;
    flex-direction: column;
    gap: 0.75em;
    min-width: 0;
  }
  div[data-controls] {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5em;
  }
  div[data-controls] button,
  div[data-controls] label[data-button] {
    font: inherit;
    font-size: 0.9em;
    padding: 0.45em 1em;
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
  div[data-controls] button[hidden] {
    display: none;
  }
  div[data-controls] button:not(:disabled):hover,
  div[data-controls] label[data-button]:hover {
    background: var(--surface-bg-hovered);
    color: var(--font-color);
  }
  div[data-controls] button:focus-visible,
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
  div[data-picture] {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 12em;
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
  img[data-image][hidden],
  p[hidden] {
    display: none;
  }
  p[data-hint],
  p[data-result-hint],
  p[data-message] {
    margin: 0;
    padding: 0 1em;
    color: var(--muted-font-color);
    font-size: 0.9em;
    text-align: center;
  }
  p[data-message] {
    padding: 0;
    text-align: left;
  }
  p[data-result-hint] {
    margin: auto 0;
  }
  div[data-status] {
    display: flex;
    flex-direction: column;
    gap: 0.4em;
  }
  progress[data-progress] {
    width: 100%;
  }
  progress[data-progress][hidden] {
    display: none;
  }
  /* The editor, slotted from the light DOM, takes the column's width and
     scrolls inside it */
  ::slotted(*) {
    min-width: 0;
    max-width: 100%;
  }
`
