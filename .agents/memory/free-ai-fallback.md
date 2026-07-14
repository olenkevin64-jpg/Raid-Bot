---
name: Free AI fallback
description: What to do when the user declines the Replit AI Integrations account upgrade prompt.
---

`setupReplitAIIntegrations` can return `{"status":"awaiting_account_upgrade","success":false}` if the account needs an upgrade for the proxy. If the user declines that upgrade when asked, do not retry `setupReplitAIIntegrations`.

**Fallback:** use `requestSecrets` to collect the user's own key for a genuinely free-tier provider (e.g. Groq — free API key at console.groq.com, no credit card, OpenAI-compatible `/openai/v1/chat/completions` endpoint). A plain `fetch` call against that endpoint avoids adding an SDK dependency.

**Why:** the user explicitly wants "free" AI access without paying for Replit AI credits; Groq's free tier satisfies that without requiring a paid integration.

**How to apply:** when a user asks for AI features and declines the Replit AI Integrations upgrade, pivot immediately to requesting a free-tier provider's own API key rather than re-prompting the same integration.
