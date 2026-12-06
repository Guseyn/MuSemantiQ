/**
 * The text view: a transparent <textarea> layered exactly on top of a
 * highlighted div, with a line-number gutter to the left.
 *
 * The textarea's own glyphs are invisible (`color: transparent`) and only its
 * caret and selection show; what you read is the highlight layer underneath.
 * That only works while both layers agree on font, font-size, line-height and
 * white-space, so those four are set from the same custom properties.
 *
 * Structure is addressed by data-attribute; only genuinely stateful bits use a
 * class (.current, .selected, .with-visible-text).
 */
export default /*css*/`
  div[data-text-container] {
    position: relative;
    /* Makes this a stacking context, so the textarea's z-index stays local.
       Without it the textarea ties with div[data-utils] at z-index 1, wins on
       tree order, and swallows every click meant for the toolbar buttons. */
    z-index: 0;
    display: block;
    box-sizing: border-box;
    height: var(--editor-height, 270px);
    /* Fallback only: the element pins this to the score's width on first show. */
    min-width: 24em;
    max-width: 100%;
    overflow: hidden;
    background: var(--surface-bg);
    border-top-left-radius: var(--border-radius);
    border-top-right-radius: var(--border-radius);
  }

  /*
  The settings, which stand in for the score while they are open. Sized like the
  text view so the element does not change shape when you switch to them.
  */
  div[data-settings-container] {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 1.15em;
    /* The score decides how tall the element is; the settings live inside that
       rather than setting a height of their own, so switching views does not
       make the page jump. */
    height: 100%;
    min-width: 24em;
    max-width: 100%;
    overflow: auto;
    padding: 1.4em;
    background: var(--surface-bg);
    color: var(--font-color);
    font-family: sans-serif;
    font-size: 1em;
    line-height: 1.4;
    border-top-left-radius: var(--border-radius);
    border-top-right-radius: var(--border-radius);
  }
  /*
  A switch and a swatch both read as one line — the control, then what it does.
  Only what you type into is a field, with its name above and room for the
  control below.
  */
  div[data-settings-container] label {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0.45em;
    cursor: pointer;
  }
  div[data-settings-container] label:has(input[type="checkbox"]),
  div[data-settings-container] label:has(input[type="color"]),
  div[data-settings-container] label:has(input[type="number"]) {
    flex-direction: row;
    align-items: center;
    gap: 0.7em;
  }
  div[data-settings-container] input[type="checkbox"] {
    flex: none;
    width: 1.5em;
    height: 1.5em;
    /* A swatch is the wider of the two controls, and the difference is made up
       here so the words after them start at the same place. */
    margin: 0 0.45em 0 0;
    accent-color: #111;
    cursor: pointer;
  }
  div[data-settings-container] input[type="text"] {
    width: 100%;
    box-sizing: border-box;
    padding: 0.55em 0.7em;
    font: inherit;
    color: inherit;
    background: var(--surface-bg);
    border: 1px solid var(--border-color);
    border-radius: 0.4em;
  }
  div[data-settings-container] input[type="number"] {
    flex: none;
    width: 4.5em;
    box-sizing: border-box;
    padding: 0.45em 0.6em;
    font: inherit;
    color: inherit;
    background: var(--surface-bg);
    border: 1px solid var(--border-color);
    border-radius: 0.4em;
  }
  /*
  A colour is a swatch rather than a field, so it is drawn as one: a circle of
  the colour itself. The browser paints the value inside a chrome of its own,
  which is what the inner rules strip back.
  */
  div[data-settings-container] input[type="color"] {
    -webkit-appearance: none;
    appearance: none;
    flex: none;
    width: 1.6em;
    height: 1.6em;
    padding: 0;
    border: 1px solid var(--border-color);
    border-radius: 50%;
    background: none;
    cursor: pointer;
    overflow: hidden;
  }
  div[data-settings-container] input[type="color"]::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  div[data-settings-container] input[type="color"]::-webkit-color-swatch {
    border: none;
    border-radius: 50%;
  }
  div[data-settings-container] input[type="color"]::-moz-color-swatch {
    border: none;
    border-radius: 50%;
  }

  div[data-line-numbers],
  div[data-highlights],
  textarea[data-msq-input] {
    position: absolute;
    top: 0.75em;
    height: calc(100% - 1.5em);
    margin: 0;
    padding: 0;
    border: none;
    font-family: var(--editor-font-family);
    font-size: var(--editor-font-size);
    line-height: var(--editor-line-height);
    white-space: pre;
    scrollbar-width: none;
  }
  div[data-line-numbers]::-webkit-scrollbar,
  div[data-highlights]::-webkit-scrollbar,
  textarea[data-msq-input]::-webkit-scrollbar {
    display: none;
  }

  div[data-line-numbers] {
    left: 0.75em;
    overflow: hidden;
    text-align: right;
    box-sizing: border-box;
    user-select: none;
    color: var(--muted-font-color);
  }
  /* The spans are joined with newlines and the column is white-space: pre, so
     the newline is the line break. Making these blocks would double it. */
  div[data-line-numbers] span[data-line-number] {
    text-align: right;
  }
  div[data-line-numbers] span[data-line-number].current {
    color: #ff7f50;
    font-weight: bold;
  }

  div[data-highlights] {
    z-index: 0;
    overflow: hidden;
    color: var(--editor-font-color);
    background: transparent;
    cursor: text;
  }
  div[data-highlights-text] {
    white-space: pre;
    width: max-content;
  }

  textarea[data-msq-input] {
    z-index: 1;
    overflow: auto;
    outline: none;
    resize: none;
    background: transparent;
    color: transparent;
    caret-color: var(--editor-font-color);
    cursor: text;
    font-weight: normal;
  }
  /* Empty textarea: give the text back its colour so the placeholder shows. */
  textarea[data-msq-input].with-visible-text {
    color: var(--editor-font-color);
  }
  textarea[data-msq-input]::selection {
    background: rgba(245, 205, 121, 0.7);
    color: transparent;
  }

  /* Against the viewport, at the top of the shadow root: the editor box hides
     its overflow, and a list placed inside it is cut off. The height is set
     from the room it actually has when it opens. */
  div[data-autocomplete] {
    position: fixed;
    /*
    What the UA gives a popover, taken back.

    A popover arrives with inset: 0, margin: auto, border: solid and
    padding: 0.25em. The insets and the auto margin would centre the list in the
    viewport and ignore the left/top measured from the caret, and the border and
    padding are not the shape this list has. Only left and top are set from
    script, so inset has to be cleared here rather than there.
    */
    inset: auto;
    margin: 0;
    border: none;
    padding: 0;
    z-index: 100;
    font-family: var(--editor-font-family);
    font-size: var(--editor-font-size);
    background: var(--surface-bg);
    min-width: 260px;
    width: fit-content;
    max-width: min(520px, 90vw);
    max-height: 300px;
    overflow: auto;
    border-radius: 5px;
    scrollbar-width: none;
    box-shadow: rgba(9, 30, 66, 0.45) 0 1px 1px, rgba(9, 30, 66, 0.25) 0 0 1px 1px;
    /*
    A click that is not on an option belongs to the text: the list is drawn over
    it, and swallowing the click would mean not being able to put the caret where
    the list happens to sit. Only the options take clicks.
    */
    pointer-events: none;
  }
  div[data-autocomplete][hidden] {
    display: none;
  }
  div[data-autocomplete] div[data-option] {
    line-height: 30px;
    /* 10px here is load-bearing: the popup's left offset is computed against it. */
    padding-right: 10px;
    padding-left: 10px;
    width: 100%;
    white-space: nowrap;
    cursor: pointer;
    box-sizing: border-box;
    pointer-events: auto;
  }
  div[data-autocomplete] div[data-option].selected {
    background: #faf0e6;
    color: var(--editor-font-color);
  }
  div[data-autocomplete] mark {
    background: transparent;
    color: #eb8100;
  }

  @keyframes msq-fading-message {
    0% { opacity: 0.8; }
    100% { opacity: 0; }
  }
  /* Centred on div[data-inner-wrapper], which is the only positioned ancestor.
     The wrapper is overflow:hidden, so it must not outgrow it. */
  div[data-hint] {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: min(300px, calc(100% - 2em));
    box-sizing: border-box;
    padding: 10px;
    border-radius: 6px;
    background: #323232;
    color: #fff;
    font-family: sans-serif;
    font-size: 0.8125em;
    text-align: center;
    z-index: 1000;
    animation: msq-fading-message 2.5s ease 2.5s forwards;
  }

  /* Cmd/Ctrl-hover cross-navigation between editor words and SVG glyphs. */
  div[data-highlights] span[ref-id]:hover {
    cursor: pointer;
  }
  @keyframes msq-hide-ref-span-background {
    0% { background: color-mix(in srgb, var(--navigation-highlight-color) 70%, transparent); }
    100% { background: transparent; }
  }
  .ref-span-background {
    background: color-mix(in srgb, var(--navigation-highlight-color) 70%, transparent);
    animation: msq-hide-ref-span-background 2s ease 0.8s forwards;
  }
  @keyframes msq-hide-rect-ref-hover {
    0% { opacity: 0.8; }
    100% { opacity: 0; }
  }
  /* Set here rather than as a fill attribute, so the rect can pick up the
     custom property; a CSS declaration also outranks a presentation attribute. */
  .ref-rect-hover,
  .ref-rect-hover-no-animated,
  .ref-rect-hover-not-visible {
    fill: var(--navigation-highlight-color);
  }
  .ref-rect-hover {
    opacity: 0.8;
    animation: msq-hide-rect-ref-hover 3s forwards;
  }
  .ref-rect-hover-no-animated {
    opacity: 0.8;
    cursor: pointer;
  }
  .ref-rect-hover-not-visible {
    opacity: 0;
  }
  /* The reading of a picture (data-omr-models). While it runs, the score is
     dimmed and a card in the middle of it says how far along it is; after, a
     bar across the top says what it read or why it could not, until closed. */
  div[data-omr-status] {
    position: absolute;
    z-index: 2;
    font-family: sans-serif;
    color: var(--font-color);
  }
  /* Near the top rather than in the middle: the score can be taller than the
     window, and the wrapper clips, so the card can't follow the page down; the
     top is where the button that started it is. */
  div[data-omr-status][data-state="reading"] {
    inset: 0;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: clamp(2em, 12%, 8em);
    background: rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(2px);
  }
  div[data-omr-status][data-state="done"] {
    top: 0.4em;
    left: 0.4em;
    right: 0.4em;
  }
  div[data-omr-card] {
    display: flex;
    align-items: center;
    gap: 0.4em 0.75em;
    border: 1px solid var(--border-color);
    background: var(--surface-bg);
    font-size: 0.85em;
  }
  div[data-omr-status][data-state="reading"] div[data-omr-card] {
    flex-direction: column;
    width: min(22em, 80%);
    padding: 1.25em 1.5em;
    border-radius: var(--border-radius);
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12);
    font-size: 0.95em;
    text-align: center;
  }
  div[data-omr-status][data-state="done"] div[data-omr-card] {
    flex-wrap: wrap;
    padding: 0.5em 0.75em;
    border-radius: calc(var(--border-radius) / 2);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }
  div[data-omr-status][data-state="done"] span[data-omr-message] {
    flex: 1 1 12em;
  }
  div[data-omr-status] progress {
    width: 100%;
  }
  div[data-omr-status] button {
    font: inherit;
    padding: 0.3em 0.9em;
    border: 1px solid var(--border-color);
    border-radius: 2em;
    background: var(--surface-bg);
    color: var(--font-color);
    cursor: pointer;
  }
  div[data-omr-status] button:hover {
    background: var(--surface-bg-hovered);
  }
  div[data-omr-status] button:focus-visible {
    outline: 2px solid var(--font-color);
    outline-offset: 2px;
  }
`
