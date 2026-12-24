// Shrink-to-fit (docs/SPEC.md section 11): text on chips, tiles and buttons never wraps or overflows. Each `.fit`
// element is shrunk 1 px at a time from its CSS size down to 12 px; past that the CSS ellipsis ends it.

export const FIT_FLOOR = 12;

export function fit(el) {
  el.style.fontSize = "";
  if (el.clientWidth === 0) return; // hidden: fitted when shown
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth && size > FIT_FLOOR) {
    size -= 1;
    el.style.fontSize = `${size}px`;
  }
}

/** @param {ParentNode} root */
export function fitAll(root = document) {
  for (const el of root.querySelectorAll(".fit")) fit(el);
}
