# Architecture: „Copilărie echilibrată”

A Romanian landing page about raising children 3–15 years old by age stage, with a request form, an admin panel with a CRM, and a Telegram Mini App. Next.js 16 (App Router) + React 19 + TypeScript, Supabase (Postgres + Auth + Storage, RLS), deployed on Vercel.

Exact paths, routes and exports: `routes.md`, `pages.md` and `exports.md` in this folder. Regenerate them with `node <plugin>/skills/architecture-map/gen-codemap.mjs`; they are not committed.

## Top-level structure

| Directory | What is in it |
|---|---|
| `app/` | Pages, route handlers (`app/api/**/route.ts`) and server actions (`app/admin/**/actions.ts`) |
| `components/` | React components of the landing page and Mini App; `components/admin/` holds the admin forms |
| `content/` | All texts, per language (`content/ro/*.ts`), typed by `content/types.ts` |
| `lib/` | Shared logic: validation, Supabase clients, Telegram, AI recognition, image generation |
| `supabase/` | SQL to run by hand in Supabase: tables, RLS policies, buckets (no migrations folder) |
| `proxy.ts` | Next.js proxy (middleware) for `/admin/*`: refreshes the Supabase session cookie |
| `public/` | Static files |

## Domains

| Domain | Logic | Entry point | UI |
|---|---|---|---|
| Landing (stages, principles, FAQ) | `content/ro/*`, `lib/i18n.ts` | `/` (`app/page.tsx`) | `components/*.tsx` (Hero, StageExplorer, Faq…) |
| Request form | `lib/requests.ts` (shared validation), `lib/telegram.ts` (notification) | `POST /api/cereri` | `components/RequestForm.tsx` |
| Admin: requests | `app/admin/actions.ts` (signIn, signOut, changePassword, updateStatus) | `/admin`, `/admin/cereri/[id]`, `/admin/login`, `/admin/parola` | `components/admin/*` |
| Admin: CRM | `lib/crm.ts` (stages, sources), `app/admin/crm/actions.ts` | `/admin/crm`, `/admin/crm/[id]`, `/admin/crm/nou` | `AddClientForm`, `StageMoveForm`, `NotesForm` |
| Paper questionnaires → CRM | `lib/documents.ts`, `lib/document-recognition.ts` (Gemini, else Claude), `app/admin/crm/document/actions.ts` | `/admin/crm/document` | `components/admin/DocumentUpload.tsx` |
| Telegram Mini App | `lib/miniapp.ts` (shared types), `lib/miniapp-server.ts`, `lib/telegram-webapp.ts` (initData signature) | `/tg`, `POST /api/tg/sesiune`, `/api/tg/cerere`, `/api/tg/imagine`, `/api/tg/setup` | `components/MiniApp.tsx`, `MiniAppImages.tsx` |
| CRM ↔ Claude (MCP) | `lib/mcp-server.ts` (tools), `lib/bearer-auth.ts` (token), `lib/mcp-format.ts` (what leaves the CRM) | `POST /api/mcp` | „MCP” badge in the client's stage history |
| Voice assistant | `lib/voice.ts` (sections, request, replies), `supabase/voce.sql`, `scripts/copiaza-voce.mjs` (audio worklets → `public/voce/`); agent settings: `content/ro/voice-agent.md` | `POST /api/voce/cerere` (called by ElevenLabs) | `components/VoiceAssistant.tsx` (hidden without `NEXT_PUBLIC_VOICE_AGENT_ID`) |
| Invoices (PDF) | `lib/invoices.ts` (amounts, limits), `lib/invoice-pdf.ts` (pdfkit, fonts in `assets/fonts`), `lib/invoice-store.ts`, `app/admin/crm/facturi/actions.ts`, `supabase/facturi.sql` | `/admin/facturi`, `/admin/crm/[id]`, `GET /api/facturi/[id]` (admin session) | `InvoiceForm`, `InvoiceList`, `InvoiceSettingsForm`, `ServicesForm` |
| Illustrations | `lib/image-generation.ts` (Pollinations; daily limit) | `POST /api/tg/imagine` (`maxDuration` 120 s) | `components/MiniAppImages.tsx` |
| Ad images (MCP) | `scripts/mcp-creative.mjs` (local stdio server: illustration + composition), `scripts/creative/reguli.mjs` (pure rules) | started by Claude Code, not part of the site | images in `creative/` |

## Entry points

- **HTTP:** 5 POST route handlers under `app/api/` (see `routes.md`).
- **Server actions:** `app/admin/actions.ts`, `app/admin/crm/actions.ts`, `app/admin/crm/document/actions.ts`.
- **Pages:** 10 (see `pages.md`).
- No cron jobs, queues or incoming webhooks. Telegram is only called outbound; `/api/tg/setup` configures the bot.

## Hub files

- `lib/supabase/server.ts`: Supabase client bound to the admin's cookie session; RLS applies.
- `lib/supabase/secret.ts`: Supabase client with the **secret** key, server-only. Used by `/api/cereri`, `/api/tg/*` and `lib/miniapp-server.ts`.
- `lib/admin-auth.ts`: `getAdminSession()`, the admin check used by every admin page and action.
- `lib/requests.ts`: form fields and validation, the same code in the browser and on the server.
- `content/ro/index.ts` + `content/types.ts`: the dictionary every component reads its texts from.

## Cross-cutting patterns

- **Authorization:** admin = a Supabase Auth user with a row in `admins` (checked on the server in `getAdminSession`) plus RLS in the database. Mini App = Telegram `initData` HMAC check on the server; data is read with the secret key and filtered by `telegram_user_id`. `/api/voce/cerere` = Bearer `VOICE_TOKEN` (`lib/bearer-auth.ts`), called by the ElevenLabs voice agent, writes only through `create_voice_client` (`supabase/voce.sql`); `/api/mcp` = Bearer `MCP_TOKEN` (`lib/bearer-auth.ts`), reads and moves clients only through the `mcp_*` database functions (`supabase/mcp.sql`: clients since `mcp_settings.visible_from`, no paper questionnaires).
- **Secrets:** only in Vercel env vars and the local `.env.local`. Files that use keys are server-only and say so in their header comment.
- **Validation:** shared functions in `lib/` run on both sides; the server never trusts the browser.
- **Errors toward external services** (Telegram, AI): return `false`/`null` instead of throwing, so the main action still succeeds.
- **i18n:** texts never live in components; they come from `content/ro/`. Adding a language follows the steps in `lib/i18n.ts`.
- **Time zone:** `Europe/Chisinau` (`lib/datetime.ts`).

## Where to add

- **New page:** `app/<path>/page.tsx`; texts go in `content/ro/*.ts` and their type in `content/types.ts`. For an admin page, call `getAdminSession()` first.
- **New endpoint:** `app/api/<name>/route.ts` exporting `POST`/`GET`; put validation in `lib/`, and use the secret client only on the server.
- **New admin mutation:** a server action in the matching `actions.ts`, with an admin check first, then `revalidatePath`.
- **New table:** a new `supabase/<name>.sql` with `create table` and RLS policies, run by hand in the Supabase SQL editor; add its types and helpers in `lib/`.
- **Tests:** `lib/__tests__/` (`node:test`), run with `node --experimental-strip-types --test lib/__tests__/`; plus `npm run typecheck`.
