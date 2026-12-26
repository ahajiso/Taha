// Liste les textes à enregistrer : node scripts/voix/textes.mjs > textes.json
import { journeyBank } from "../../src/foundations.js";
import { CHEERS, RETRY, ISLAND_DONE, voiceFile, voiceTexts } from "../../src/voix.js";
const texts = new Set([...CHEERS, ...RETRY, ISLAND_DONE, ...journeyBank.flatMap(voiceTexts)]);
console.log(JSON.stringify([...texts].map((text) => ({ text, file: voiceFile(text) })), null, 1));
