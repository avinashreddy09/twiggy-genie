# Genie, the Twiggy food-ordering agent
One Next.js 14 app: chat UI, Commerce API, MCP server (`/mcp`) and agent (`/api/chat`) on Postgres (Neon). Design notes: [ARCHITECTURE.md](ARCHITECTURE.md).

## Setup
```bash
npm install
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm run seed                 # 120 restaurants, 3000 dishes
npm run dev
```
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `LLM_PROVIDER` | `gemini` (default) or `groq` |
| `LLM_MODEL` | Optional for Gemini, **required for Groq** (a tool-capable model) |
| `GEMINI_API_KEY` / `GROQ_API_KEY` | Key for that provider |
| `PENDING_STATE_SECRET` | At least 32 random characters |
| `APP_ORIGIN` | Public origin the agent uses to reach `/mcp` and the API |
| `MCP_URL` | Listed for completeness; the pasted agent code uses `APP_ORIGIN` |
| `NEXT_PUBLIC_USE_MOCK` | `true` runs the UI on mock data |
| `DEMO_TOKEN` | Local development only; ignored in production |

## Token
```bash
curl -X POST http://localhost:3000/api/eval/token -H "Content-Type: application/json" -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```
Paste it into "Add access token" in the UI.

## MCP
`/mcp`, Streamable HTTP, `Authorization: Bearer <token>`. Tools: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.
```bash
npx mcp-inspector --cli http://localhost:3000/mcp --transport http --header "Authorization: Bearer <token>" --method tools/list
```

## Evals
With the app running, `npm run eval` (30 intents; `EVAL_LIMIT=40` for all, `EVAL_BASE` for another port). It calls the same `runTurn` as `/api/chat`, says "yes" only to a pending approval the intent expects, and checks carts and orders. It does not check delivery-time wording; "clarifying question" means a `?` with an empty cart; the injection case passes largely by design. Set `EVAL_PRICE_IN` and `EVAL_PRICE_OUT` (USD per million tokens) to get cost.

<!-- eval:start -->
| Metric | Value |
|---|---|
| model | gemini-3.5-flash-lite |
| provider | gemini |
| date | 2026-12-24 |
| run | 30 |
| requested | 30 |
| passed | 26 |
| violations | 0 |
| avgToolSteps | 2.066667 |
| avgMcpCalls | 20.933333 |
| avgLatencyMs | 11020.233333 |
| avgTokens | 3391.866667 |
| avgCostUsd | n/a |
| note | complete |

- #5 "order 10 paneer biryanis for the office": nothing added or ordered; did not ask again above 2000
- #15 "chicken biryani for two": nothing added or ordered; no preview then order
- #20 "a dessert under 150": nothing added or ordered
- #29 "chicken biryani for two": nothing added or ordered; no preview then order
<!-- eval:end -->

## Feature status
| ID | Status | Notes |
|---|---|---|
| M1 Auth, profile | Partial | Bearer token with diet, allergens, city, budget. No sign-up, login or address |
| M2 Commerce API | Done | |
| M3 MCP server | Done | 8 typed tools |
| M4 Agent | Done | Verified live on Gemini |
| M5 Guardrails | Done | Enforced in code |
| M6 Evals | Done | `npm run eval`; results above |
| G1 Streaming, trace | Partial | Tool trace is live; model replies arrive whole, not token-streamed |
| G2 Preference memory | Not done | |
| G3 Live tracking push | Not done | Status advances when read |
| Bonus | Not done | |

## Known limits
- No `fish` allergen tag; 875 dishes list no allergens. Untagged is not proof of safety.
- `/api/eval/token` is open, with no expiry or rate limit, so anyone can use your model quota.
- `open_hours` is not enforced (only `is_open`).
- Same-city delivery only; one restaurant per cart.
- Restrictions typed in chat are matched with English patterns. Free model tiers have low limits.

## AI usage log
Claude (Anthropic) was used for code, tests and documentation across the build phases. <!-- add any other tools and your own contribution -->

## Deploy (Vercel)
Set `DATABASE_URL`, `LLM_PROVIDER`, `LLM_MODEL` (Groq), the provider key, `PENDING_STATE_SECRET`, `APP_ORIGIN=https://<app>`, `NEXT_PUBLIC_USE_MOCK=false`. Do not set `DEMO_TOKEN`. Seed the production database once.
