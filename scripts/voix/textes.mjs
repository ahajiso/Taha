// Liste les textes à enregistrer : node scripts/voix/textes.mjs > textes.json
import { journeyBank } from "../../src/foundations.js";
import { labTexts } from "../../src/aventures.js";
import { buildTexts } from "../../src/constructions.js";
import { groupTexts } from "../../src/groupe.js";
import { CHEERS, RETRY, ISLAND_DONE, voiceFile, voiceTexts } from "../../src/voix.js";
const texts = new Set([...CHEERS, ...RETRY, ISLAND_DONE, ...labTexts, ...buildTexts, ...groupTexts, ...journeyBank.flatMap(voiceTexts)]);
console.log(JSON.stringify([...texts].map((text) => ({ text, file: voiceFile(text) })), null, 1));
