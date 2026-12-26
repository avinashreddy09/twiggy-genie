// Run once from the repo root: node apply-cart-fix.mjs
import { readFileSync, writeFileSync } from "node:fs";
const files = ["components/cart/CartPanel.tsx", "components/cart/OrderPreviewModal.tsx"];
const oldImport = /^import \{\s*dishes\s*\} from "@\/lib\/mock";\r?\n/m;
const oldLines = /^([ \t]*)const lines = dishes\.filter\(\(d\) => cart\[d\.id\]\);/m;
const out = [];
for (const file of files) {
  let s = readFileSync(file, "utf8");
  if (s.includes("dishesById")) { console.log(`${file}: already fixed`); continue; }
  if (!oldImport.test(s) || !oldLines.test(s) || !/import \{[^}]*\buseChat\b/.test(s))
    throw new Error(`${file} does not look as expected. Nothing was changed; paste the file.`);
  const eol = s.includes("\r\n") ? "\r\n" : "\n";
  s = s.replace(oldImport, "").replace(oldLines, (_, pad) =>
    `${pad}const { dishesById } = useChat();${eol}${pad}const lines = Object.keys(cart).map((id) => dishesById[id]).filter(Boolean);`);
  if (/\bdishes\b\s*[.\[]/.test(s)) throw new Error(`${file} uses the mock list elsewhere. Nothing was changed; paste the file.`);
  out.push([file, s]);
}
for (const [file, s] of out) { writeFileSync(file, s); console.log(`${file}: fixed`); }
