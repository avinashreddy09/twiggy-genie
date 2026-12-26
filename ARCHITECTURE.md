# Architecture
```mermaid
flowchart LR
  UI[Chat UI] -->|NDJSON| Chat["/api/chat: gate + agent loop"]
  Chat --> LLM[Gemini / Groq]
  Chat -->|Bearer| MCP["/mcp: 8 tools"]
  Chat -->|cart remove/update| REST[Commerce API]
  Ext[Other MCP clients] --> MCP
  MCP --> Lib[Guards, cart, orders]
  REST --> Lib
  Lib --> DB[(Postgres)]
```
## Data model
| Table | Key columns |
|---|---|
| users | id, token, diet, allergens, city, budget |
| restaurants | id, name, city, lat, lng, is_open, description |
| dishes | id, restaurant_id, price, veg_type, is_jain_friendly, allergens, prep_time_minutes |
| carts | id, user_id, restaurant_id |
| cart_items | cart_id, dish_id, qty |
| orders | id, user_id, restaurant_id, total, status, updated_at |
| order_items | order_id, dish_id, qty, price_at_order |
| confirmations | id, user_id, cart_snapshot, expires_at, used, is_override |

## Trade-offs
- **Confirmation id in server code:** a prompt can be talked around, a single-use database row cannot.
- **Human gate:** the model never sees `place_order`, `confirmationId`, `overrideToken` or `confirm`; `sanitize()` also strips them from results. Only a whole-message `yes`, `place`, `order it` or `confirm` redeems a pending question. It is stricter than natural speech, and other MCP clients must enforce their own gate.
- **Pending token:** AES-256-GCM, bound to user, kind and expiry. The browser holds it without being able to read or alter it, so the server stays stateless.
- **Above ₹2000:** two yeses, one for the amount and one for the preview.
- **Injection:** tool output schemas and `sanitize()` drop `description`. Dish and restaurant names still reach the model.
- **One restaurant, one city:** simpler delivery; a cross-restaurant swap asks before clearing.
- **ETA:** prep time + 2 min per km (haversine from the city centre).

## Ask or act
Act when the request names enough to search; `find_dish` handles a named food. Ask one short question only when ambiguous. This is prompt behaviour and is measured by the eval; safety does not depend on it.

## A real eval failure and fix
Intent 5 ("order 10 paneer biryanis for the office"): the model passed `maxPrice: 40` to `find_dish`, so nothing matched and the above-₹2000 approval was never reached. The code now applies a price cap only if the user typed that number. The intent can still fail: the dataset has no paneer biryani in Pune, and the agent does not substitute another dish.
