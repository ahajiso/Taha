# Les voix enregistrées

Les phrases de l'appli sont des fichiers MP3 dans `public/voix/`, produits à l'avance. La tablette n'a donc plus besoin de sa propre voix de synthèse ; celle-ci ne sert qu'en secours. Le nom de chaque fichier vient du texte (`voiceFile` dans `src/voix.js`).

Après un changement de texte, `npm test` indique les enregistrements manquants. Pour les produire :

```sh
python3 -m venv /tmp/voix && /tmp/voix/bin/pip install sherpa-onnx soundfile numpy phonemizer-fork espeakng-loader
node scripts/voix/textes.mjs > /tmp/textes.json
/tmp/voix/bin/python scripts/voix/enregistrer.py /tmp/textes.json /chemin/des/modeles
```

Modèles à décompresser dans le dossier des modèles, depuis les [versions de sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases) :

- `tts-models/sherpa-onnx-supertonic-tts-int8-2026-03-06` : la voix principale (Supertonic) ;
- `tts-models/vits-piper-fr_FR-siwis-medium` : la voix de secours pour quelques syllabes, pilotée par la phonétique (Piper, corpus SIWIS, licence CC-BY 4.0, université d'Édimbourg) ;
- `asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8` et `asr-models/sherpa-onnx-whisper-small` : la reconnaissance vocale qui contrôle chaque enregistrement.

Chaque texte est dit, puis réécouté par la reconnaissance vocale. S'il est mal reconnu, une autre version est essayée et la meilleure est gardée. Ce contrôle est peu fiable sur une syllabe isolée : une écoute humaine reste utile. Pour remplacer un enregistrement par une vraie voix, il suffit de remplacer son fichier MP3 (le nom s'obtient avec `textes.mjs`).
