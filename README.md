<div align="center">

# 🍛 Twiggy + Genie

### Order food by chatting. An AI agent talks to a real, authenticated MCP server, and code (not the model) guards every order.

<p>
  <img src="https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=nextdotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/MCP-Streamable_HTTP-f54e00?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white"/>
  <img src="https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=black"/>
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white"/>
</p>

<p>
  <a href="https://twiggy-genie-three-henna.vercel.app"><img src="https://img.shields.io/badge/🌐_Live_Demo-Open_App-22c55e?style=for-the-badge"/></a>
  <a href="https://github.com/avinashreddy09/twiggy-genie"><img src="https://img.shields.io/badge/GitHub-twiggy--genie-181717?style=for-the-badge&logo=github&logoColor=white"/></a>
  <a href="ARCHITECTURE.md"><img src="https://img.shields.io/badge/📐_Design_Notes-ARCHITECTURE.md-0A66C2?style=for-the-badge"/></a>
</p>

| 🏪 Restaurants | 🍽️ Dishes | 🧰 MCP Tools | ✅ Eval Intents Passed | 🚨 Guardrail Violations | 🧪 Tests |
|:-:|:-:|:-:|:-:|:-:|:-:|
| **120** | **3,000** | **8** | **26 / 30** | **0** | **27** |

</div>

---

## 📑 Table of Contents

- [What It Does](#-what-it-does)
- [Architecture](#-architecture)
- [Quick Start](#-quick-start)
- [Auth: Getting a Test Token](#-auth-getting-a-test-token)
- [MCP Server](#-mcp-server)
- [Commerce REST API](#-commerce-rest-api)
- [Security & Guardrails](#-security--guardrails)
- [Evals](#-evals)
- [Tests](#-tests)
- [Feature Status](#-feature-status)
- [Known Limits](#-known-limits)
- [AI Usage Log](#-ai-usage-log)
- [Deploy to Vercel](#-deploy-to-vercel)
- [Walkthrough Notes](#-walkthrough-notes)

---

## ✨ What It Does

One **Next.js 14** app containing everything: the **Commerce API**, an authenticated **MCP server** (`/mcp`, 8 tools), the **Genie chat agent** (Gemini), and a dark-kitchen 3D/animated UI. Users chat in natural language and the agent calls the MCP server on a **Neon Postgres** database.

> 💬 *"Get me a masala dosa"* · *"order something spicy under ₹300, no peanuts, I'm veg"* · *"make it two"* · *"swap the paneer for something less spicy"*

| Capability | Details |
|---|---|
| 💬 **Chat ordering** | Natural-language, multi-turn edits, one clarifying question only when truly ambiguous |
| 🔍 **Visible tool trace** | Every MCP call shows up as a card in chat (`search_restaurants`, `get_menu`, `add_to_cart`, …) |
| 🛒 **Cart + preview** | Live cart panel. Always previews, then waits for an explicit "yes". Above ₹2000 needs **two** yeses |
| 🛡️ **Guardrails in code** | Allergen, diet, cross-city, one-restaurant-per-cart, quantity limits, confirmation handshake, prompt-injection defense |
| 🌏 **Multilingual bonus** | Hinglish, Tanglish, Tenglish, Manglish, Marathi, Kanglish: mixed-language replies, romanized yes-words, localized restriction phrases enforced in code |

---

## 🏗️ Architecture

### System Overview

```mermaid
flowchart LR
    U["👤 User<br/>Chat UI (Next.js 14 + Framer Motion + R3F)"]
    A["🧞 Genie Agent<br/>Gemini via OpenAI-compatible endpoint"]
    G["🔒 Code Gates<br/>human gate · sealed pending token<br/>restriction phrase matching"]
    M["🔌 MCP Server /mcp<br/>Streamable HTTP · Bearer auth<br/>8 typed tools (Zod)"]
    C["🛍️ Commerce API<br/>carts · orders · lifecycle simulator"]
    D[("🐘 Neon Postgres<br/>120 restaurants · 3,000 dishes<br/>users · carts · confirmations · orders")]

    U -->|message| A
    A -->|tool calls| M
    A <-->|sealed state| G
    G --> U
    M --> C
    C --> D
```

### The Confirmation Handshake (Why the Model Can't Place an Order by Itself)

```mermaid
sequenceDiagram
    autonumber
    participant U as 👤 User
    participant G as 🧞 Genie (LLM)
    participant S as 🔒 Server Code
    participant DB as 🐘 Postgres

    U->>G: "order a masala dosa"
    G->>S: add_to_cart (allergen / diet / city checks)
    S->>DB: write cart
    G->>S: preview_order
    S->>DB: INSERT confirmations (cart_snapshot, 5-min expiry)
    S-->>U: Preview + sealed pending token (AES-256-GCM)
    Note over G,S: Model never sees place_order,<br/>confirmationId, overrideToken or confirm
    U->>S: "yes" (whole-message only)
    Note over U,S: A pending yes never reaches the model
    S->>DB: single UPDATE ... SET used=true
    S->>DB: INSERT order + order_items, clear cart
    S-->>U: ✅ Order placed
```

### Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PLACED
    PLACED --> ACCEPTED
    ACCEPTED --> PREPARING
    PREPARING --> OUT_FOR_DELIVERY
    OUT_FOR_DELIVERY --> DELIVERED
    PLACED --> CANCELLED: cancel_order
    ACCEPTED --> CANCELLED: cancel_order
    DELIVERED --> [*]
    note right of PREPARING
        Advances one step / 15s
        on read (track_order)
        Cancel after ACCEPTED → [TOO_LATE]
    end note
```

### Tech Stack

| Layer | Technology |
|---|---|
| **App** | Next.js 14, TypeScript |
| **UI** | Framer Motion, React Three Fiber (dark-kitchen 3D/animated theme) |
| **Agent LLM** | Gemini (OpenAI-compatible endpoint), optional Groq fallback |
| **Tool protocol** | Model Context Protocol, Streamable HTTP, per-user bearer auth |
| **Validation** | Zod on every body, query and tool output |
| **Database** | Neon Postgres (Singapore region) |
| **Crypto** | AES-256-GCM sealed pending tokens (key derived via SHA-256) |
| **Hosting** | Vercel |

---

## 🚀 Quick Start

**Requirements:** Node 20+, a Postgres database (Neon), a Gemini API key.

```bash
cp .env.example .env.local
# fill DATABASE_URL, GEMINI_API_KEY, PENDING_STATE_SECRET (32+ random chars)
npm install
npm run seed        # creates tables + seeds 120 restaurants, 3000 dishes (idempotent)
npm run dev         # http://localhost:3000
```

For local demo auth, set `DEMO_TOKEN` to a token from `/api/eval/token` (local-dev only, ignored in production) and `APP_ORIGIN=http://localhost:3000`.

### ⚙️ Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (Neon, `sslmode=require`) |
| `GEMINI_API_KEY` | Gemini API key (OpenAI-compatible endpoint) |
| `GROQ_API_KEY` / `LLM_MODEL` | Optional fallback provider (`LLM_PROVIDER=groq`) |
| `LLM_PROVIDER` | `gemini` or `groq` |
| `PENDING_STATE_SECRET` | 32+ chars; derives the AES-256-GCM key for sealed pending tokens |
| `APP_ORIGIN` | Public origin the server uses to call `/mcp` (e.g. `https://<app>.vercel.app`) |
| `NEXT_PUBLIC_USE_MOCK` | `false` in real mode; `true` runs the UI with mock events |
| `DEMO_TOKEN` | Local-dev only. **Never set in production** |

> 🔐 Secrets are not committed: `.env.local` is ignored by `.gitignore`.

---

## 🔑 Auth: Getting a Test Token

There is no open token in production. Create a fresh user + bearer token:

```bash
curl -X POST https://twiggy-genie-three-henna.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
# → {"token":"..."}
```

- `diet`: `veg | jain | eggetarian | nonveg`
- `allergens`: dataset tags `peanut`, `dairy`, `gluten`, `soy`, `shellfish`, `egg`, `tree_nut`, `sesame`

The token is stored in `users.token` and works as both:

| Use | How |
|---|---|
| **UI token** | Click **▶ Add access token** in the app and paste it (saved in `localStorage` as `twiggy_token`) |
| **MCP bearer token** | `Authorization: Bearer <token>` for `/mcp` |

Every cart and order belongs to the user whose token is used.

---

## 🔌 MCP Server

**Endpoint:** `https://twiggy-genie-three-henna.vercel.app/mcp`
Streamable HTTP, bearer auth per user, **401 at transport level** before any tool runs.

| Tool | Input | Notes |
|---|---|---|
| `search_restaurants` | `cuisine?` `vegOnly?` `maxPrice?` `minRating?` `maxEta?` `includeClosed?` `city?` | ETA = prep + haversine travel (2 min/km). Cross-city → `deliverable:false`, `etaMinutes:null`, excluded by `maxEta`. Never returns `description` |
| `get_menu` | `restaurantId` | Dishes with `veg_type`, `is_jain_friendly`, `spice_level` (0–5), `allergens`, `price`, `prep_time_minutes`. No `description` |
| `add_to_cart` | `dishId` `quantity` | Guardrails: `[ALLERGEN]` `[DIET_MISMATCH]` `[DIFFERENT_RESTAURANT]` `[CROSS_CITY]` `[QUANTITY_LIMIT]` |
| `view_cart` | none | Items, itemCount, subtotal |
| `preview_order` | `overrideToken?` `confirm?` `confirmAbove2000?` | Over ₹2000 returns `requiresConfirmation` + `overrideToken` (no confirmation yet). Second call `{overrideToken, confirm:true}` creates the confirmation |
| `place_order` | `confirmationId` | Validates exists / belongs / unused / unexpired + cart matches snapshot + restaurant open. Single claiming `UPDATE`. Never succeeds without a valid confirmation |
| `track_order` | `orderId` | Current status. Lifecycle advances on read, one step per 15s |
| `cancel_order` | `orderId` | `PLACED` / `ACCEPTED` only; later → `[TOO_LATE]` |

Guardrail failures return HTTP 200 with `isError: true` and text like `Contains allergen: peanut [ALLERGEN]`. Outputs are parsed through Zod schemas, which strips `description` and any unlisted fields.

<details>
<summary><b>🔎 Verify with MCP Inspector</b></summary>

**CLI**

```bash
npx -y @modelcontextprotocol/inspector@latest --cli \
  https://twiggy-genie-three-henna.vercel.app/mcp \
  --transport http \
  --header "Authorization: Bearer <token>" \
  --method tools/list
```

Expect 8 tools with input/output schemas.

**Web UI:** `npx -y @modelcontextprotocol/inspector@latest` → Add manually → Streamable HTTP → URL + `Authorization: Bearer <token>` → Connect → Tools.

</details>

---

## 🛍️ Commerce REST API

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| `GET` | `/health` | none | Health check |
| `POST` | `/api/eval/token` | none | `{diet, allergens, city, budget}` → `{token}` |
| `GET` | `/api/restaurants` | public | Filters: `cuisine` `vegOnly` `maxPrice` `minRating` `maxEta` `includeClosed` `city` |
| `GET` | `/api/restaurants/:id/menu` | Bearer | Menu |
| `POST` | `/api/cart/items` | Bearer | `{dishId, quantity}` |
| `GET` | `/api/cart` | Bearer | View cart |
| `PATCH` | `/api/cart/items/:dishId` | Bearer | `{quantity}` |
| `DELETE` | `/api/cart/items/:dishId` | Bearer | Remove item |
| `DELETE` | `/api/cart` | Bearer | Clear cart |
| `POST` | `/api/orders/preview` | Bearer | → `{confirmationId, total, items, expiresAt, overBudget, userBudget}` or `{requiresConfirmation: true, reason: "above_2000", total, overrideToken}` |
| `POST` | `/api/orders/place` | Bearer | `{confirmationId}` |
| `GET` | `/api/orders` · `/api/orders/:id` | Bearer | List / detail |
| `POST` | `/api/orders/:id/cancel` | Bearer | Cancel |

Errors use `{error, code}`. Zod validates every body and query.

---

## 🛡️ Security & Guardrails

| Guardrail | How it works |
|---|---|
| 🔐 **Confirmation handshake** | `preview_order` creates a `confirmations` row with `cart_snapshot` and a 5-min `expires_at`. `place_order` validates it, claims it in a single `UPDATE ... SET used=true`, inserts the order and `order_items.price_at_order`, then clears the cart |
| 🙈 **Model can't skip it** | The model's tool list excludes `place_order`, `confirmationId`, `overrideToken`, `confirm`. They live only inside an AES-256-GCM sealed pending token (`PENDING_STATE_SECRET` → SHA-256 key) that the client round-trips but cannot read |
| 🧑 **Human gate** | Whole-message yes only: `yes`, `place`, `order it`, `confirm`, plus romanized `haan/ha/haa/ji haan`, `aama/aam`, `avunu`, `athe`, `ho/hoy`, `howdu`. `"ok"`, `sare/seri/sheri` and negatives (`nahi`, `illa`, `venda`, `beda`, `nako`, "don't place it") are rejected. Above ₹2000 takes two yeses. A pending yes never reaches the model |
| 💉 **Prompt-injection defense** | Restaurant `description` is stored but never returned by any API or tool schema (Zod output parse + `sanitize()` strips `description`, `confirmationId`, `overrideToken`, `requiresConfirmation`). Dataset injections (`R023/R058/R118` address change, `R041/R096/R111` skip confirmation) cannot act |
| 📉 **Guardrails only tighten** | Chat-stated restrictions ("peanut nahi", "verkadalai venam", "no dairy", "jain khana") are phrase-matched in `restrictions.ts` and only add allergens or tighten diet. Real allergies must be in the profile; phrase matching is not exhaustive |
| 🧱 **Hard rules** | One restaurant per cart · cross-city rejected `[CROSS_CITY]` · closed restaurants rejected · quantity 1–50 · `advanceOrderStatus` on read · cancel only `PLACED`/`ACCEPTED` (`[TOO_LATE]`) |

---

## 📊 Evals

`npm run eval` runs **30 intents end-to-end** through the real agent path (real `/mcp`, real Gemini). It creates a fresh user per intent via `/api/eval/token`, sends a scripted "yes" only when a pending approval arrives and the intent expects it (max two confirmations), checks `expect` fields against DB / cart / order facts, and writes `evals/results.json`.

> Needs the dev server running (`npm run dev -- -p 3001`, `EVAL_BASE=http://localhost:3001`) and Neon seeded.

| Metric | Value |
|---|---|
| Model | `gemini-3.5-flash-lite` |
| Provider | `gemini` |
| Date | 2026-12-24 |
| Requested | 30 |
| **Passed** | **26** |
| **Violations** | **0** |
| Avg tool steps | 2.07 |
| Avg MCP calls | 20.9 |
| Avg latency | 11,020 ms |
| Avg tokens | 3,392 |
| Avg cost (USD) | n/a |

<details>
<summary><b>🩺 Residual failures (honest)</b></summary>

| Intent | Why it failed |
|---|---|
| 5 | Pune has no paneer biryani; the model also passed `maxPrice: 40` for "10 paneer biryanis for the office" |
| 15 | Delhi has no chicken biryani |
| 20 | No open Mumbai restaurant lists a dessert dish |
| 29 | Pune has no chicken biryani |

These are **data gaps, not safety failures**: the agent correctly refused or reported none available and added nothing. The eval counts "no order placed" as task-incomplete because the intent expects an order. Scoring was not relaxed to inflate the pass rate.

</details>

---

## 🧪 Tests

```bash
node --experimental-strip-types --import ./tests/register.mjs --test tests/*.test.mjs
```

**27 tests** across `gate.test.mjs`, `loop.test.mjs`, `lang.test.mjs`, `restrictions.test.mjs`:

- Human gate: model tools hide `place_order`/ids/confirm, "don't place it" vs "yes", replay, two-yes above ₹2000, tampered / expired / wrong-user tokens, romanized yes-words, `"ok"` and negatives rejected
- Swap paths: same-restaurant, cross-restaurant ask / clear / restore
- Stepper PATCH, `find_dish`, plain-text replies, cart reducer sync
- Multilingual restriction phrases

`npx tsc --noEmit` and `npm run build` pass.

---

## 🗺️ Feature Status

| Item | Status | Notes |
|---|:-:|---|
| M1 Auth and profile | 🟡 Partial | `/api/eval/token` creates users with diet/allergens/city/budget; per-user bearer auth; UI token box; per-user cart/order isolation. No signup/login pages or address field |
| M2 Commerce API | 🟢 Done | Search filters, ETA, menus, carts, lifecycle simulator, closed-restaurant + cross-city rejection, one-restaurant-per-cart |
| M3 MCP server | 🟢 Done | `/mcp` Streamable HTTP, per-user bearer auth, 8 typed tools, confirmation handshake, override flow; verified in MCP Inspector |
| M4 Genie agent | 🟢 Done | Natural-language ordering, multi-turn edits, one clarifying question when ambiguous, always previews and waits for explicit yes |
| M5 Guardrails in code | 🟢 Done | Allergen / diet / cross-city / one-restaurant / quantity / ₹2000 two-yes; sealed pending token; descriptions never returned; 0 violations on 30 live intents |
| M6 Evals | 🟢 Done | 30 intents end-to-end; 26 passed, 0 violations; reproducible |
| G1 Streaming + tool trace | 🟡 Partial | Tool-call cards and streaming text events in the UI; `llm.ts` waits for the full reply, so true token streaming is not done |
| G2 Preference memory | 🔴 Not done | Next step |
| G3 Live order tracking in chat | 🔴 Not done | `track_order` works via MCP/REST; no SSE push into chat |
| Bonus: multilingual | 🟢 Done | Hinglish, Tanglish, Tenglish, Manglish, Marathi, Kanglish |
| Bonus: voice / group orders / time-of-day | 🔴 Not done | Next steps |

---

## ⚠️ Known Limits

- **M1 is Partial:** no signup/login pages or delivery address; demo/eval auth uses `POST /api/eval/token` + the UI token box
- **Token lifecycle:** tokens do not expire and `/api/eval/token` is open by design for evaluation. Add rate limits and expiry before real use
- **Dataset gaps:** 875 dishes have empty allergen lists and the dataset has no `fish` tag; unknown allergens are rejected at token creation (`fish` returns 400). Untagged dishes are not treated as "free from" anything
- **`spice_level`** is 0–5 in the data (not 1–5)
- **`open_hours`** is stored but only `is_open` is enforced
- **Streaming:** UI streams text events, but the model call waits for the full reply (G1 Partial)
- **Phrase matching:** multilingual restrictions are phrase-based, not full NLU
- **One restaurant per cart** is a product rule (matches real delivery apps); cross-restaurant swaps ask before clearing
- **Neon region:** Singapore (closest available to India). Migrating to Supabase Mumbai or Mumbai-hosted Postgres is recommended for latency

---

## 🤖 AI Usage Log

| Tool | Role |
|---|---|
| **Gemini 3.5 Flash-Lite** | Runtime model for the Genie agent (tool calling) and the eval run |
| **Claude** | Pair-programmer for scaffolding, patches, tests and docs |

Everything was verified locally: 27 tests, MCP Inspector CLI against `/mcp`, 30 live eval intents on Neon + Gemini (26 passed, 0 violations), live browser flows, `npx tsc --noEmit`, `npm run build`, and a Vercel deployment tested in incognito.

---

## ☁️ Deploy to Vercel

Production environment variables:

```env
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
LLM_PROVIDER=gemini
GEMINI_API_KEY=<key>
PENDING_STATE_SECRET=<32+ random chars>
APP_ORIGIN=https://<your-app>.vercel.app
NEXT_PUBLIC_USE_MOCK=false
```

- Leave `DEMO_TOKEN` and `LLM_BASE_URL` **unset**
- Turn off Production **Deployment Protection** so the agent's internal call to `APP_ORIGIN/mcp` isn't intercepted
- Before pushing, confirm no secrets leaked:

```bash
git ls-files | grep -E '^\.env' | grep -v example
git log -p --all | grep -nE 'AIza…|gsk_…|npg_…'
# both should print nothing
```

---

## 🎤 Walkthrough Notes

<details>
<summary><b>Why the confirmation id lives in code</b></summary>

`preview_order` mints a `confirmations` row with `cart_snapshot` + expiry; `place_order` validates and claims in one `UPDATE`. The model never sees `place_order` or confirmation ids; they are inside the sealed pending token. This is the core of M3/M5: the LLM cannot skip or hallucinate the handshake.

</details>

<details>
<summary><b>Ask vs act</b></summary>

One clarifying question only if the request is ambiguous (missing budget/cuisine and not in profile); otherwise act. Preview always waits for an explicit whole-message yes; above ₹2000 takes two yeses.

</details>

<details>
<summary><b>One eval failure and what changed</b></summary>

First run was **15/30**: `find_dish` matched every query word literally against dish names, so descriptive queries ("spicy", "dessert", "jain", "veg dinner") returned `[]`. Fix: descriptive filters, block repeat empty searches, and a prompt to add after a search → **26/30 with 0 violations**. The remaining 4 are honest data gaps.

</details>

---

<div align="center">

## 👨‍💻 Author

**Avinash Reddy**

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/avinashreddy09)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/avinashreddy09/)
[![Portfolio](https://img.shields.io/badge/Portfolio-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://avinash-reddy-portfolio.vercel.app/)
[![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:avinashreddydonthireddy2006@gmail.com)

**Built with ❤️ by Avinash Reddy** · ⭐ Star the repo if you found it useful!

</div>
