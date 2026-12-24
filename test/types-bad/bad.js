// Three faults on purpose, for test/types.test.js. No page loads this file.
import { addDays, localDateKey } from "../../www/js/rules.js";

localDateKey().nxt();
addDays("2026-12-07", 1, 2, 3);
document.querySelector("p").vibrate(5);
