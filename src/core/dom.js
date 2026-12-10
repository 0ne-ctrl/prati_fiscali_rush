// Small DOM helpers for the menus (the game itself is drawn on the canvas).

/** The element with this id. */
export const $ = (id) => document.getElementById(id);

/** A new element with an optional class and text. */
export function makeEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Hides the screens or elements with these ids. */
export const hide = (...ids) => ids.forEach((id) => ($(id).hidden = true));

/** Moves the keyboard focus to the element with this id, without scrolling to it. */
export const focusOn = (id) => $(id).focus({ preventScroll: true });

/** A button for one option of a choice: pressed-looking (and announced as pressed) when `on`; `cls` adds classes. */
export function choiceButton(text, on, onClick, cls = "") {
  const b = makeEl("button", "zbtn" + (on ? " sel" : "") + cls, text);
  b.setAttribute("aria-pressed", String(on));
  b.addEventListener("click", onClick);
  return b;
}
