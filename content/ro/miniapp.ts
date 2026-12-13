import type { MiniAppCopy } from "@/content/types";

export const miniApp: MiniAppCopy = {
  metaTitle: "Copilărie echilibrată · Telegram",
  loading: "Se deschide…",
  outside: {
    title: "Deschideți din Telegram",
    text: "Această pagină funcționează doar în botul nostru din Telegram. Acolo vă recunoaștem după contul de Telegram și vă arătăm cererile dumneavoastră.",
    openBot: "Deschide botul @copilarie_cereri_bot",
  },
  serverError: "Nu am putut încărca datele. Închideți și deschideți din nou aplicația.",
  greeting: "Bună, {name}!",
  lead: "Spuneți-ne vârsta copilului și ce vă preocupă — vă contactăm pentru o consultație scurtă.",
  ageLegend: "Vârsta copilului",
  topicLegend: "Ce vă preocupă",
  ages: {
    "3-5": "3–5 ani",
    "5-7": "5–7 ani",
    "7-11": "7–11 ani",
    "11-15": "11–15 ani",
  },
  topics: {
    education: "Educație",
    nutrition: "Alimentație",
    reading: "Lectură și cărți",
    screens: "Ecrane, somn și mișcare",
  },
  phone: {
    label: "Telefon (opțional)",
    hint: "Dacă îl lăsați gol, vă scriem aici, în Telegram.",
  },
  comment: {
    label: "Câteva cuvinte despre situație (opțional)",
    placeholder: "De exemplu: adoarme greu și cere tableta seara.",
  },
  submit: "Trimite cererea",
  submitting: "Se trimite…",
  errors: {
    age: "Alegeți vârsta copilului.",
    topic: "Alegeți ce vă preocupă.",
    phone: "Verificați numărul de telefon, de exemplu +373 69 123 456.",
    comment: "Comentariul e prea lung (cel mult 500 de caractere).",
    tooSoon: "Ați trimis o cerere acum câteva minute. O vedem deja — vă contactăm curând.",
    dailyLimit: "Ați trimis deja 5 cereri azi. Vă contactăm în curând; reveniți mâine dacă mai e nevoie.",
    server: "Nu am putut trimite cererea. Încercați din nou peste un minut.",
  },
  success: {
    title: "Mulțumim! Cererea a ajuns la noi.",
    text: "Vă contactăm în curând. Starea cererii o vedeți mai jos.",
    again: "Încă o cerere",
  },
  mine: {
    title: "Cererile mele",
    empty: "Încă nu ați trimis nicio cerere.",
    stages: {
      new: "Primită",
      contacted: "V-am contactat",
      scheduled: "Consultație programată",
      paid: "Consultație achitată",
      lost: "Închisă",
    },
  },
  summary: {
    age: "Vârsta copilului",
    topic: "Tema",
    comment: "Comentariu",
  },
};
