/*
 * Filtru simplu pentru descrierile ilustrațiilor din Mini App (L6 din auditul de securitate).
 * Este un strat în plus, nu o garanție: Pollinations primește și `safe=true`.
 * Textul se normalizează (litere mici, fără diacritice, literele despărțite prin spații sau puncte
 * se lipesc, repetițiile se reduc), apoi fiecare cuvânt se compară cu listele de mai jos.
 * Fără importuri, ca testele să-l poată încărca direct cu Node.
 */

/** Rădăcini: orice cuvânt care ÎNCEPE așa e respins (de ex. „sange” → „sângele”, „sângeros”). */
const STEMS = [
  // RO
  "sange", "pistol", "drog", "cocain", "marijuan", "nudit", "nudis", "dezbrac", "porno", "sexu", "erotic",
  "crimin", "omor", "ucid", "ucig", "cadavr", "decapit", "tortur", "sinucid", "mitralier", "grenad", "cutit",
  // EN
  "blood", "murder", "naked", "suicid", "behead", "cannabis",
  // RU
  "кровав", "пистол", "оружи", "наркот", "кокаин", "порно", "секс", "эрот", "убий", "суицид", "пытк",
];

/** Cuvinte întregi: respinse doar exact așa (rădăcina lor ar prinde și cuvinte nevinovate). */
const WORDS = [
  // RO
  "arma", "arme", "armele", "pusca", "pustile", "bomba", "bombe", "heroina", "sex", "sexy",
  "nud", "nuda", "nude", "nuzi", "nudul",
  "crima", "crime", "crimele", "crimei",
  // EN
  "gun", "guns", "gore", "knife", "knives", "kill", "kills", "killed", "killing", "killer", "corpse",
  "drug", "drugs", "heroin", "rifle", "bomb", "bombs", "porn",
  // RU
  "кровь", "крови", "кровью", "нож", "ножа", "ножом", "ножи", "ножей", "голая", "голый", "голые",
  "героин", "героина", "героином", "труп", "трупы", "трупов", "бомба", "бомбы", "граната", "гранаты", "гранату", "убил", "убить", "убит",
];

/** Litere mici, fără diacritice latine (ă→a, ș→s) și ё→е. Litera „й” rămâne „й”, nu devine „и”. */
function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/ё/g, "е");
}

/** Repetițiile se reduc: „bloooood” → „blod”. La fel se reduc și cuvintele din liste. */
function squeeze(word: string): string {
  return word.replace(/(.)\1+/gu, "$1");
}

function words(text: string): string[] {
  const tokens = plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  // Literele scrise una câte una („s.a.n.g.e”, „b l o o d”) se lipesc într-un cuvânt, dacă sunt cel puțin 3.
  const merged: string[] = [];
  let run: string[] = [];
  const flush = () => {
    if (run.length >= 3) merged.push(run.join(""));
    else merged.push(...run);
    run = [];
  };
  for (const token of tokens) {
    if (token.length === 1) {
      run.push(token);
    } else {
      flush();
      merged.push(token);
    }
  }
  flush();
  return merged.map(squeeze);
}

const STEM_LIST = STEMS.map((stem) => squeeze(plain(stem)));
const WORD_SET = new Set(WORDS.map((word) => squeeze(plain(word))));

/** true = descrierea poate fi trimisă la desenat; false = conține un cuvânt nepotrivit pentru copii. */
export function isPromptAllowed(text: string): boolean {
  for (const word of words(text)) {
    if (WORD_SET.has(word)) return false;
    if (STEM_LIST.some((stem) => word.startsWith(stem))) return false;
  }
  return true;
}
