# Crowdin Translator per Ollama

Instrumentum web minus quod stringas Crowdin ex fontibus tradet cum modulo local Ollama. Operat in Node.js et servit UI statica.

## Prae Requisita

- Node.js 18 vel posterior
- Ollama in loco (URL praedefinit `http://localhost:11434`)
- Token Personal Crowdin cum facultatibus `project.source.string` (lectio) et `project.translation` (lectio/scriptio)

## Installation

### 1. Download updater

Crea un folderum vacuum, deinde `start.js` in illud downloade cum hoc imperat:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Run updater

```bash
node start.js
```

Programma est per instrumentum download in eamdem cartam et tua config.json et secret.key conservatur.

### 3. Configure Ollama

```bash
# Inicia Ollama
ollama serve

# Exaudi modulum translationis (recomenda)
ollama pull translategemma:4b
```

### 4. Configure application


Vos etiam potestis omnia configurationem ex **Panel Settings** in UI. Principalia campi sunt:

| Field | Description | Default |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin cryptatum cum AES-256-GCM (define per UI) | — |
| `ollamaUrl` | URL server Ollama | `http://localhost:11434` |
| `model` | Nomen modulum Ollama | `translategemma:4b` |
| `targetLang` | Codus lingua Crowdin | `tr` |

### 5. Start server

```bash
node start.js
# vel in Windows:
start.bat
```

### 6. Open UI

Open **http://127.0.0.1:3000**. Server imprimat URL localem cum initia. Define `HOST=0.0.0.0` ut etiam ostende URL LAN.

## Usus

1. Select project in sidebar.
2. Postquam project selectur, tab mode et pagination appa.
3. Filtra stringas per modus (non traduta, non approbata, omnes) et per textum search.
4. Tradus stringas visibles vel singulas; resultata ire ad queue pro approbatione.
5. Scribi translationes approbata ad Crowdin ex pagina pro approbatione.

## Updating

Run updater iterum ad invenire novas commits:

```bash
node start.js
```

Updater comparat IDs commit et salt download si nihil mutatum est. Preservat `config.json` et `secret.key`.

## Notes

- Crowdin est solum pro scriptio: translationes existentes non sunt modificata; exhitur error 409 si alius iam traduit stringam.
- Token est in forma cryptata; clavis in `secret.key` (ne committat).
- UI lingua sequitur configuratum `targetLang`.

## License

MIT
