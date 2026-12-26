// Run once from the project root. Writes nothing unless every anchor is found.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const out = {};
const edit = (file, find, make) => {
  const s = out[file] ?? readFileSync(file, "utf8");
  if (!find.test(s)) throw new Error(`Anchor not found in ${file}. Nothing was changed; paste that file back.`);
  out[file] = s.replace(find, make);
};
const has = (f, t) => readFileSync(f, "utf8").includes(t);
if (!has("lib/adapter.ts", "authedFetch")) {
  edit("lib/adapter.ts", /\bfetch\(\s*(["'`])\/api\/chat\1/, 'authedFetch("/api/chat"');
  out["lib/adapter.ts"] += `
// Sends the token saved by TokenBox, if there is one.
function authedFetch(url: string, init: RequestInit) {
  const headers = new Headers(init.headers);
  try { const t = localStorage.getItem("twiggy_token"); if (t) headers.set("authorization", \`Bearer \${t}\`); } catch {}
  return fetch(url, { ...init, headers });
}
`;
}
if (!has("hooks/useChat.tsx", "TokenBox")) {
  edit("hooks/useChat.tsx", /\{children\}<\/MotionConfig>/, "{children}<TokenBox /></MotionConfig>");
  edit("hooks/useChat.tsx", /import \{ dishes \} from "@\/lib\/mock";/, (m) => `${m}\nimport TokenBox from "@/components/chat/TokenBox";`);
}
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
pkg.scripts.eval = "tsx --env-file=.env.local scripts/eval.ts";
out["package.json"] = JSON.stringify(pkg, null, 2) + "\n";
const ignore = existsSync(".gitignore") ? readFileSync(".gitignore", "utf8") : "";
const missing = ["node_modules/", ".next/", ".env", ".env*.local"].filter((l) => !ignore.split(/\r?\n/).includes(l));
if (missing.length) out[".gitignore"] = `${ignore}\n${missing.join("\n")}\n`;
for (const [f, s] of Object.entries(out)) { writeFileSync(f, s); console.log("updated", f); }
