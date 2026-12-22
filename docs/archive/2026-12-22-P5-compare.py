# Step P5: every row of the old docs/BACKLOG.md is in exactly one item file, word for word. Run from the repo root.
import pathlib, re
old = pathlib.Path("docs/archive/2026-12-22-backlog-pre-board.md").read_text(encoding="utf-8")
sec = dict(p.split("\n", 1) for p in re.split(r"^## ", old, flags=re.M)[1:])
rows = [b.strip("\n") for b in re.split(r"^(?=### )", sec["Done"], flags=re.M) if b.startswith("### ")]
rows += [l for s in ("For Pedro", "Ideas") for l in sec[s].split("\n") if l.startswith("- ")]
items = {p.name: p.read_text(encoding="utf-8") for p in pathlib.Path("backlog").glob("*.md")}
bad = [(r[:60], h) for r in rows if len(h := [n for n, t in items.items() if r in t]) != 1]
used = {n for r in rows for n, t in items.items() if r in t}
print(f"rows before: {len(rows)}  item files after: {len(items)}  files holding a row: {len(used)}  rows not in exactly one file: {len(bad)}")
# every other non-blank, non-heading line of the old file is in an item file or in docs/PROCESS.md
rest = "\n".join(items.values()) + pathlib.Path("docs/PROCESS.md").read_text(encoding="utf-8")
inrows = {l for r in rows for l in r.split("\n")}
lost = [l for l in old.split("\n") if l.strip() and not l.startswith("#") and l not in inrows and l not in rest
        and l.removeprefix("(") .removesuffix(")") not in rest]
print(f"prose lines lost: {len(lost)}", lost)
raise SystemExit(1 if bad or lost or len(rows) != len(items) else 0)
