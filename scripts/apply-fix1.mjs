// Run once from the project root. Prompt and search changes only; the gate is not touched.
import { readFileSync, writeFileSync } from "node:fs";
const out = {};
const edit = (file, find, make) => {
  const s = out[file] ?? readFileSync(file, "utf8");
  if (!(typeof find === "string" ? s.includes(find) : find.test(s))) throw new Error(`Anchor not found in ${file}: ${find}. Nothing was changed.`);
  out[file] = s.replace(find, make);
};
const loop = "lib/agent/loop.ts";
edit(loop, "When the user names a food, call find_dish once, then add_to_cart the first match. Do not search other foods or cuisines instead.", () =>
  `When the user names a food or a kind of food, call find_dish once with short words ("chicken biryani", "dessert", "chinese", "jain", "spicy veg"), then add_to_cart the first match and call preview_order. Never stop after a search: either add a match or say plainly that none is available. Do not add a different food from the one named. If the request names no food, diet, taste or cuisine ("something nice"), or refers to a dish when the cart is empty ("make it two"), ask one question instead.`);
edit(loop, 'const max = typeof args.maxPrice === "number" ? args.maxPrice : t.profile.budget;', () =>
  `// A price cap counts only if the user typed that number; the model sometimes invents one.
        const typed = [...t.history.filter((m) => m.role === "user").map((m) => m.content), t.message].join(" ").replace(/(\\d),(?=\\d)/g, "$1");
        const max = typeof args.maxPrice === "number" && new RegExp(\`\\\\b\${Number(args.maxPrice)}\\\\b\`).test(typed) ? args.maxPrice : t.profile.budget;`);
edit(loop, "let best: any;", (m) => `${m}\n  let empties = 0;`);
// The first occurrence of this line is the find_dish branch.
edit(loop, "answer(r.ok ? r.data : { error: r.error });", () =>
  `const none = r.ok && !r.data.matches.length && ++empties >= 2;
        answer(!r.ok ? { error: r.error } : none ? { ...r.data, instruction: "Do not search again. Say what is unavailable and ask the user." } : r.data);`);
edit("lib/agent/tools.ts", "Find a dish by name across all restaurants", "Find a dish by name or kind (biryani, dessert, chinese, jain, spicy veg) across all restaurants");
edit("README.md", /\| M6[^\n]*/, "| M6 Evals | Done | `npm run eval`; results above |");
edit("ARCHITECTURE.md", /## A failure and fix[\s\S]*$/, () => `## A real eval failure and fix
Intent 5 ("order 10 paneer biryanis for the office"): the model passed \`maxPrice: 40\` to \`find_dish\`, so nothing matched and the above-₹2000 approval was never reached. The code now applies a price cap only if the user typed that number. The intent can still fail: the dataset has no paneer biryani in Pune, and the agent does not substitute another dish.
`);
for (const [f, s] of Object.entries(out)) { writeFileSync(f, s); console.log("updated", f); }
