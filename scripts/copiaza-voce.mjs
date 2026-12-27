/*
 * Copiază în public/voce/ cele două fișiere audio ale bibliotecii @elevenlabs/client, ca browserul
 * să le încarce de pe site-ul nostru. Rulează singur înainte de dev și build, deci au mereu
 * versiunea instalată (biblioteca refuză o copie veche).
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "public", "voce");

mkdirSync(target, { recursive: true });
for (const file of ["rawAudioProcessor.js", "audioConcatProcessor.js"]) {
  copyFileSync(join(root, "node_modules", "@elevenlabs", "client", "worklets", file), join(target, file));
}
