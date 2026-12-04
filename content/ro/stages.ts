import type { Stage } from "@/content/types";

export const stages: Stage[] = [
  /* ───────────────────────────── 3–5 ani ───────────────────────────── */
  {
    id: "3-5",
    range: "3–5 ani",
    name: "Grădiniță timpurie și mijlocie",
    shortName: "Grădiniță",
    tagline: "Învățare prin joc, limbaj bogat, primele gesturi de autonomie și multe povești.",
    summary:
      "Copilul descoperă lumea cu tot corpul: atinge, gustă, aleargă și întreabă „de ce?” de zeci de ori pe zi. Jocul este principalul lui mod de a învăța, iar relația caldă cu adulții îi oferă siguranța de care are nevoie ca să exploreze.",
    focus: ["Joc liber și senzorial", "Limbaj și vocabular", "Autonomie de bază", "Recunoașterea emoțiilor"],
    glance: [
      { icon: "moon", label: "Somn", value: "10–13 ore pe zi, inclusiv somnul de prânz" },
      { icon: "activity", label: "Mișcare", value: "Aproximativ 3 ore de activitate, din care cel puțin 1 oră mai energică" },
      { icon: "screen", label: "Ecrane", value: "Cel mult 1 oră pe zi, împreună cu un adult; mai puțin este și mai bine" },
      { icon: "book", label: "Lectură", value: "O poveste în fiecare zi, 10–20 de minute" },
    ],
    categories: {
      education: {
        intro:
          "La această vârstă, creierul se dezvoltă cel mai bine prin joc, repetiție și conversație. Nu este nevoie de „lecții”: copilul învață când se joacă, când ajută la treburile casei și când i se vorbește mult și cu blândețe.",
        groups: [
          {
            title: "Abilități-cheie",
            items: [
              "Vocabular în creștere rapidă și propoziții tot mai complexe",
              "Recunoașterea și numirea emoțiilor de bază: bucurie, tristețe, furie, frică",
              "Motricitate fină: tăiat cu foarfeca, înșirat mărgele, desenat forme simple",
              "Autonomie de bază: se îmbracă parțial singur, mănâncă singur, strânge jucăriile cu ajutor",
              "Primele jocuri cu alți copii: așteptarea rândului, împărțirea jucăriilor",
            ],
          },
          {
            title: "Cum învață",
            items: [
              "Prin joc liber și senzorial: nisip, apă, plastilină, frunze, aluat",
              "Prin imitație: copiază ce văd la adulți, inclusiv tonul vocii și reacțiile",
              "Prin repetiție: aceeași poveste sau același joc de multe ori este normal și util",
              "Prin întrebări: „de ce?” este motorul curiozității, nu un test de răbdare",
            ],
          },
          {
            title: "Activități recomandate",
            items: [
              "Joc de rol: de-a magazinul, de-a doctorul, de-a gătitul",
              "Construcții cu cuburi și piese mari",
              "Sortare după culoare, formă sau mărime (nasturi, legume, șosete)",
              "Cântece, rime și jocuri cu degetele",
              "Plimbări „de explorare”: adunat pietricele, frunze, conuri",
              "Mici sarcini în casă: udatul florilor, așezatul șervețelelor pe masă",
            ],
          },
        ],
        tip: "Descrieți cu voce tare ce faceți împreună („Acum spălăm roșiile, sunt rotunde și reci”). Este una dintre cele mai simple și eficiente modalități de a îmbogăți vocabularul copilului.",
      },
      nutrition: {
        intro:
          "Gusturile se formează acum, iar teama de alimente noi (neofobia alimentară) este o etapă firească. Rolul adultului este să ofere mâncare variată, la ore regulate; copilul decide cât mănâncă din ce i se oferă.",
        groups: [
          {
            title: "Principii",
            items: [
              "3 mese principale și 1–2 gustări, la ore relativ constante",
              "Apa ca băutură principală; sucurile și băuturile îndulcite doar ocazional",
              "Porții mici, cu posibilitatea de a cere încă",
              "Un aliment nou poate avea nevoie de 10–15 încercări până este acceptat",
              "Mâncarea nu se folosește ca recompensă sau pedeapsă",
            ],
          },
          {
            title: "Mese și gustări orientative",
            items: [
              "Mic dejun: terci de ovăz cu fructe; ou cu pâine integrală și castravete",
              "Gustare: fruct tăiat, iaurt simplu, legume crude cu hummus",
              "Prânz: supă sau ciorbă, carne ori pește cu legume și o garnitură",
              "Cină: omletă cu legume, paste cu sos de roșii, mămăligă cu brânză",
            ],
          },
          {
            title: "Relația sănătoasă cu mâncarea",
            items: [
              "Mâncați împreună, la masă, fără ecrane",
              "Implicați copilul: spălat legume, amestecat, pus în farfurie",
              "Nu insistați cu „încă o lingură”: foamea și sațietatea sunt semnale de respectat",
              "Vorbiți despre gust, culoare și textură, nu despre mâncare „bună” sau „rea”",
            ],
          },
        ],
        tip: "Puneți în farfurie un aliment nou alături de unul cunoscut și îndrăgit. Presiunea scade, curiozitatea crește.",
      },
      reading: {
        intro:
          "Cititul împreună este un moment de apropiere, nu o lecție. Copilul descoperă că poveștile aduc bucurie, liniște și cuvinte noi.",
        groups: [
          {
            title: "Cărți potrivite vârstei",
            items: [
              "Cărți ilustrate cu text scurt și imagini mari",
              "Cărți cu rime și repetiții, pe care copilul le „citește” împreună cu dumneavoastră",
              "Cărți cartonate, cu clapete, texturi sau detalii de căutat",
              "Povești despre situații familiare: grădinița, un frățior nou, frica de întuneric",
              "Basme scurte și fabule simple",
            ],
          },
          {
            title: "Cum încurajăm cititul fără presiune",
            items: [
              "O poveste în fiecare seară, ca parte din rutina de somn",
              "Lăsați copilul să aleagă cartea, chiar dacă o alege a zecea oară",
              "Opriți-vă la imagini: „Ce crezi că simte ursulețul?”",
              "Schimbați vocea pentru fiecare personaj și faceți lectura vie",
              "Țineți cărțile la îndemână, pe un raft jos, nu doar sus în bibliotecă",
            ],
          },
        ],
        tip: "Mergeți împreună la biblioteca din cartier sau la colțul de cărți al librăriei. Alegerea unei cărți devine o mică aventură.",
      },
      screens: {
        intro:
          "Copiii mici învață cel mai bine din interacțiuni reale. Ecranul nu este „interzis”, dar trebuie să rămână excepția, nu fundalul zilei.",
        groups: [
          {
            title: "Repere orientative",
            items: [
              "Cel mult 1 oră pe zi de ecran; mai puțin este și mai bine",
              "Conținut cu ritm lent și calm, fără reclame",
              "Vizionare împreună, cu discuții despre ce vedeți",
              "Fără ecrane la masă și în ultima oră înainte de somn",
            ],
          },
          {
            title: "Reguli practice",
            items: [
              "Anunțați dinainte: „Ne uităm la două episoade, apoi mergem la baie”",
              "Folosiți ca semnal clar un cronometru vizual sau sfârșitul episodului",
              "Evitați ecranul ca metodă principală de calmare sau în timpul mesei",
              "Televizorul nu rămâne pornit „pe fundal”",
            ],
          },
          {
            title: "Alternative offline",
            items: [
              "Plastilină, pictură cu degetele, colaje",
              "Cuburi, trenulețe, piese mari de construcție",
              "Joacă în parc: alergat, sărit, cățărat",
              "Puzzle-uri simple și jocuri de memorie cu imagini",
              "Muzică, dans și instrumente improvizate din cratițe",
            ],
          },
          {
            title: "Echilibru zilnic",
            items: [
              "Mult timp de joacă afară, în fiecare zi, pe orice vreme potrivită",
              "Somn de prânz sau o pauză liniștită, dacă nu mai doarme ziua",
              "Ora de culcare constantă, cu o rutină previzibilă",
            ],
          },
        ],
        tip: "Pregătiți o „cutie de liniște” cu câteva activități simple (creioane, autocolante, o carte) pentru momentele în care ați fi tentați să dați telefonul.",
      },
    },
    checklist: [
      {
        icon: "sun",
        moment: "Dimineața",
        items: [
          "Trezire la aproximativ aceeași oră",
          "Mic dejun la masă, împreună",
          "Copilul s-a îmbrăcat singur, cu ajutor la nevoie",
        ],
      },
      {
        icon: "activity",
        moment: "Peste zi",
        items: [
          "Cel puțin 1–2 ore de joacă în aer liber",
          "Timp de joc liber, nestructurat",
          "Apă oferită regulat",
        ],
      },
      {
        icon: "moon",
        moment: "Seara",
        items: [
          "Cină fără ecrane",
          "Rutina de seară: baie, pijama, dinți",
          "O poveste citită împreună",
          "Culcare la ora obișnuită",
        ],
      },
      {
        icon: "heart",
        moment: "Conectare",
        items: [
          "10–15 minute de joacă unu-la-unu cu un adult",
          "Am numit împreună o emoție trăită azi",
        ],
      },
    ],
  },

  /* ───────────────────────────── 5–7 ani ───────────────────────────── */
  {
    id: "5-7",
    range: "5–7 ani",
    name: "Pregătirea pentru școală · Clasa pregătitoare",
    shortName: "Pregătitoare",
    tagline: "Atenție, răbdare și curiozitate: pregătirea blândă pentru școală.",
    summary:
      "Este perioada trecerii de la grădiniță la școală. Atenția, răbdarea și capacitatea de a urma reguli cresc, dar jocul rămâne esențial. A fi pregătit pentru școală înseamnă mai ales maturitate emoțională și autonomie, nu doar litere și cifre.",
    focus: ["Atenție și memorie de lucru", "Răbdare și autocontrol", "Cifre, litere și logică prin joc", "Autonomie"],
    glance: [
      { icon: "moon", label: "Somn", value: "10–12 ore pe noapte, la ore constante" },
      { icon: "activity", label: "Mișcare", value: "Cel puțin 60 de minute pe zi de mișcare activă, cât mai mult afară" },
      { icon: "screen", label: "Ecrane", value: "Aproximativ 1 oră în zilele de școală, cu reguli clare" },
      { icon: "book", label: "Lectură", value: "15–20 de minute pe zi de lectură împreună" },
    ],
    categories: {
      education: {
        intro:
          "Pregătirea pentru școală nu înseamnă grăbirea scrisului și cititului. Copilul are nevoie să se poată concentra, să aștepte, să ceară ajutor și să-și gestioneze frustrarea; acestea se exersează cel mai bine tot prin joc.",
        groups: [
          {
            title: "Abilități-cheie",
            items: [
              "Atenție susținută 10–20 de minute pe o activitate",
              "Memorie de lucru: urmează instrucțiuni în 2–3 pași",
              "Răbdare: așteaptă rândul, termină ce a început",
              "Recunoașterea literelor și a sunetelor, numărare, comparații de cantități",
              "Exprimarea nevoilor și a emoțiilor în cuvinte; cererea de ajutor",
            ],
          },
          {
            title: "Cum învață",
            items: [
              "Prin jocuri cu reguli simple, în care se exersează și câștigul, și pierderea",
              "Prin experiențe concrete: numără nasturi, cântăresc fructe, măsoară cu pasul",
              "Prin povești și conversații de tipul „Ce s-ar întâmpla dacă…?”",
              "Prin mișcare: mulți copii învață mai bine când este implicat și corpul",
            ],
          },
          {
            title: "Activități recomandate",
            items: [
              "Jocuri de memorie, domino, „Nu te supăra, frate”",
              "Litere din plastilină, scrise în nisip sau cu degetul pe spate",
              "Gătit împreună: citim rețeta, numărăm, măsurăm",
              "Labirinturi, puzzle-uri de 50–100 de piese, construcții după model",
              "Jocuri de tipul „Simon spune” pentru atenție și autocontrol",
              "Responsabilități mici: ghiozdanul pregătit, hainele pentru a doua zi",
            ],
          },
        ],
        tip: "Un copil care se poate concentra, poate aștepta și știe să ceară ajutor este mai pregătit pentru școală decât unul care citește devreme, dar se frustrează ușor.",
      },
      nutrition: {
        intro:
          "Odată cu programul școlar, mesele devin mai structurate. Un mic dejun consistent și o hidratare bună susțin direct atenția și buna dispoziție la ore.",
        groups: [
          {
            title: "Principii",
            items: [
              "Mic dejun în fiecare zi, cu proteine și cereale integrale",
              "Apă la îndemână: o sticluță proprie la școală",
              "Pachețel simplu și sățios, fără dulciuri în fiecare zi",
              "Fructe și legume la fiecare masă, în culori diferite",
              "Dulciurile rămân ocazionale și nu devin recompensă",
            ],
          },
          {
            title: "Mese și gustări orientative",
            items: [
              "Mic dejun: pâine integrală cu brânză și roșii; iaurt cu fulgi de ovăz și fructe",
              "Pachețel: sandviș cu ou sau curcan, bastonașe de morcov, un fruct",
              "Gustare după școală: măr cu unt de arahide, lapte, câteva nuci (sub supraveghere)",
              "Cină: tocăniță de legume cu carne, pește la cuptor cu cartofi, fasole",
            ],
          },
          {
            title: "Relația sănătoasă cu mâncarea",
            items: [
              "Copilul poate ajuta la pregătirea propriului pachețel",
              "Vorbiți despre „alimente care ne dau energie multă vreme”, nu despre alimente „bune” și „rele”",
              "Respectați senzația lui de foame și de sațietate",
              "Evitați comentariile despre corp și greutate",
            ],
          },
        ],
        tip: "Pregătiți seara, împreună, pachețelul și sticla de apă. Este un exercițiu de autonomie și reduce agitația de dimineață.",
      },
      reading: {
        intro:
          "Mulți copii încep să descifreze literele, dar plăcerea de a asculta povești rămâne la fel de importantă. Lectura dialogată construiește înțelegerea, nu doar citirea literelor.",
        groups: [
          {
            title: "Cărți potrivite vârstei",
            items: [
              "Cărți cu capitole scurte, citite pe parcursul mai multor seri",
              "Cărți ilustrate cu povești mai complexe și cu umor",
              "Primele cărți pentru cititori începători, cu litere mari",
              "Enciclopedii ilustrate pe temele preferate: dinozauri, spațiu, animale",
              "Basme clasice și povești populare",
            ],
          },
          {
            title: "Cum încurajăm cititul fără presiune",
            items: [
              "Lectură dialogată, cu întrebări deschise: „De ce crezi că a făcut asta?”",
              "Citiți pe rând: copilul citește un cuvânt sau o propoziție, adultul restul",
              "Nu corectați fiecare greșeală; păstrați fluxul și plăcerea",
              "Lăsați loc și pentru cărți „ușoare” sau benzi desenate: contează bucuria",
              "Lăsați copilul să vă vadă și pe dumneavoastră citind",
            ],
          },
        ],
        tip: "Opriți lectura într-un moment palpitant și lăsați copilul să ghicească ce urmează. Așa se naște dorința de „încă un capitol”.",
      },
      screens: {
        intro:
          "Este momentul potrivit pentru reguli de familie mai clare. Copilul înțelege acum explicațiile, iar limitele previzibile reduc conflictele.",
        groups: [
          {
            title: "Repere orientative",
            items: [
              "Aproximativ o oră pe zi în zilele de școală, după teme și joacă afară",
              "Conținut potrivit vârstei, ales împreună",
              "Fără ecrane în dormitor",
              "Fără ecrane cu o oră înainte de culcare",
            ],
          },
          {
            title: "Reguli practice",
            items: [
              "Stabiliți împreună „planul de ecrane” al familiei și afișați-l",
              "Ecranul vine după mișcare și joacă, nu înainte",
              "Anunțați cu 5 minute înainte de oprire",
              "Toți adulții care îngrijesc copilul respectă aceleași reguli",
            ],
          },
          {
            title: "Alternative offline",
            items: [
              "Bicicletă, trotinetă, role, înot",
              "Jocuri de societate simple, cărți de joc",
              "Construcții cu piese mici, origami, modelaj",
              "Grădinărit, plimbări în natură, observarea insectelor",
              "Teatru de păpuși făcut acasă",
            ],
          },
          {
            title: "Echilibru zilnic",
            items: [
              "Cel puțin o oră de mișcare activă pe zi, cât mai mult afară",
              "10–12 ore de somn, la ore constante",
              "Timp liber nestructurat: plictiseala stimulează creativitatea",
            ],
          },
        ],
        tip: "Desenați împreună un „semafor al ecranelor”: verde înseamnă momentele potrivite, roșu înseamnă masa, ora de culcare și timpul de teme.",
      },
    },
    checklist: [
      {
        icon: "sun",
        moment: "Dimineața",
        items: [
          "Mic dejun consistent, fără grabă",
          "Ghiozdanul verificat (pregătit de seara)",
          "Sticla de apă în ghiozdan",
        ],
      },
      {
        icon: "activity",
        moment: "Peste zi",
        items: [
          "Cel puțin 60 de minute de mișcare",
          "Timp de joc liber",
          "O mică responsabilitate în casă",
        ],
      },
      {
        icon: "moon",
        moment: "Seara",
        items: [
          "Cină împreună, fără ecrane",
          "Ecranele închise cu o oră înainte de somn",
          "15–20 de minute de lectură dialogată",
          "Hainele pentru mâine pregătite",
        ],
      },
      {
        icon: "heart",
        moment: "Conectare",
        items: [
          "Am întrebat: „Ce te-a făcut să râzi azi?”",
          "Am lăudat efortul, nu doar rezultatul",
        ],
      },
    ],
  },

  /* ───────────────────────────── 7–11 ani ───────────────────────────── */
  {
    id: "7-11",
    range: "7–11 ani",
    name: "Ciclul primar",
    shortName: "Ciclul primar",
    tagline: "Obiceiuri de studiu, gândire critică, lectură independentă și reguli clare.",
    summary:
      "Copilul devine tot mai capabil să lucreze independent, să-și planifice timpul și să gândească logic. Este vârsta curiozității „științifice”, a hobby-urilor și a prieteniilor importante. Adultul trece treptat de la a face în locul copilului la a-l sprijini.",
    focus: ["Metode de studiu", "Organizarea temelor", "Gândire critică", "Prietenii și lucru în echipă"],
    glance: [
      { icon: "moon", label: "Somn", value: "9–12 ore pe noapte" },
      { icon: "activity", label: "Mișcare", value: "În medie 60 de minute pe zi de activitate moderată sau intensă" },
      { icon: "screen", label: "Ecrane", value: "Orientativ, cel mult 2 ore pe zi pentru divertisment" },
      { icon: "book", label: "Lectură", value: "20–30 de minute pe zi de lectură independentă" },
    ],
    categories: {
      education: {
        intro:
          "Școala aduce teme, note și comparații. Scopul este ca un copil să-și construiască obiceiuri bune de lucru și încredere în propriile puteri, nu doar rezultate bune.",
        groups: [
          {
            title: "Abilități-cheie",
            items: [
              "Citire fluentă și înțelegerea textului",
              "Organizarea temelor și a ghiozdanului",
              "Gândire logică și rezolvare de probleme",
              "Gândire critică: „De unde știm asta?”, „Ce dovezi avem?”",
              "Lucru în echipă, negociere, rezolvarea conflictelor dintre colegi",
            ],
          },
          {
            title: "Metode de studiu",
            items: [
              "Un loc fix, luminos și liniștit pentru teme",
              "Sesiuni scurte, de 20–30 de minute, cu pauze de mișcare",
              "Se începe cu sarcina cea mai grea, cât energia este mare",
              "Copilul explică lecția cu voce tare, „ca pentru un coleg”",
              "Hărți mentale, desene și culori pentru a structura informația",
              "Adultul este disponibil, dar nu face tema în locul copilului",
            ],
          },
          {
            title: "Activități recomandate",
            items: [
              "Experimente simple acasă: vulcan cu bicarbonat, cristale de sare",
              "Jocuri de strategie: șah, Rummy, jocuri de societate cooperative",
              "Colecții și hobby-uri: pietre, timbre, desen, construcții tehnice",
              "Proiecte pe teme alese de copil: un afiș despre planete, un jurnal al plantelor",
              "Vizite la muzee, grădini botanice și ateliere",
            ],
          },
        ],
        tip: "Întrebați „Ce ai încercat până acum?” înainte de a da răspunsul. Așa copilul învață că poate rezolva singur mai mult decât crede.",
      },
      nutrition: {
        intro:
          "Energia și concentrarea pe parcursul zilei de școală depind mult de regularitatea meselor. Copiii încep să facă alegeri singuri, așa că acum e momentul să înțeleagă de ce contează ce mănâncă.",
        groups: [
          {
            title: "Principii",
            items: [
              "Farfuria echilibrată: jumătate legume și fructe, un sfert cereale (de preferat integrale), un sfert proteine",
              "Mic dejun cu proteine, pentru energie constantă până la prânz",
              "Gustări planificate, nu ronțăit continuu",
              "Calciu (lactate sau alternative) și fier (carne, leguminoase, verdețuri)",
              "Apă în loc de sucuri; băuturile energizante nu sunt pentru copii",
            ],
          },
          {
            title: "Mese și gustări orientative",
            items: [
              "Mic dejun: omletă cu legume și pâine integrală; terci cu nuci și fructe",
              "Pachețel: lipie cu pui și legume, salată de paste cu ton și porumb",
              "Gustare după școală: iaurt cu fructe, biscuiți integrali cu brânză",
              "Cină: pește cu legume la cuptor, chiftele cu piure și salată, linte cu orez",
            ],
          },
          {
            title: "Relația sănătoasă cu mâncarea",
            items: [
              "Implicați copilul în planificarea meniului săptămânal",
              "Gătiți împreună rețete simple pe care le poate face apoi singur",
              "Discutați despre reclame și ambalaje: ce promit și ce conțin de fapt",
              "Evitați etichete precum „gras”, „slab”, „mănânci prea mult”",
            ],
          },
        ],
        tip: "Lăsați copilul să aleagă și să pregătească, cu ajutor, o cină pe săptămână. Îi crește autonomia și interesul pentru mâncarea variată.",
      },
      reading: {
        intro:
          "Copilul trece de la „învăț să citesc” la „citesc ca să aflu și să mă bucur”. Varietatea genurilor și libertatea de a alege hrănesc plăcerea de a citi.",
        groups: [
          {
            title: "Genuri recomandate",
            items: [
              "Aventură și mister: detectivi, comori, călătorii",
              "Fantasy și basme moderne",
              "Cărți cu umor și jurnale ilustrate",
              "Benzi desenate și romane grafice",
              "Cărți despre știință, natură, istorie și biografii pentru copii",
              "Poezie pentru copii",
            ],
          },
          {
            title: "Cum încurajăm cititul fără presiune",
            items: [
              "20–30 de minute de lectură zilnic, ca obicei, nu ca pedeapsă",
              "Permis la bibliotecă și vizite regulate",
              "Citiți aceeași carte și discutați-o „ca la un club de carte”",
              "Acceptați recitirea cărților preferate: așa crește fluența",
              "Cărțile audio sunt și ele lectură, mai ales pe drum",
              "Nu transformați fiecare carte într-o fișă de lectură",
            ],
          },
        ],
        tip: "Dacă un copil vrea să lase o carte după 20–30 de pagini, este în regulă. Scopul este să descopere ce îi place, nu să termine orice carte.",
      },
      screens: {
        intro:
          "Apar jocurile video, tableta proprie, poate primul telefon. Regulile clare, explicate și discutate împreună funcționează mai bine decât interdicția totală sau lipsa oricăror limite.",
        groups: [
          {
            title: "Repere orientative",
            items: [
              "Orientativ, cel mult 2 ore pe zi de ecran pentru divertisment",
              "Jocuri și aplicații potrivite vârstei (verificați clasificarea PEGI)",
              "Zone fără ecrane: masa și dormitorul",
              "Telefonul și tableta se încarcă noaptea în afara dormitorului",
            ],
          },
          {
            title: "Reguli practice",
            items: [
              "Un „plan media” al familiei, scris și semnat împreună",
              "Întâi temele, mișcarea și treburile, apoi ecranul",
              "Controlul parental este o plasă de siguranță, nu un înlocuitor al discuțiilor",
              "Jucați-vă uneori împreună jocurile lui ca să înțelegeți ce îl atrage",
              "Vorbiți deschis despre siguranța online: date personale, străini, ce face dacă vede ceva neplăcut",
            ],
          },
          {
            title: "Alternative offline",
            items: [
              "Sport în echipă, dans, arte marțiale, înot",
              "Jocuri de societate de strategie",
              "Construcții, robotică simplă, kituri de electronică pentru copii",
              "Desen, benzi desenate proprii, muzică",
              "Drumeții, cercetași, tabere",
            ],
          },
          {
            title: "Echilibru zilnic",
            items: [
              "Cel puțin 60 de minute de mișcare pe zi",
              "9–12 ore de somn",
              "Activități extrașcolare cu pauze reale: nu orice zi trebuie umplută",
            ],
          },
        ],
        tip: "Țineți un „coș de telefoane” la intrarea în bucătărie. La masă, toată familia își lasă acolo dispozitivele, adulții primii.",
      },
    },
    checklist: [
      {
        icon: "sun",
        moment: "Dimineața",
        items: [
          "Mic dejun cu proteine",
          "Ghiozdanul pregătit de seara, după orar",
          "Sticla de apă și pachețelul",
        ],
      },
      {
        icon: "clock",
        moment: "După școală",
        items: [
          "Pauză de mișcare sau joacă înainte de teme",
          "Teme în sesiuni scurte, cu pauze",
          "Cel puțin 60 de minute de activitate fizică",
        ],
      },
      {
        icon: "moon",
        moment: "Seara",
        items: [
          "Masă împreună, fără telefoane",
          "Dispozitivele scoase din dormitor",
          "20–30 de minute de lectură",
          "Culcare la o oră constantă",
        ],
      },
      {
        icon: "heart",
        moment: "Conectare",
        items: [
          "Am vorbit despre ceva interesant aflat azi",
          "Copilul a avut timp liber, ales de el",
        ],
      },
    ],
  },

  /* ───────────────────────────── 11–15 ani ───────────────────────────── */
  {
    id: "11-15",
    range: "11–15 ani",
    name: "Gimnaziu · Preadolescență",
    shortName: "Gimnaziu",
    tagline: "Gândire abstractă, responsabilitate, igienă digitală și încredere.",
    summary:
      "Corpul, emoțiile și relațiile se schimbă rapid. Gândirea devine abstractă, nevoia de independență crește, iar prietenii capătă o importanță uriașă. Rolul părintelui se transformă: mai puțin control, mai mult dialog, încredere și limite negociate.",
    focus: ["Gândire abstractă", "Responsabilitate personală", "Gestionarea timpului și a stresului", "Identitate și valori"],
    glance: [
      { icon: "moon", label: "Somn", value: "9–12 ore până la 12 ani, apoi 8–10 ore" },
      { icon: "activity", label: "Mișcare", value: "60 de minute pe zi, plus activități de forță de 3 ori pe săptămână" },
      { icon: "screen", label: "Ecrane", value: "Limite negociate, bazate pe încredere; fără dispozitive noaptea" },
      { icon: "book", label: "Lectură", value: "30 de minute sau mai mult pe zi, din plăcere" },
    ],
    categories: {
      education: {
        intro:
          "Preadolescentul poate analiza, argumenta și planifica pe termen mai lung. Are nevoie de autonomie reală, dar și de un adult disponibil, care nu dramatizează greșelile.",
        groups: [
          {
            title: "Abilități-cheie",
            items: [
              "Gândire abstractă și argumentare: își susține opinia și o poate schimba pe baza dovezilor",
              "Planificare pe termen mediu: proiecte, teste, evaluări",
              "Responsabilitate personală pentru teme, materiale și termene",
              "Gestionarea stresului și a emoțiilor intense",
              "Empatie, valori proprii, gândire etică",
            ],
          },
          {
            title: "Gestionarea timpului și a stresului",
            items: [
              "O agendă sau un calendar (pe hârtie ori digital) pentru teme și teste",
              "Sarcinile mari, împărțite în pași mici, cu termene intermediare",
              "Tehnica Pomodoro: 25 de minute de lucru, 5 minute de pauză",
              "Somnul, mișcarea și pauzele fac parte din învățare, nu sunt „timp pierdut”",
              "Greșeala, privită ca parte firească a învățării",
              "Atenție la semnele de suprasolicitare: iritabilitate, insomnie, retragere",
            ],
          },
          {
            title: "Activități recomandate",
            items: [
              "Dezbateri în familie pe teme de actualitate",
              "Voluntariat și proiecte în comunitate",
              "Cluburi de știință, robotică, teatru, jurnalism școlar",
              "O abilitate nouă, aleasă de el: un instrument, programare, gătit",
              "Responsabilități reale: bugetul unei ieșiri, organizarea unei zile în familie",
            ],
          },
        ],
        tip: "Ascultați mai mult decât sfătuiți. Întrebarea „Vrei doar să te ascult sau vrei și o idee?” deschide multe conversații.",
      },
      nutrition: {
        intro:
          "Puseul de creștere aduce nevoi nutriționale mai mari și, uneori, o foame care pare fără sfârșit. Este și vârsta la care imaginea corporală devine sensibilă, așa că tonul discuțiilor despre mâncare contează enorm.",
        groups: [
          {
            title: "Principii",
            items: [
              "Mese regulate, inclusiv micul dejun, chiar și în zilele aglomerate",
              "Mai mult calciu și vitamina D pentru oase",
              "Fier, important mai ales pentru fete după apariția menstruației",
              "Proteine la fiecare masă, pentru creștere și refacere",
              "Hidratare bună, mai ales la sport; băuturile energizante nu sunt recomandate",
            ],
          },
          {
            title: "Mese și gustări orientative",
            items: [
              "Mic dejun: sandviș cald cu ou și legume; iaurt grecesc cu ovăz, nuci și fructe",
              "Gustare la școală: un fruct, nuci, batoane de casă cu ovăz",
              "Prânz sau cină: paste integrale cu carne tocată și legume, pui cu orez și salată, ciorbă de legume cu fasole",
              "După sport: lapte sau iaurt cu o banană, un sandviș",
            ],
          },
          {
            title: "Relația sănătoasă cu mâncarea",
            items: [
              "Fără comentarii despre greutate, forma corpului sau „diete”",
              "Discutați critic despre imaginile „perfecte” de pe rețelele sociale",
              "Încurajați-l să-și gătească singur mese simple",
              "Fiți atenți la schimbări bruște (mese sărite constant, restricții severe, preocupare excesivă pentru greutate); în aceste situații cereți sfatul unui specialist",
            ],
          },
        ],
        tip: "Mesele în familie rămân importante și la această vârstă. Chiar și 3–4 cine împreună pe săptămână sunt un spațiu valoros de conectare.",
      },
      reading: {
        intro:
          "Unii preadolescenți devin cititori pasionați, alții se îndepărtează de cărți, iar ambele situații sunt normale. Cheia este libertatea de a alege și legătura cu interesele lor reale.",
        groups: [
          {
            title: "Lectură de profunzime",
            items: [
              "Ficțiune pentru adolescenți: aventură, distopii, povești despre prietenie și maturizare",
              "Clasici accesibili, citiți și discutați împreună",
              "Non-ficțiune: știință populară, istorie, tehnologie, psihologie pe înțelesul tinerilor",
              "Biografii și memorii ale unor oameni care îi inspiră",
              "Poezie, teatru, romane grafice pentru adolescenți",
            ],
          },
          {
            title: "Cum încurajăm cititul fără presiune",
            items: [
              "Cărți legate de pasiunile lor: sport, muzică, jocuri, știință",
              "Discuții de la egal la egal despre ce citesc, fără „morala poveștii”",
              "Lectură în format digital sau audio, dacă așa citesc mai ușor",
              "Cluburi de carte la școală sau la bibliotecă",
              "Cărți primite cadou, alese chiar de ei din librărie",
              "Exemplul adulților: o seară de lectură în familie, fiecare cu cartea lui",
            ],
          },
        ],
        tip: "Când îi place un film sau un serial, căutați împreună cartea care l-a inspirat. Este o punte firească înapoi spre lectură.",
      },
      screens: {
        intro:
          "Telefonul devine parte din viața socială. Scopul nu mai este doar limitarea timpului, ci formarea igienei digitale și a gândirii critice, prin limite negociate și încredere construită treptat.",
        groups: [
          {
            title: "Repere orientative",
            items: [
              "Fără dispozitive în dormitor noaptea: somnul are prioritate",
              "Rețelele sociale cer, de regulă, vârsta minimă de 13 ani; discutați deschis înainte de primul cont",
              "Ecranul nu înlocuiește somnul, mișcarea, temele și întâlnirile față în față",
              "Notificări oprite în timpul temelor și la masă",
            ],
          },
          {
            title: "Igienă digitală",
            items: [
              "Setările de confidențialitate, verificate împreună",
              "Gândire critică: cine a creat conținutul, ce vrea de la mine, cum mă simt după?",
              "Discuții despre hărțuirea online, presiunea grupului și imaginile private",
              "Recunoașterea trucurilor care țin utilizatorul lipit de ecran: derulare infinită, recompense",
              "Știe că poate veni la dumneavoastră fără teama că i se ia automat telefonul",
            ],
          },
          {
            title: "Negocierea limitelor",
            items: [
              "Regulile se stabilesc împreună și se revizuiesc periodic",
              "Mai multă libertate, pe măsură ce își arată responsabilitatea",
              "Și adulții respectă regulile, de exemplu fără telefon la masă",
              "Consecințe clare și proporționale, anunțate dinainte",
            ],
          },
          {
            title: "Alternative offline",
            items: [
              "Sport, antrenamente, ture cu bicicleta împreună cu prietenii",
              "Proiecte creative: muzică, video, fotografie, scris",
              "Voluntariat, cercetași, tabere",
              "Ieșiri cu prietenii, jocuri de societate pentru adolescenți",
            ],
          },
        ],
        tip: "Faceți împreună, o dată pe lună, un „audit” al telefonului: ce aplicații folosim cu adevărat, care ne fac să ne simțim bine și pe care le-am putea șterge.",
      },
    },
    checklist: [
      {
        icon: "sun",
        moment: "Dimineața",
        items: [
          "Mic dejun, chiar și ceva rapid",
          "A verificat singur agenda și materialele",
          "Sticla de apă",
        ],
      },
      {
        icon: "activity",
        moment: "Peste zi",
        items: [
          "60 de minute de mișcare",
          "Teme cu notificările oprite",
          "O pauză reală, fără ecran",
        ],
      },
      {
        icon: "moon",
        moment: "Seara",
        items: [
          "Cel puțin o masă împreună",
          "Telefonul la încărcat în afara dormitorului",
          "Timp pentru lectură sau relaxare offline",
          "Ora de culcare respectată",
        ],
      },
      {
        icon: "heart",
        moment: "Conectare",
        items: [
          "O conversație fără judecăți despre ziua lui",
          "Am apreciat un lucru făcut cu responsabilitate",
        ],
      },
    ],
  },
];
