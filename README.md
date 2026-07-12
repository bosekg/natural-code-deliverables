# Natural Code — Ops Board (shared)

One task list, shared between the Gabriel and David accounts. No separate
database setup beyond Vercel's own KV store — a few clicks, no code.

## Deploy

1. Push this folder to a GitHub repo (or run `npx vercel --prod` directly
   from inside it — either works).
2. Import the project in Vercel. Framework will auto-detect as **Next.js** —
   leave build/output settings on their defaults.
3. **Before or right after the first deploy**, go to the project's
   **Storage** tab → **Create Database** → **KV** → connect it to this
   project. Vercel injects the required env vars (`KV_REST_API_URL`,
   `KV_REST_API_TOKEN`, etc.) automatically — nothing to copy/paste.
4. Redeploy once (Vercel usually prompts you to) so the new env vars are
   picked up.

That's it. First time either of you opens the board, it seeds itself with
the current deliverable list.

## Passwords

Same two accounts as before — unchanged:
- Gabriel: `o4kkmQaSvqCU9U`
- David: `cjGOg#%Z9@VDZH`

They're checked both in the browser and on the API route, so someone can't
read or write the shared list without one of them, even by hitting the API
directly.

## How syncing works

Whoever checks off or adds a task writes straight to the shared store. The
other person's browser polls every 6 seconds and also refreshes on window
focus — so it's not instant like a live chat, but neither of you should
ever be looking at stale data for more than a few seconds.
