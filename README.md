<div align="center">

# 🍛 Twiggy + Genie

### Order food by chatting. An AI agent talks to an authenticated MCP server, and code (not the model) guards every order.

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

| 🏪 Restaurants | 🍽️ Dishes | 🧰 MCP Tools | ✅ Eval Passed | 🚨 Violations | 🧪 Tests |
|:-:|:-:|:-:|:-:|:-:|:-:|
| **120** | **3,000** | **8** | **26 / 30** | **0** | **27** |

</div>

---

## ✨ What It Does

One **Next.js 14** app with a Commerce API, an authenticated **MCP server** (`/mcp`, 8 tools), the **Genie chat agent** (Gemini), and a dark-kitchen 3D UI, all backed by **Neon Postgres**.

> 💬 *"Get me a masala dosa"* · *"order something spicy under ₹300, no peanuts, I'm veg"* · *"make it two"*

- 🔍 **Visible tool trace:** every MCP call appears as a card in chat
- 🛒 **Cart + preview:** always previews and waits for an explicit "yes" (above ₹2000 needs two)
- 🛡️ **Guardrails in code:** allergen, diet, cross-city, one restaurant per cart, quantity limits, prompt-injection defense
- 🌏 **Multilingual:** Hinglish, Tanglish, Tenglish, Manglish, Marathi, Kanglish

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["👤 User<br/>Chat UI"]
    A["🧞 Genie Agent<br/>Gemini"]
    G["🔒 Code Gates<br/>human gate · sealed token"]
    M["🔌 MCP Server /mcp<br/>Bearer auth · 8 tools"]
    C["🛍️ Commerce API"]
    D[("🐘 Neon Postgres")]

    U -->|message| A
    A -->|tool calls| M
    A <-->|sealed state| G
    G --> U
    M --> C
    C --> D
```

### Why the model can't place an order by itself

```mermaid
sequenceDiagram
    autonumber
    participant U as 👤 User
    participant G as 🧞 Genie (LLM)
    participant S as 🔒 Server Code
    participant DB as 🐘 Postgres

    U->>G: "order a masala dosa"
    G->>S: add_to_cart (allergen / diet / city checks)
    G->>S: preview_order
    S->>DB: INSERT confirmation (5-min expiry)
    S-->>U: Preview + sealed pending token
    Note over G,S: Model never sees place_order<br/>or confirmation ids
    U->>S: "yes" (never reaches the model)
    S->>DB: claim confirmation, create order
    S-->>U: ✅ Order placed
```

---

## 🚀 Quick Start

Requires Node 20+, a Neon Postgres database, and a Gemini API key.

```bash
cp .env.example .env.local
npm install
npm run seed        # creates tables + seeds 120 restaurants, 3000 dishes
npm run dev         # http://localhost:3000
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon connection string (`sslmode=require`) |
| `GEMINI_API_KEY` | Gemini API key |
| `PENDING_STATE_SECRET` | 32+ random chars, used for the AES-256-GCM sealed token |
| `APP_ORIGIN` | Public origin used to call `/mcp` (`http://localhost:3000` locally) |
| `NEXT_PUBLIC_USE_MOCK` | `false` for real mode |

Optional: `GROQ_API_KEY`, `LLM_PROVIDER`, `LLM_MODEL` (fallback provider). `DEMO_TOKEN` is local-dev only and **must never be set in production**.

---

## 🔑 Get a Test Token

```bash
curl -X POST https://twiggy-genie-three-henna.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
# → {"token":"..."}
```

Use it two ways: paste it into **▶ Add access token** in the app, or send it as `Authorization: Bearer <token>` to `/mcp`. Every cart and order belongs to the token's user.

- `diet`: `veg | jain | eggetarian | nonveg`
- `allergens`: `peanut`, `dairy`, `gluten`, `soy`, `shellfish`, `egg`, `tree_nut`, `sesame`

---

## 🔌 MCP Server

**Endpoint:** `https://twiggy-genie-three-henna.vercel.app/mcp` (Streamable HTTP, bearer auth, 401 before any tool runs)

| Tool | What it does |
|---|---|
| `search_restaurants` | Filter by cuisine, veg, price, rating, ETA, city. Cross-city results are marked not deliverable |
| `get_menu` | Dishes with diet, spice level (0–5), allergens, price |
| `add_to_cart` | Guardrails: `[ALLERGEN]` `[DIET_MISMATCH]` `[DIFFERENT_RESTAURANT]` `[CROSS_CITY]` `[QUANTITY_LIMIT]` |
| `view_cart` | Items and subtotal |
| `preview_order` | Creates a confirmation. Above ₹2000 needs a second explicit confirm |
| `place_order` | Needs a valid, unused, unexpired confirmation matching the cart |
| `track_order` | Status advances one step per 15s on read |
| `cancel_order` | Only `PLACED` / `ACCEPTED`, later returns `[TOO_LATE]` |

Guardrail failures return `isError: true` with text like `Contains allergen: peanut [ALLERGEN]`.

The same flows are also available as a REST API (`/api/restaurants`, `/api/cart`, `/api/orders/*`).

---

## 🛡️ Security & Guardrails

| Guardrail | How it works |
|---|---|
| 🔐 **Confirmation handshake** | `preview_order` stores a cart snapshot with a 5-min expiry. `place_order` claims it in a single `UPDATE`, so it can't be replayed |
| 🙈 **Model can't skip it** | `place_order`, confirmation ids and override tokens are hidden from the model, kept inside an AES-256-GCM sealed token the client can't read |
| 🧑 **Human gate** | Whole-message "yes" only (including romanized `haan`, `avunu`, `howdu`, etc.). `"ok"` and negatives are rejected |
| 💉 **Prompt-injection defense** | Restaurant `description` is never returned by any API or tool, so injected text in the dataset can't act |
| 📉 **Only tighten** | Chat-stated restrictions ("peanut nahi", "no dairy") can only add allergens or tighten diet |

---

## 📊 Evals & Tests

`npm run eval` runs **30 intents end-to-end** against the real `/mcp` and real Gemini.

| Metric | Value |
|---|---|
| Model | `gemini-3.5-flash-lite` |
| Passed | **26 / 30** |
| Guardrail violations | **0** |
| Avg latency | 11,020 ms |
| Avg tokens | 3,392 |

The 4 failures (intents 5, 15, 20, 29) are **data gaps** (e.g. no chicken biryani in Delhi), not safety failures. The agent correctly added nothing.

```bash
node --experimental-strip-types --import ./tests/register.mjs --test tests/*.test.mjs
```

**27 unit tests** cover the human gate, token tampering, swap paths, and multilingual restrictions. `tsc --noEmit` and `npm run build` pass.

---

## 🗺️ Status & Known Limits

| Item | Status |
|---|:-:|
| Commerce API, MCP server, Genie agent, guardrails, evals, multilingual | 🟢 Done |
| Auth and profile (token-based, no signup/login pages or address) | 🟡 Partial |
| Streaming (text events stream, but the model reply isn't token-streamed) | 🟡 Partial |
| Preference memory, live order tracking in chat, voice, group orders | 🔴 Not done |

- Tokens don't expire and `/api/eval/token` is open by design. Add rate limits and expiry before real use.
- 875 dishes have empty allergen lists, so untagged dishes aren't treated as "free from" anything.
- Multilingual restriction matching is phrase-based, not full NLU.
- Neon runs in Singapore (closest to India).

---

## ☁️ Deploy to Vercel

Set `DATABASE_URL`, `LLM_PROVIDER=gemini`, `GEMINI_API_KEY`, `PENDING_STATE_SECRET`, `APP_ORIGIN`, `NEXT_PUBLIC_USE_MOCK=false`. Leave `DEMO_TOKEN` unset, and turn off Production **Deployment Protection** so the agent's internal call to `/mcp` isn't blocked.

---

## 🤖 AI Usage

**Gemini 3.5 Flash-Lite** powers the Genie agent and evals. **Claude** helped with scaffolding, patches, tests and docs. Everything was verified with tests, MCP Inspector, live evals, and a Vercel deployment.

---

<div align="center">

**Avinash Reddy**

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/avinashreddy09)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/avinashreddy09/)
[![Portfolio](https://img.shields.io/badge/Portfolio-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://avinash-reddy-portfolio.vercel.app/)

⭐ Star the repo if you found it useful!

</div>
