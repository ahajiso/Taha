"""Produit public/voix/*.mp3 à partir de textes.mjs. Voir README.md.

usage : enregistrer.py textes.json DOSSIER_MODELES [numéro nombre] [--wav DOSSIER]
Seuls les fichiers absents de public/voix sont produits. « numéro nombre » partage le travail
entre plusieurs processus (0 4, 1 4…). --wav réutilise des fichiers WAV déjà produits.
"""
import difflib, json, re, subprocess, sys, tempfile, unicodedata
from pathlib import Path
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "voix"
SUPERTONIC_VOICE = 3

# Une syllabe seule n'a pas toujours l'orthographe de sa prononciation.
SPELLING = dict(
    bal="ba", pil="pi", per="pè", al="a", ris="ri", leil="leille", veil="veille", nas="nasse", tus="tusse",
    ros="rosse", phant="fan", pent="pan", sant="san", cat="ca", lat="la", got="go", bot="beau", quet="quai", nard="nar",
    nier="nié", pier="pié", es="esse", ser="serre", teau="tôt", deau="do", reau="ro", meau="mot", phin="fin", quin="kin",
    ci="si", pois="poi", rhi="ri", crois="croi", cac="caque", lai="lait", rai="raie", tau="tôt", dau="do", châ="cha", gâ="ga",
    hé="é", pin="pain", hi="i", re="re", ro="rot", ton="thon", mou="moue",
)
PHONEMES = dict(
    me="mˈə", re="ʁˈə", che="ʃˈə", a="ˈa", é="ˈe", hé="ˈe", per="pˈɛ", gna="ɲˈa", gnon="ɲˈɔ̃", gouin="ɡwˈɛ̃", lui="lɥˈi",
    nui="nɥˈi", mion="mjˈɔ̃", vion="vjˈɔ̃", dio="djˈo", vio="vjˈo", es="ˈɛs", nier="njˈe", pier="pjˈe", roi="ʁwˈa",
    droi="dʁwˈa", crois="kʁwˈa", pois="pwˈa", poi="pwˈa", doi="dwˈa", loin="lwˈɛ̃", teur="tˈœʁ", ros="ʁˈɔs", nas="nˈas",
    tus="tˈys", cac="kˈak", leil="lˈɛj", veil="vˈɛj", ser="sˈɛʁ", pin="pˈɛ̃", ton="tˈɔ̃", deau="dˈo", dau="dˈo", ris="ʁˈi", hi="ˈi",
)
# La reconnaissance vocale écrit parfois une syllabe isolée en cyrillique.
CYRILLIC = dict(zip("абвгґдеэєжзиіїйклмнопрстуўфцчшщыю", "abvggdeeeʒziiijklmnopʁstuufsʃʃʃiy"))


def normal(ipa):
    ipa = unicodedata.normalize("NFD", ipa)
    for a, b in (("ɛ̃", "6"), ("œ̃", "6"), ("ɑ̃", "4"), ("ɔ̃", "5"), ("ɔ", "o"), ("ɛ", "e"), ("œ", "2"), ("ø", "2"), ("ə", "2"),
                 ("ɑ", "a"), ("ɹ", "ʁ"), ("r", "ʁ"), ("ɡ", "g"), ("ɲ", "nj"), ("ɥ", "w")):
        ipa = ipa.replace(a, b)
    return "".join(c for c in ipa if c.isalnum() and not unicodedata.combining(c))


def similarity(a, b):
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


def is_short(text):
    return text.startswith("syl:") or (len(text.split()) <= 2 and len(text) < 16)


class Studio:
    def __init__(self, models, with_whisper):
        import espeakng_loader
        import sherpa_onnx as s
        from phonemizer.backend import EspeakBackend
        from phonemizer.backend.espeak.wrapper import EspeakWrapper

        EspeakWrapper.set_library(espeakng_loader.get_library_path())
        EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        self.s = s
        self.espeak = EspeakBackend("fr-fr", preserve_punctuation=True, with_stress=True, language_switch="remove-flags")
        d = str(next(Path(models).glob("sherpa-onnx-supertonic*"))) + "/"
        self.supertonic = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=1, supertonic=s.OfflineTtsSupertonicModelConfig(
            d + "duration_predictor.int8.onnx", d + "text_encoder.int8.onnx", d + "vector_estimator.int8.onnx", d + "vocoder.int8.onnx",
            d + "tts.json", d + "unicode_indexer.bin", d + "voice.bin"))))
        d = f"{models}/vits-piper-fr_FR-siwis-medium/"
        self.piper = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=1, vits=s.OfflineTtsVitsModelConfig(
            model=d + "fr_FR-siwis-medium.onnx", lexicon="", tokens=d + "tokens.txt", data_dir=d + "espeak-ng-data"))))
        d = f"{models}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/"
        self.ears = [s.OfflineRecognizer.from_transducer(d + "encoder.int8.onnx", d + "decoder.int8.onnx", d + "joiner.int8.onnx",
                                                         d + "tokens.txt", model_type="nemo_transducer", num_threads=1)]
        if with_whisper:
            d = f"{models}/sherpa-onnx-whisper-small/small-"
            self.ears.append(s.OfflineRecognizer.from_whisper(d + "encoder.int8.onnx", d + "decoder.int8.onnx", d + "tokens.txt", language="fr", num_threads=1))

    def phonemes(self, text):
        return self.espeak.phonemize([text])[0].strip()

    def speak(self, engine, text, speed, steps=8):
        config = self.s.GenerationConfig()
        config.speed = speed
        if engine == "supertonic":
            config.sid, config.num_steps, config.extra = SUPERTONIC_VOICE, steps, {"lang": "fr"}
            clip = self.supertonic.generate(text, config)
        else:
            config.phoneme_codepoints = [[ord(c) for c in text]]
            clip = self.piper.generate("", config)
        return np.array(clip.samples, dtype="f"), clip.sample_rate

    def heard(self, text):
        text = text.lower()
        if re.search("[а-яіїєґ]", text):
            return normal("".join(CYRILLIC.get(c, "") for c in text))
        text = re.sub(r"\*.*?\*|\[.*?\]|\(.*?\)|[^\w' àâäéèêëîïôöùûüç-]", " ", text).strip()
        return normal(self.phonemes(text)) if text else ""

    def score(self, clip, rate, wanted, repeat):
        gap = np.zeros(rate // 4, "f")
        sound = np.concatenate([gap] + [part for _ in range(repeat) for part in (clip, gap)])
        best, notes = 0, []
        for ear in self.ears:
            stream = ear.create_stream()
            stream.accept_waveform(rate, sound)
            ear.decode_stream(stream)
            notes.append(stream.result.text)
            heard = self.heard(stream.result.text)
            best = max(best, similarity(heard, wanted * repeat), similarity(heard, wanted))
        return best, notes

    def record(self, text):
        short, syllable = is_short(text), text.startswith("syl:")
        word = text.removeprefix("syl:")
        spelled = SPELLING.get(word, word) if syllable else word
        ipa = PHONEMES.get(word) if syllable and word in PHONEMES else self.phonemes(spelled)
        if short:
            tries = [("supertonic", spelled + end, speed, steps) for end, speed, steps in
                     ((".", 0.85, 8), (".", 0.75, 12), ("!", 0.9, 8), (",", 0.8, 10), (".", 0.65, 16), ("", 0.8, 14))]
            tries += [("piper", ipa + ".", 0.75, 0), ("piper", ipa + ".", 0.9, 0), ("piper", ipa, 0.8, 0), ("piper", ipa + "!", 0.65, 0)]
        else:
            tries = [("supertonic", spelled, speed, steps) for speed, steps in ((0.95, 8), (0.9, 12), (1.0, 10), (0.85, 16))]
        best = None
        for engine, said, speed, steps in tries:
            clip, rate = self.speak(engine, said, speed, steps)
            if len(clip) < rate // 10:
                continue
            score, notes = self.score(clip, rate, normal(ipa), 3 if short else 1)
            score -= 0.1 * (engine == "piper")  # à qualité égale, garder la même voix partout
            if best is None or score > best[0]:
                best = (score, clip, rate, engine, notes)
            if score >= (0.95 if short else 0.93):
                break
        return best


def encode(clip, rate, target):
    """Coupe les silences, égalise le volume, écrit un MP3 mono léger."""
    size = rate // 100
    count = len(clip) // size
    level = np.sqrt((clip[: count * size].reshape(count, size) ** 2).mean(1))
    voiced = np.flatnonzero(level > 0.03 * level.max())
    start, end = max(0, voiced[0] - 6) * size, min(len(clip), (voiced[-1] + 13) * size)
    clip = clip[start:end]
    loud = np.sqrt((clip[np.abs(clip) > 0.02 * np.abs(clip).max()] ** 2).mean())
    clip = np.tanh(clip * (0.13 / loud))
    fade = min(len(clip) // 4, rate // 100)
    clip[:fade] *= np.linspace(0, 1, fade)
    clip[-fade:] *= np.linspace(1, 0, fade)
    with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
        sf.write(wav.name, clip, rate)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav.name, "-ac", "1", "-ar", "24000", "-b:a", "40k", "-map_metadata", "-1", str(target)], check=True)


def main():
    args = sys.argv[1:]
    ready = None
    if "--wav" in args:
        at = args.index("--wav")
        ready = Path(args[at + 1])
        del args[at : at + 2]
    texts = json.loads(Path(args[0]).read_text())
    part, parts = (int(args[2]), int(args[3])) if len(args) > 3 else (0, 1)
    OUT.mkdir(parents=True, exist_ok=True)
    silence = OUT / "silence.mp3"
    if part == 0 and not silence.exists():
        subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.2", "-b:a", "40k", str(silence)], check=True)
    todo = [t for t in texts if not (OUT / f"{t['file']}.mp3").exists()][part::parts]
    studio = None
    for item in todo:
        target = OUT / f"{item['file']}.mp3"
        if ready and (ready / f"{item['file']}.wav").exists():
            encode(*sf.read(ready / f"{item['file']}.wav", dtype="float32"), target)
            continue
        studio = studio or Studio(args[1], any(is_short(t["text"]) for t in todo))
        score, clip, rate, engine, notes = studio.record(item["text"])
        encode(clip, rate, target)
        print(f"{score:.2f} {engine:10} {item['text']} → {notes}", flush=True)


if __name__ == "__main__":
    main()
