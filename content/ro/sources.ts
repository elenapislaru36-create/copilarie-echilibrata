import type { SourceItem } from "@/content/types";

export const sources: SourceItem[] = [
  {
    org: "Organizația Mondială a Sănătății",
    short: "OMS",
    title: "Mișcare, somn, ecrane și zahăr",
    points: [
      "3–4 ani: cel puțin 180 de minute pe zi de activitate fizică variată, oricât de ușoară, din care cel puțin 60 de minute mai energică. Somn de 10–13 ore, inclusiv somnul de zi. Timp sedentar la ecran: cel mult 1 oră pe zi, iar mai puțin este și mai bine.",
      "5–17 ani: în medie cel puțin 60 de minute pe zi de activitate moderată sau intensă, mai ales aerobă. De cel puțin 3 ori pe săptămână, activități intense și exerciții care întăresc mușchii și oasele. Timpul sedentar, mai ales cel recreațional la ecrane, trebuie limitat.",
      "Zaharurile libere (zahărul adăugat, mierea, siropurile, sucurile de fructe) ar trebui să reprezinte sub 10% din energia zilnică, ideal sub 5%. La un copil, asta înseamnă doar câteva lingurițe pe zi.",
    ],
    links: [
      { label: "OMS (2019) – copiii sub 5 ani", url: "https://www.who.int/publications/i/item/9789241550536" },
      { label: "OMS (2020) – activitate fizică", url: "https://www.who.int/publications/i/item/9789240015128" },
      { label: "OMS (2015) – zaharuri", url: "https://www.who.int/publications/i/item/9789241549028" },
    ],
  },
  {
    org: "Academia Americană de Pediatrie",
    short: "AAP",
    title: "Ecrane echilibrate și planul media al familiei",
    points: [
      "2–5 ani: cel mult 1 oră pe zi de conținut de calitate, vizionat împreună cu un adult care explică și discută.",
      "De la 6 ani: limite constante, stabilite în familie, astfel încât ecranele să nu ia locul somnului, mișcării, temelor și timpului petrecut împreună.",
      "Planul media al familiei: reguli scrise împreună (când, cât, unde, ce conținut), zone fără ecrane (dormitorul, masa) și momente fără ecrane (mesele, ora dinaintea somnului).",
      "Igiena digitală: siguranță online, setări de confidențialitate, discuții deschise despre ce vede copilul și exemplul personal al adulților.",
      "Duratele de somn pe vârste folosite pe site sunt cele ale Academiei Americane de Medicina Somnului, susținute de AAP: 10–13 ore la 3–5 ani, 9–12 ore la 6–12 ani, 8–10 ore la 13–18 ani.",
    ],
    links: [
      { label: "Planul media al familiei (AAP)", url: "https://www.healthychildren.org/English/fmp/Pages/MediaPlan.aspx" },
      { label: "AAP – copiii și media", url: "https://www.aap.org/en/patient-care/media-and-children/" },
      { label: "Durata recomandată a somnului (AASM, 2016)", url: "https://doi.org/10.5664/jcsm.5866" },
    ],
  },
  {
    org: "UNICEF și UNESCO",
    short: "UNICEF · UNESCO",
    title: "Joc, emoții, odihnă și alfabetizare media",
    points: [
      "Învățarea prin joc este principalul mod în care copiii mici învață: jocul activ, cu sens, social și plin de bucurie dezvoltă limbajul, gândirea și relațiile.",
      "Dezvoltarea socio-emoțională (recunoașterea emoțiilor, empatia, cooperarea) este la fel de importantă ca literele și cifrele.",
      "Convenția ONU cu privire la drepturile copilului (articolul 31) recunoaște dreptul fiecărui copil la odihnă, timp liber și joacă.",
      "UNESCO promovează alfabetizarea media și informațională: copiii învață treptat să verifice sursele, să recunoască reclamele și manipularea și să folosească tehnologia responsabil.",
    ],
    links: [
      { label: "UNICEF – Învățarea prin joc (2018)", url: "https://www.unicef.org/sites/default/files/2018-12/UNICEF-Lego-Foundation-Learning-through-Play.pdf" },
      { label: "UNICEF – Convenția drepturilor copilului", url: "https://www.unicef.org/child-rights-convention" },
      { label: "UNESCO – alfabetizare media", url: "https://www.unesco.org/en/media-information-literacy" },
    ],
  },
  {
    org: "Harvard T.H. Chan School of Public Health",
    short: "Harvard",
    title: "Farfuria sănătoasă pentru copii",
    points: [
      "Jumătate din farfurie: legume și fructe, cu mai multe legume decât fructe și în cât mai multe culori.",
      "Un sfert: cereale integrale (ovăz, pâine integrală, orez brun, paste integrale, mămăligă).",
      "Un sfert: proteine sănătoase (pește, carne de pasăre, ouă, fasole, linte, năut, nuci și semințe), cu mai puține mezeluri și carne procesată.",
      "Apa este băutura principală. Lactatele se consumă în porții moderate, iar băuturile îndulcite se evită. Uleiurile vegetale (de exemplu de măsline) sunt preferate grăsimilor solide.",
      "Mișcarea zilnică face parte din același „tablou” al sănătății.",
    ],
    links: [
      { label: "Kids' Healthy Eating Plate", url: "https://nutritionsource.hsph.harvard.edu/kids-healthy-eating-plate/" },
    ],
  },
  {
    org: "Alte repere folosite",
    short: "Alte repere",
    title: "Zahăr adăugat și timp recreațional la ecrane",
    points: [
      "Asociația Americană a Inimii (AHA): copiii de 2–18 ani ar trebui să consume sub 25 g de zahăr adăugat pe zi (aproximativ 6 lingurițe), iar băuturile îndulcite să fie cel mult una pe săptămână.",
      "Ghidurile canadiene de mișcare pentru 24 de ore (5–17 ani) recomandă cel mult 2 ore pe zi de timp recreațional la ecrane. Este reperul orientativ folosit pe site pentru „divertisment” la școlari.",
    ],
    links: [{ label: "AHA (2016) – zahăr adăugat la copii", url: "https://doi.org/10.1161/CIR.0000000000000439" }],
  },
];
