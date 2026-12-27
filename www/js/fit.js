// Shrink-to-fit (docs/SPEC.md section 11): text on chips, tiles and buttons never wraps or overflows. The work is done by the part "fit"
// (www/lib/fit.js): 1 px at a time from the CSS size down to 12 px; past that the CSS ellipsis ends it. In ram the class `.fit` marks the words.
import { fit, fitAll as fitWords } from "../lib/fit.js";
export { fit };

/** On a desktop (app.css, 900 px and up) no words are under 14 px. @param {Document | HTMLElement} root */
export const fitAll = (root = document) => {
  if (!matchMedia("(min-width: 900px)").matches) return fitWords(root, ".fit");
  for (const words of root.querySelectorAll(".fit")) fit(words, 14);
};
