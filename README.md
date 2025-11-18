## Paid Spike: Coaching Plan Generator

Single-page spike that turns a coaching prompt into a structured practice plan by streaming from OpenAI through a Next.js App Router API route. Tailwind CSS powers the minimal UI with live streaming feedback.

### Stack

- Next.js 16 (App Router, React 19)
- Tailwind CSS 4 via `@tailwindcss/postcss`
- Edge runtime API route streaming Server-Sent Events from OpenAI
- TypeScript throughout

---

## 1. Local Development

1. Copy `.env.example` to `.env.local` and set your key:

   ```bash
   OPENAI_API_KEY=sk-...
   # Optional override:
   # OPENAI_MODEL=gpt-4o-mini
   ```

2. Install dependencies (includes `openai` SDK):

   ```bash
   npm install
   ```

3. Start the dev server:

   ```bash
   npm run dev
   ```

4. Visit `http://localhost:3000` and enter a coaching prompt. The page shows streaming JSON tokens as they arrive, then renders the parsed timeline cards.

> If you see JSON parse errors, confirm that the OpenAI response obeys the enforced schema. Adjust the system prompt or model if needed.

---

## 2. Deploy to Vercel

1. Create a new Vercel project from this repository.
2. Under *Settings → Environment Variables*, add:

   | Name            | Value             | Notes                                              |
   | --------------- | ----------------- | -------------------------------------------------- |
   | `OPENAI_API_KEY` | `sk-...` (required) | Generated from the OpenAI dashboard.               |
   | `OPENAI_MODEL`   | `gpt-4o-mini` (optional) | Override the default model if you prefer another. |

3. Trigger a deploy (Vercel detects Next.js automatically). The API route runs on the Edge runtime by default.
4. After deploy, open the production URL and run a smoke test prompt.

---

## 3. Deliverables for Client Handoff

Provide the following in the GitHub issue/email:

- ✅ Production Vercel URL
- ✅ GitHub repository link
- ✅ Short architecture summary (see below)
- ✅ Estimated timeline & budget for full MVP build

### Architecture Summary (pasteable)

- App Router page (`app/page.tsx`) sends prompts to an Edge API route.
- API route (`app/api/llm/route.ts`) proxies streaming JSON from OpenAI Chat Completions with schema guardrails.
- Client assembles SSE tokens into JSON, surfaces raw stream during loading, and renders Tailwind cards once parsing succeeds.
- Error states cover missing prompts, OpenAI failures, and invalid JSON (displayed inline).
- Comments highlight the swaps required for Anthropic responses.

### Estimated MVP Timeline/Budget

- Scope: Authored plans, saved workouts, Supabase persistence, Stripe billing, vector recall, tRPC layer, and role-based access.
- Effort: ~4–5 weeks total.
- Budget: ~$12–15k USD assuming blended rate of $75/hr.

---

## 4. Manual Test Plan (smoke)

1. Load `/` and confirm the form renders.
2. Submit a valid prompt (e.g., “2-hour zone defense practice”) and watch the streaming indicator.
3. Ensure raw JSON accumulates until the stream completes and cards render with correct minute ranges.
4. Stop the stream (Ctrl+C in terminal) to simulate failure and confirm error banner appears.
5. Clear prompt, submit empty form, verify validation message.
6. Swap `OPENAI_MODEL` to another model locally to confirm configurability.

---

## 5. Next Steps Toward MVP

1. Supabase persistence for saved plans and user logins.
2. Stripe billing for tiered subscriptions (monthly + team plans).
3. Vector DB (e.g., Supabase pgvector or Pinecone) for prompt grounding and drill recall.
4. tRPC or Next.js server actions for type-safe mutations & sharing to mobile client.
5. Auth (NextAuth.js or Clerk) with role-based access (coach, player, admin).
6. Usage analytics & logging (Axiom, PostHog).

Estimated duration: 4–5 weeks · Estimated cost: $12–15k USD.

---

## Notes

- To switch to Anthropic, adjust the API route URL/headers and continue forwarding the stream.
- Tailwind customization lives in `tailwind.config.ts` and can be extended per component needs.
# upwork-spike
