// Shrink-to-fit (docs/SPEC.md section 11): text on chips, tiles and buttons never wraps or overflows. The work is done by the part "fit"
// (www/parts/fit.js): 1 px at a time from the CSS size down to 12 px; past that the CSS ellipsis ends it. In ram the class `.fit` marks the words.
import { fitAll as fitWords } from "../parts/fit.js";
export { fit } from "../parts/fit.js";

/** @param {Document | HTMLElement} root */
export const fitAll = (root = document) => fitWords(root, ".fit");
