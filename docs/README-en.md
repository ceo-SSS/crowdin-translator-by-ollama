# Crowdin Translator by Ollama

A small web tool that translates Crowdin source strings with a local Ollama model. It runs on Node.js and serves a static UI.

## Prerequisites

- Node.js 18 or later
- Ollama running locally (default URL `http://localhost:11434`)
- A Crowdin Personal Access Token with scopes `project.source.string` (read) and `project.translation` (read/write)

## Installation

### 1. Download the updater

Create an empty folder, then download `start.js` into it with this command:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Run the updater

```bash
node start.js
```

The updater downloads the application into the same folder and keeps your `config.json` and `secret.key`.

### 3. Set up Ollama

```bash
# Start Ollama
ollama serve

# Pull a translation model (recommended)
ollama pull translategemma:4b
```

### 4. Configure the application


Configure everything from the **Settings** panel in the UI. The app creates `config.json` automatically on first save. The main fields are:

| Field | Description | Default |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token encrypted with AES-256-GCM (set via UI) | — |
| `ollamaUrl` | Ollama server URL | `http://localhost:11434` |
| `model` | Ollama model name | `translategemma:4b` |
| `targetLang` | Crowdin language code | `tr` |

### 5. Start the server

```bash
node start.js
# or on Windows:
start.bat
```

### 6. Open the UI

Open **http://127.0.0.1:3000**. The server prints the local URL on start. Set `HOST=0.0.0.0` to also show the LAN URL.

## Usage

1. Select a project in the sidebar.
2. After a project is selected, the mode tabs and pagination appear.
3. Filter strings by mode (untranslated, unapproved, all) and by search text.
4. Translate visible strings or single strings; results go to the review queue.
5. Write approved translations to Crowdin from the review page.

## Updating

Run the updater again to check for new commits:

```bash
node start.js
```

The updater compares commit IDs and skips the download when nothing changed. It preserves `config.json` and `secret.key`.

## Notes

- Crowdin is write-only: existing translations are not overwritten; a 409 conflict is shown when someone else already translated a string.
- The token is stored encrypted; the key is in `secret.key` (do not commit it).
- The UI language follows the configured `targetLang`.

## License

MIT
