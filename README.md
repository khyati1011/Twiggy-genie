# Twiggy Genie
Live app: https://twiggy-genie-5i5n.onrender.com
MCP endpoint: https://twiggy-genie-5i5n.onrender.com/mcp
## What works
- 8 MCP tools on the live /mcp endpoint
- Diet and allergen checks enforced in code
- Order placement needs a preview confirmation id, plus a "yes" in Genie

## Not built
 group orders.
## Run
1. Put restaurants.json, dishes.json and intents.json in data/
2. `npm install`, copy .env.example to .env and fill it
3. `node --env-file=.env src/server.js`, open http://localhost:3000

## Test token
    curl -X POST $URL/api/eval/token -H 'content-type: application/json' -d '{"diet":"veg","allergens":["peanut"],"city":"YOUR_CITY","budget":500}'
MCP endpoint: `$URL/mcp`, header `Authorization: Bearer <token>`. Test with `npx @modelcontextprotocol/inspector` (Streamable HTTP).

## Evals
## Evals
Run `npm run eval` with the server running. 25 intents, judged by hand.

| Metric | Result |
|---|---|
| Task success | 18/25 (72%) |
| Constraint violations found | 0 |
| Average tool calls | 3.72 |
| Latency | 15.1 s average, 9.8 s median |
| Cost | Ran on the free tier; paid cost not estimated |

Failed: 2, 5, 9, 15, 16, 20, 23. Of the 18 passes, 8 reached a cart
preview and 10 correctly asked a question or offered an alternative.

- 9, 16, 23: asked about Jain or gluten-free options instead of acting.
- 15: said there was no chicken biryani, although other runs found it.
- 5: found no paneer biryani, so the over-₹2,000 check was never tested.
- 20: hit the 8-step limit.
- 2: offered a suggestion instead of building a cart.
The run may predate voice, live tracking and preference memory; it was not repeated after those additions.

## Known limits
JSON-file storage (not Postgres/MongoDB), chat memory lost on restart, tool events stream but reply text does not,
simulator advances one step per minute, travel estimated at 3 min/km, no rate limiting.
