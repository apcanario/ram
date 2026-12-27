// S6: writes www/privacy.html, the privacy policy page that GitHub Pages serves (pages.yml publishes www/ as it is), from
// kit/play/privacy-policy.md, the one source. `npm run check` (test/kit.test.js) fails if the page is not what this
// script writes from the current Markdown, so the two cannot drift. A small converter for the Markdown that file uses:
// # and ## headings, paragraphs, "- " and "1. " lists, **bold**, `code`, and bare https links. No dependencies.
// Run: node tools/make_privacy.js
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const SOURCE = `${ROOT}kit/play/privacy-policy.md`;
export const PAGE = `${ROOT}www/privacy.html`;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(text) {
  const parts = text.split(/(`[^`]+`)/);
  return parts.map((p) => {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return `<code>${esc(p.slice(1, -1))}</code>`;
    return esc(p)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/https:\/\/[^\s<]+[^\s<.,;:)]/g, (u) => `<a href="${u}">${u}</a>`);
  }).join("");
}

export function render(md) {
  const out = [];
  let list = null;
  let para = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  let title = "ram";
  for (const line of md.split("\n")) {
    let m;
    if ((m = line.match(/^(#{1,2}) (.*)$/))) {
      flushPara(); closeList();
      const n = m[1].length;
      if (n === 1) title = m[2];
      out.push(`<h${n}>${inline(m[2])}</h${n}>`);
    } else if ((m = line.match(/^(- |\d+\. )(.*)$/))) {
      flushPara();
      const kind = m[1] === "- " ? "ul" : "ol";
      if (list !== kind) { closeList(); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inline(m[2])}</li>`);
    } else if (line.trim() === "") {
      flushPara(); closeList();
    } else {
      closeList();
      para.push(line.trim());
    }
  }
  flushPara(); closeList();
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#F1E9DA">
<meta name="tdm-reservation" content="1">
<title>${esc(title)}</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/app.css">
</head>
<body>
<!-- Written by tools/make_privacy.js from kit/play/privacy-policy.md. Do not edit by hand. -->
<main class="doc">
${out.join("\n")}
</main>
</body>
</html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(PAGE, render(readFileSync(SOURCE, "utf8")));
  console.log(PAGE);
}
