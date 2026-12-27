# Architecture
Browser → Express (/chat) → Genie (MCP client) → /mcp → core.js → dataset + state.json. REST also calls core.js.
- **Rules live in core.js** so no client or model can skip them. Unknown allergens are blocked.
- **Confirmation id**: stored server-side, per user, 5 minutes, single use, tied to a hash of cart and address.
- **Yes gate**: Genie's model never gets place_order; code calls it only after the user's "yes". Above ₹2000 needs two.
- **Ask or act**: the model asks one question when ambiguous (prompt-driven).
- **Injection**: restaurant descriptions are never loaded into tool output. Names are truncated and treated as data.
- **External MCP clients**: the server enforces the preview, but cannot prove a human approved it.
