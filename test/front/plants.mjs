// Planted faults: a change of the app that a person could see or feel. `npm run front -- plant` puts each one into the app that the
// test serves (never on the disk) and looks if the record finds it. see: states to look at; feel: cases of behaviour. A case that cannot go on is found too.
const swap = (file) => (from, to) => ({ [file]: (text) => text.replace(from, to) });
const app = swap("js/app.js"), store = swap("js/store.js"), rules = swap("js/rules.js"), page = swap("index.html"), css = swap("css/app.css"), token = swap("css/tokens.css"), fit = swap("lib/fit.js"), hold = swap("lib/long-press.js"), tick = swap("lib/tick-row.js"), older = swap("lib/grouped-list.js"), list = swap("lib/edit-list.js"), dom = swap("js/dom.js"), engine = swap("engines/storage.js");
const more = (rule) => ({ "css/app.css": (text) => `${text}\n${rule}\n` });
export const PLANTS = [
  // ---- the look ----
  { name: "one hue, one step", files: rules("#FF8F80", "#FF8F81"), see: ["p390 plan-weekend", "p390 settings"] },
  { name: "the lines are 1 px", files: token("--line-width: 2px", "--line-width: 1px"), see: ["p390 home"] },
  { name: "a ticked item is a little lighter", files: token("--done: .5;", "--done: .49;"), see: ["p390 ticked"] },
  { name: "a sheet has a dark mode", files: more("@media (prefers-color-scheme: dark) { .sheet { background: #0b0b0b; } }"), see: ["dark settings"] },
  { name: "the ring of the keys is gone", files: css("button:focus-visible, a.textbtn:focus-visible, .field:focus-visible { outline:", "button:focus-visible, a.textbtn:focus-visible, .field:focus-visible { outline: 0; x:"), see: ["p390 ring-item"] },
  { name: "words are not made smaller to fit", files: fit("size -= 1}", "size -= 40}"), see: ["p390 home"] },
  { name: "a tile under a mouse changes", files: more("@media (hover: hover) { .tile-main:hover { opacity: .9; } }"), see: ["desk over-tile"] },
  { name: "the toast lies over the button for a note", files: app("$(\"views\").style.paddingBottom = box.hidden ? \"\" : `${box.offsetHeight}px`;", ""), see: ["p390 deleted"] },
  // ---- what a screen reader is told ----
  { name: "a button loses its name", files: page('id="today-prev" aria-label="Earlier day"', 'id="today-prev"'), see: ["p390 home"] },
  { name: "a sheet is no dialog", files: page('id="slot" data-part="sheet"', 'id="slot" data-part="sheet" role="group"'), feel: ["names: Plan"] },
  // ---- what a person does ----
  { name: "a hold takes 700 ms", files: rules("LONG_PRESS_MS = 500", "LONG_PRESS_MS = 700"), feel: ["today: hold"] },
  { name: "a hold ticks the item too", files: hold("e.preventDefault(); e.stopImmediatePropagation(); ", ""), feel: ["today: hold"] },
  { name: "the undo goes away after 5 s", files: rules("UNDO_MS = 6000", "UNDO_MS = 5000"), feel: ["today: delete"] },
  { name: "an undo brings the day back, and not the note", files: store('if (r.taskId) await w.del("tasks", r.taskId);', 'if (r.taskId) tx.objectStore("tasks").delete(r.taskId);'), feel: ["today: delete"] },
  { name: "an undo brings nothing back to a day that has changed since", files: store("itemBack(cur, c.before, c.after)", "{ day: null }"), feel: ["today: an undo after"] },
  { name: "words are lost when the app is put away", files: app('if (document.visibilityState === "hidden") putBack(); else {', 'if (document.visibilityState !== "hidden") {'), feel: ["plan: what is typed"] },
  { name: "Escape closes the wrong sheet first", files: app('if (!$("confirm").hidden) $("confirm").hidden = true;\n    else if', "if"), feel: ["settings: a category, deleted"] },
  { name: "a sheet lets Tab go to the page under it", files: { ...app("sheet.showModal();\n  open.push(sheet);", "sheet.show();\n  open.push(sheet);") }, feel: ["keys: Tab over Plan"] },
  { name: "a row is made new each time", files: dom("if (was) take(was, kid); return was ?? kid;", "was?.remove(); return kid;"), feel: ["plan: type", "settings: the baseline"] },
  { name: "a tick that the disk refuses stays", files: tick("if (kept || isOn(el) !== on", "if (true || isOn(el) !== on"), feel: ["full:"] },
  { name: "the focus is lost at +N older", files: older("if (go) lead(); else if (isControlled(el))", "if (go) lead(); else if (false)"), feel: ["plan: look in parked"] },
  { name: "a row moves two places", files: list("move(part, rowOf(button), el === 'up' ? -1 : 1)", "move(part, rowOf(button), el === 'up' ? -2 : 1)"), feel: ["settings: the baseline"] },
  { name: "a restore asks nothing", files: app('if (!window.confirm("Replace everything on this phone?"))', "if (false)"), feel: ["settings: the backup"] },
  { name: "midnight comes a minute late", files: app("msToMidnight(new Date()) + 50", "msToMidnight(new Date()) + 60050"), feel: ["today: midnight comes"] },
  { name: "the note to the network names a day more", files: app("filer = makeFiler({", "filer = makeFiler({ now: () => new Date(Date.now() + 864e5),"), feel: ["capture: filed"] },
  { name: "the last write of the engine is not waited for, and fails in silence", files: engine("    await end; ", "    end.catch(() => {}); "), feel: ["full:"] },
  { name: "a file of the app is not in the page's folder", files: store('from "../engines/storage.js"', 'from "../engines/gone.js"'), see: ["p390 home"] },
];
