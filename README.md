# Copilărie echilibrată

Landing despre educația și dezvoltarea armonioasă a copiilor de **3–15 ani**, organizat pe etape de vârstă (3–5, 5–7, 7–11, 11–15 ani): educație, alimentație, lectură, timpul la ecrane, somn, mișcare și joc.

## Stack tehnic

| Strat | Tehnologie | Stare |
| --- | --- | --- |
| Framework | **Next.js** (App Router) + **React** + **TypeScript** | iterația 1 |
| Stiluri | CSS simplu (`app/globals.css`), fonturi prin `next/font` (Fraunces, Nunito) | iterația 1 |
| Hosting | **Vercel** (fără configurare specială) | iterația 1 |
| Conținut | Fișiere TypeScript pe limbi (`content/ro/`) | iterația 1 |
| Bază de date | **Supabase** (`@supabase/supabase-js`, client în `lib/supabase/client.ts`) | prevăzut, **nefolosit** încă |
| Limbi | Română acum; **engleză** în iterația următoare | structura e pregătită |

## Pornire locală

Cerințe: Node.js ≥ 20.9.

```powershell
npm install
npm run dev
```

Site-ul pornește la http://localhost:3000.

Alte comenzi:

- `npm run build` construiește versiunea de producție (la fel ca pe Vercel);
- `npm run typecheck` verifică tipurile TypeScript.

## Structura proiectului

```
app/
  layout.tsx        fonturi, metadate, <html lang>
  page.tsx          pagina principală (compune secțiunile)
  globals.css       design: culori, tipografie, layout responsive
  icon.svg          favicon
components/         secțiunile paginii (Hero, StageExplorer, DailyChecklist, Faq…)
content/
  types.ts          tipurile conținutului (viitoarea schemă de date)
  ro/               tot textul în română: etape, piloni, principii, FAQ, texte UI
lib/
  i18n.ts           alegerea dicționarului pe limbă
  format.ts         șabloane de tipul "{done} din {total}"
  supabase/client.ts  clientul Supabase (iterația 2)
```

**Textul se editează doar în `content/ro/`.** Componentele nu conțin text fix.

## Funcționalități (iterația 1)

- Hero și selector rapid de vârstă (carduri care deschid etapa dorită).
- Cei 4 piloni: Educație, Alimentație, Lectură și cărți, Timp la ecrane și echilibru zilnic.
- Principii-cheie.
- Explorator pe etape: taburi accesibile (tastatură), repere rapide (somn, mișcare, ecrane, lectură), filtru pe categorii.
- Pe fiecare etapă: nutrienți-cheie, alimente de limitat și 3 rețete simple (carduri expandabile), recomandări concrete de cărți pe „rafturi” expandabile, repere de timp la ecrane (divertisment vs. școală) și trimiteri la ghidurile pe care se bazează.
- Secțiunea „Surse și standarde de referință” (`#surse`): OMS, AAP, UNICEF/UNESCO, Farfuria sănătoasă pentru copii (Harvard), cu linkuri la documentele originale (`content/ro/sources.ts`).
- Checklist zilnic pe etape, cu progres; se salvează în `localStorage` și se resetează automat în fiecare zi.
- FAQ cu filtru pe teme.
- Linkuri directe către etape: `/#etapa-3-5`, `/#etapa-5-7`, `/#etapa-7-11`, `/#etapa-11-15`.
- Notă discretă: informațiile sunt orientative și nu înlocuiesc sfatul specialistului.

## Publicare temporară pe GitHub Pages

Până la activarea contului Vercel, site-ul e publicat ca export static pe GitHub Pages:
https://elenapislaru36-create.github.io/copilarie-echilibrata/

- `npm run deploy:pages` — construiește exportul static (`GITHUB_PAGES=1`, sub-calea `/copilarie-echilibrata`) și îl împinge pe ramura `gh-pages`. Rulați-l după fiecare modificare publicată pe `main`.
- Setarea e activă doar cu `GITHUB_PAGES=1`; build-ul obișnuit și Vercel nu sunt afectate.

## Deploy pe Vercel

1. Urcați proiectul într-un repository Git (GitHub, GitLab sau Bitbucket).
2. În Vercel: **Add New → Project**, importați repository-ul.
3. Framework-ul este detectat automat (Next.js); nu trebuie schimbat nimic.
4. **Deploy.** Fiecare push în ramura principală publică automat o versiune nouă.

În iterația 1 nu sunt necesare variabile de mediu.

## Supabase (iterația 2)

Clientul există deja, dar nu este importat nicăieri, iar site-ul funcționează fără el.

1. Creați un proiect în Supabase.
2. Copiați `.env.example` în `.env.local` și completați `NEXT_PUBLIC_SUPABASE_URL` și `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API).
3. Pe Vercel adăugați aceleași variabile în **Settings → Environment Variables** (sau folosiți integrarea oficială Supabase din Vercel Marketplace).
4. Folosiți `getSupabaseClient()` din `lib/supabase/client.ts` (returnează `null` dacă variabilele lipsesc).

Idei pentru iterația 2:

- conturi pentru părinți și salvarea checklist-ului în cont, în locul `localStorage`;
- conținutul (etape, FAQ) mutat în tabele; tipurile din `content/types.ts` sunt gândite ca schemă de pornire;
- abonare la newsletter și formular de întrebări de la părinți.

## Adăugarea limbii engleze

1. Creați `content/en/` cu aceeași structură ca `content/ro/`; TypeScript verifică să nu lipsească niciun text.
2. Adăugați `"en"` în `locales` și în `dictionaries` din `lib/i18n.ts`.
3. Mutați pagina în `app/[locale]/` și generați rutele `/ro` și `/en` (cu `generateStaticParams`), plus un selector de limbă în antet.
