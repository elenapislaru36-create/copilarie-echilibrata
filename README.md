# Copilărie echilibrată

Landing despre educația și dezvoltarea armonioasă a copiilor de **3–15 ani**, organizat pe etape de vârstă (3–5, 5–7, 7–11, 11–15 ani): educație, alimentație, lectură, timpul la ecrane, somn, mișcare și joc.

## Stack tehnic

| Strat | Tehnologie | Stare |
| --- | --- | --- |
| Framework | **Next.js** (App Router) + **React** + **TypeScript** | iterația 1 |
| Stiluri | CSS simplu (`app/globals.css`), fonturi prin `next/font` (Fraunces, Nunito) | iterația 1 |
| Hosting | **Vercel** (variabile de mediu pentru Supabase și Telegram) | iterația 2 |
| Conținut | Fișiere TypeScript pe limbi (`content/ro/`) | iterația 1 |
| Bază de date și logare | **Supabase**: tabelul `requests`, RLS, Supabase Auth pentru `/admin` (`@supabase/ssr`) | iterația 2 |
| Notificări | **Telegram Bot API**, trimis de pe server (`lib/telegram.ts`) | iterația 2 |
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
  requests.ts       validarea cererilor (aceeași în browser și pe server)
  telegram.ts       mesajul trimis pe Telegram
  admin-auth.ts     verificarea administratorului
  supabase/         clienți Supabase: server (sesiune) și secret (doar server)
app/api/cereri/     ruta care primește cererile din formular
app/admin/          panoul admin: logare, listă, detalii cerere
proxy.ts            reîmprospătează sesiunea de logare pentru /admin
supabase/schema.sql tabelele, regulile RLS și administratorii
```

**Textul se editează doar în `content/ro/`.** Componentele nu conțin text fix.

## Funcționalități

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

## Cereri, panou admin și Telegram (iterația 2)

- Formular „Consultație” (`#cerere`): nume, telefon, comentariu; validare în browser și pe server; câmp-capcană anti-spam; mesaj de confirmare.
- `POST /api/cereri` salvează cererea în Supabase (cu cheia secretă, doar pe server) și trimite mesaj pe Telegram.
- `/admin`: logare cu email și parolă (Supabase Auth); doar utilizatorii din tabelul `admins` văd cererile (RLS). Listă cu cele mai noi sus, filtru după status, pagina cererii cu schimbarea statusului (nouă / în lucru / închisă).

### Configurare

1. **Supabase**: creați un proiect, apoi în *SQL Editor* rulați tot fișierul `supabase/schema.sql`.
2. În *Authentication → Users → Add user* creați administratorul (email + parolă) și rulați comanda `insert into public.admins …` de la finalul `schema.sql`. Recomandat: în *Authentication → Sign In / Providers* dezactivați înregistrarea liberă (*Allow new users to sign up*).
3. **Telegram**: creați un bot la @BotFather (`/newbot`), scrieți-i un mesaj, apoi aflați `chat_id` din `https://api.telegram.org/bot<TOKEN>/getUpdates`.
4. **Variabile de mediu** (lista în `.env.example`): local în `.env.local` (ignorat de git), pe Vercel în *Settings → Environment Variables*. Valorile reale nu se pun niciodată în cod.

## Deploy pe Vercel

1. În Vercel: **Add New → Project**, importați repository-ul de pe GitHub.
2. Adăugați cele 5 variabile din `.env.example` în *Environment Variables*.
3. **Deploy.** Fiecare push în `main` publică automat o versiune nouă.

> Versiunea veche, statică, de pe GitHub Pages (https://elenapislaru36-create.github.io/copilarie-echilibrata/) nu mai este actualizată: formularul și panoul admin au nevoie de server.

## Idei pentru mai departe

- conturi pentru părinți și salvarea checklist-ului în cont, în locul `localStorage`;
- conținutul (etape, FAQ) mutat în tabele; tipurile din `content/types.ts` sunt gândite ca schemă de pornire.

## Adăugarea limbii engleze

1. Creați `content/en/` cu aceeași structură ca `content/ro/`; TypeScript verifică să nu lipsească niciun text.
2. Adăugați `"en"` în `locales` și în `dictionaries` din `lib/i18n.ts`.
3. Mutați pagina în `app/[locale]/` și generați rutele `/ro` și `/en` (cu `generateStaticParams`), plus un selector de limbă în antet.
