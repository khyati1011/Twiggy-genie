# Twiggy Genie
Live app: https://twiggy-genie-5i5n.onrender.com
MCP endpoint: https://twiggy-genie-5i5n.onrender.com/mcp

## Setup
1. `npm install`
2. Copy `.env.example` to `.env`, add `LLM_API_KEY` and `LLM_MODEL`
3. `node --env-file=.env src/server.js`, then open http://localhost:3000

## Test login
demo@twiggy.test / demo1234 (veg, peanut allergy, Bengaluru, ₹500). Use "Log in".

## Test token
    curl -X POST https://twiggy-genie-5i5n.onrender.com/api/eval/token -H "content-type: application/json" -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'

Send it to /mcp as `Authorization: Bearer <token>`.

## Feature status
| Feature | Status |
|---|---|
| Auth and profile | Built, no profile editing |
| Commerce API | Built, ETA is estimated |
| MCP server, 8 tools | Live |
| Genie chat, cart, confirmation | Built |
| Guardrails | Built, budget typed in chat relies on the model |
| Evals | 25 intents run |
| Tool trace | Streams; reply text does not |
| Voice, preference memory, live tracking | Built, limited testing |
| Hinglish, group orders, suggestions | Not built |

## Evals
18/25 (72%), no constraint violations found. Average 3.72 tool calls, 15.1 s latency (9.8 s median). Free tier, paid cost not estimated.
Pass/fail was marked by an AI assistant (Claude) from the replies and expected outcomes.
Failed: 2, 5, 9, 15, 16, 20, 23. The run may predate the last features.

## AI usage log
- Claude generated the initial code, later fixes and features, and documentation drafts.
- Claude marked the eval results.
- I set up the project, applied the changes, ran it, reported errors, deployed it and ran the evals.
- Gemini is the model Genie calls at runtime.