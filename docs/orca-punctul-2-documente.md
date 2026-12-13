# Sarcină pentru Orca: punctul 2 al temei N2 — chestionare de hârtie → CRM

> Fișier scris pentru agentul din Orca. Citiți-l tot înainte de a scrie cod.
> Proiectul: site-ul „Copilărie echilibrată” (consultații pentru părinții copiilor de 3–15 ani).

> **Important (13.12.2026):** cheia `ANTHROPIC_API_KEY` **nu există încă** — Elena nu a pus încă credit în
> Anthropic Console. Construiți tot codul acum, dar testați fără cheie: pagina trebuie să arate mesajul că
> recunoașterea nu e configurată, iar restul (ecranul de verificare, salvarea, documentul original) trebuie să
> poată fi verificat cu date introduse de mână. Recunoașterea reală o testăm când apare cheia.
> Pentru asta: pe ecranul de verificare, dacă recunoașterea nu e disponibilă, administratorul poate completa
> câmpurile singur, iar fotografia se salvează la fel ca original.

## 1. Ce trebuie construit (pe scurt)

Administratorul fotografiază cu telefonul un **chestionar completat de mână de un părinte**
(sau încarcă un PDF). Site-ul trimite documentul la **Claude API**, Claude scoate câmpurile,
administratorul le **verifică și le corectează** pe un ecran de verificare, apoi apasă „Salvează”
și în CRM apare un **client nou** în etapa „Nou”, cu sursa **„Document”**. Fotografia originală
se păstrează și se deschide din fișa clientului.

Cerințele temei (toate obligatorii):

1. Se poate încărca o **fotografie de pe telefon** sau un **PDF**.
2. Înainte de salvare se deschide un **ecran de verificare** unde câmpurile recunoscute se pot corecta.
3. **Originalul** documentului se salvează și se deschide din înregistrare (din fișa clientului).
4. Dacă se încarcă **ceva care nu e chestionar** (o poză oarecare), apare un **mesaj clar** și **nu se salvează nimic**
   (nici client, nici fișier).

## 2. Ce există deja (nu reconstruiți)

- Next.js 16 (App Router) + React 19 + TypeScript, CSS simplu în `app/globals.css`. Proiectul e publicat pe Vercel.
  Next 16 are schimbări față de versiunile vechi (de ex. `proxy.ts` în loc de `middleware.ts`, `params` și
  `searchParams` sunt Promise) — urmați modelele din codul existent.
- Supabase cu `@supabase/ssr`. Logarea administratorului: `lib/admin-auth.ts` → `getAdminSession()`.
  Orice pagină sau acțiune de server din admin **trebuie** să verifice `session.status === "admin"` (vezi
  `app/admin/crm/actions.ts`, funcția `requireAdmin`).
- **CRM-ul** (punctul 1, deja publicat):
  - tabelele `clients` și `client_stage_events`: `supabase/crm.sql`;
  - sursa `document` **există deja** în tipul `client_source` și în `lib/crm.ts` (`CLIENT_SOURCES`), cu eticheta
    „Document” în `content/ro/admin.ts`;
  - paginile: `app/admin/crm/page.tsx` (tabla), `app/admin/crm/[id]/page.tsx` (fișa clientului),
    `app/admin/crm/nou/page.tsx` (adăugare manuală); acțiunile în `app/admin/crm/actions.ts`;
  - validarea numelui și telefonului: `validateField` din `lib/requests.ts`.
- Textele NU se scriu direct în componente: stau în `content/ro/admin.ts`, cu tipul în `content/types.ts`
  (interfața `CrmCopy`). Adăugați acolo o secțiune nouă, de ex. `crm.document`.
- Toate textele din interfață sunt în **română**, cu adresare politicoasă („dumneavoastră”).

## 3. Cum să fie făcut

### 3.1 Pagina de încărcare — `/admin/crm/document`
- Pe tabla CRM, lângă „+ Adaugă client”, un buton „Încarcă chestionar”.
- Un câmp de fișier cu `accept="image/jpeg,image/png,image/webp,application/pdf"` (pe telefon trebuie să permită
  și camera). Limită: **10 MB**; tipurile acceptate le verificați și pe server.

### 3.2 Recunoașterea — Claude API
- Doar pe server (server action sau route handler), doar pentru administrator.
- SDK-ul oficial `@anthropic-ai/sdk`. Cheia: variabila de mediu **`ANTHROPIC_API_KEY`** (doar pe server,
  niciodată `NEXT_PUBLIC_…`). Adăugați-o, **goală**, în `.env.example`, cu un comentariu.
- Model: `claude-sonnet-5-5` (citește bine scrisul de mână). `max_tokens` mic (ex. 1024).
- Imaginea se trimite ca bloc `image` (base64), PDF-ul ca bloc `document` (base64).
- Răspuns structurat: un tool (ex. `chestionar`) cu `input_schema` și `tool_choice` forțat pe el. Câmpuri:
  - `este_chestionar` (boolean) și `motiv` (text scurt, dacă nu e chestionar);
  - `nume_parinte`, `telefon`, `nume_copil`, `varsta_copil`, `ingrijorare` (ce îl îngrijorează),
    `de_unde_a_aflat` — toate text, gol dacă nu se poate citi.
- Dacă `este_chestionar` e fals → mesaj clar în română (ex. „Fotografia nu pare a fi un chestionar completat.
  Încercați din nou cu o fotografie clară a chestionarului.”) și **nu se salvează nimic**.
- Erorile API (cheie lipsă, limită depășită, rețea) → mesaj prietenos, fără detalii tehnice pentru utilizator;
  detaliile doar în `console.error` pe server.

### 3.3 Ecranul de verificare
- Câmpurile recunoscute, **editabile**, lângă o previzualizare a documentului (imagine sau numele PDF-ului).
- Numele părintelui obligatoriu și telefonul validate cu `validateField` (telefonul poate lipsi dacă nu e pe foaie).
- Butoane: „Salvează clientul” și „Renunță”.
- Fișierul NU se urcă înainte de „Salvează” (ca să nu rămână fișiere dacă administratorul renunță).
  De exemplu: componenta client păstrează fișierul în memorie și îl trimite din nou la salvare.

### 3.4 Salvarea
- Fișier SQL nou: **`supabase/documente.sql`** (nu modificați `crm.sql`, `schema.sql`). Să poată fi rulat de mai
  multe ori fără erori. Conține:
  - un tabel `client_documents` (`id`, `client_id` → `clients`, `storage_path`, `mime_type`, `original_name`,
    `extracted jsonb` — câmpurile cum le-a dat Claude, `created_at`);
  - un bucket **privat** în Supabase Storage, ex. `documente`;
  - RLS: doar administratorul (`public.is_admin()`) citește și adaugă — atât pe `client_documents`, cât și pe
    `storage.objects` pentru acest bucket. Vizitatorii fără logare (`anon`) nu primesc nimic.
- La salvare (cu sesiunea administratorului, nu cu cheia secretă): urcați fișierul în bucket, creați clientul în
  `clients` cu `source = 'document'`, `stage = 'new'`, `name` = numele părintelui, `phone`, iar în `message` un
  rezumat lizibil (copilul, vârsta, ce îl îngrijorează, de unde a aflat); apoi rândul în `client_documents`.
  Dacă un pas eșuează, nu lăsați date pe jumătate (ștergeți fișierul urcat).
- După salvare → redirect la fișa clientului.

### 3.5 Fișa clientului
- În `app/admin/crm/[id]/page.tsx`, dacă clientul are document: un link „Deschide documentul original” care
  folosește un **link semnat** Supabase Storage, valabil câteva minute (bucket-ul rămâne privat).

## 4. Ce NU aveți voie să faceți
- Nu modificați: `app/api/cereri`, `lib/telegram.ts`, `supabase/schema.sql`, `supabase/crm.sql`, logarea, etapele
  pâlniei, pagina principală a site-ului.
- Nu puneți **nicio cheie** în cod, în `.env.example` sau în commit-uri. Nu citiți și nu afișați `.env.local`.
- Nu rulați SQL pe baza de date reală — doar scrieți `supabase/documente.sql`. Îl rulează Elena împreună cu Claude
  după verificare.
- Nu lucrați pe `main`, nu faceți merge și nu faceți push pe `main`.

## 5. Git
- Lucrați pe ramura **`orca/punctul-2-documente`**, pornită din `main` actual.
- Commit-uri mici, cu mesaje în română. Autorul: „Pislaru Elena”, cu email gol
  (`git -c user.name="Pislaru Elena" -c user.email="" commit …`).
- La final puteți face `git push -u origin orca/punctul-2-documente` (doar ramura voastră): Vercel face din ea o
  versiune „Preview” pe care o putem testa.

## 6. Verificare înainte să spuneți „gata”
- `npm run typecheck` și `npm run build` trec fără erori.
- Fără `ANTHROPIC_API_KEY` pagina nu cade: arată un mesaj că recunoașterea nu e configurată.
- Paginile noi nu se deschid fără logare de administrator (redirect la `/admin/login`).
- La final scrieți un rezumat scurt: ce fișiere ați creat sau modificat, ce trebuie rulat în Supabase, ce
  variabile de mediu trebuie adăugate în Vercel și ce n-ați putut verifica.

## 7. Modelul de chestionar (pentru test)

Elena completează de mână pe o foaie:

```
CHESTIONAR — Copilărie echilibrată
Numele părintelui: ...
Telefon: ...
Numele copilului: ...        Vârsta: ...
Ce vă îngrijorează (somn, mâncare, ecrane, școală...): ...
De unde ați aflat de noi: ...
Data: ...
```
