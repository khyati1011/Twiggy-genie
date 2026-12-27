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
`npm run eval`, then mark pass/fail in evals/results.json.
Results: _paste real numbers here_

## Known limits
JSON-file storage (not Postgres/MongoDB), chat memory lost on restart, tool events stream but reply text does not,
simulator advances one step per minute, travel estimated at 3 min/km, no rate limiting.
