// Run once from the repo root: node apply-chips.mjs
import { readFileSync, writeFileSync } from "node:fs";
const file = "components/empty/SuggestionChips.tsx";
const chips = ["Hinglish: mujhe ek spicy dosa chahiye", "Tanglish: oru spicy dosai venum"];
const s = readFileSync(file, "utf8");
const str = `(?:"[^"\\n]*"|'[^'\\n]*')`;
const list = new RegExp(`(const \\w+(?:\\s*:\\s*string\\[\\])?\\s*=\\s*\\[\\s*${str}(?:\\s*,\\s*${str})*)(\\s*,?\\s*\\])`);
if (s.includes(chips[0])) console.log("Chips already added");
else if (!list.test(s)) throw new Error(`${file} has no plain list of strings. Nothing was changed; paste the file.`);
else { writeFileSync(file, s.replace(list, (_, head, tail) => `${head}, ${chips.map((c) => JSON.stringify(c)).join(", ")}${tail}`)); console.log("Added 2 chips"); }
