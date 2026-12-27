import type { ServiceItem } from "@/content/types";

/*
 * Prețurile de aici le spune și asistentul vocal (content/ro/voice-agent.md, copiat în ElevenLabs),
 * iar facturile le iau din /admin/facturi. Un preț nou se schimbă în toate trei locurile.
 */
export const services: ServiceItem[] = [
  {
    icon: "heart",
    title: "Discuție scurtă la telefon",
    price: "Gratuit",
    text: "Lăsați o cerere, vă sunăm, ascultăm situația și vă spunem ce pași se potrivesc vârstei copilului.",
  },
  {
    icon: "sprout",
    title: "Consultație individuală",
    price: "500 lei · 60 de minute",
    text: "Vorbim pe îndelete despre somn, mese, ecrane, lectură sau școală și stabilim împreună un plan simplu pentru familia dumneavoastră.",
  },
  {
    icon: "clock",
    title: "Program",
    price: "Luni–vineri, 9:00–18:00",
    text: "Cererile lăsate seara sau în weekend primesc răspuns în următoarea zi lucrătoare.",
  },
];
