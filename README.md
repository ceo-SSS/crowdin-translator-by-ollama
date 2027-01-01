# Crowdin Translator by Ollama

A small web tool that translates Crowdin source strings with a local Ollama model. It runs on Node.js and serves a static UI.

## Prerequisites

- Node.js 18 or later
- Ollama running locally (default URL `http://localhost:11434`)
- A Crowdin Personal Access Token with scopes `project.source.string` (read) and `project.translation` (read/write)

## Installation

### 1. Download the launcher

Create an empty folder, then download `start.js` into it with this command:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Run the application

```bash
node start.js
```

`start.js` checks for a new version, downloads the application into the same folder, keeps your `config.json` and `secret.key`, and starts the server.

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

`start.js` checks for updates on each start. Use `node start.js --update-only` to update without starting the server.

### 6. Open the UI

Open **http://127.0.0.1:3000**. The server prints the local URL on start. Set `HOST=0.0.0.0` to also show the LAN URL.

## Usage

1. Select a project in the sidebar.
2. After a project is selected, the mode tabs and pagination appear.
3. Filter strings by mode (untranslated, unapproved, all) and by search text.
4. Translate visible strings or single strings; results go to the review queue.
5. Write approved translations to Crowdin from the review page.

## Updating

Run `start.js` again to check for new commits:

```bash
node start.js
# only update, do not start the server:
node start.js --update-only
```

It compares commit IDs and skips the download when nothing changed. It preserves `config.json` and `secret.key`.

## Notes

- Crowdin is write-only: existing translations are not overwritten; a 409 conflict is shown when someone else already translated a string.
- The token is stored encrypted; the key is in `secret.key` (do not commit it).
- The UI language follows the configured `targetLang`.


## Ignored files

The local Git exclude file (`.git/info/exclude`) keeps local and generated files out of Git:

| Entry | Reason |
|---|---|
| `node_modules/` | Dependencies, installed with npm |
| `config.json` | Local settings; contains the encrypted Crowdin token |
| `secret.key` | Local encryption key for the Crowdin token; never commit it |
| `*.log`, `npm-debug.log*` | Logs |
| `.DS_Store`, `Thumbs.db`, `desktop.ini` | Operating system files |
| `.vscode/`, `.idea/`, `*.swp`, `*.swo`, `*~` | Editor files |
| `*.tmp`, `temp/`, `tmp/` | Temporary files |

## Language READMEs

| Flag | Language | Readme |
|---|---|---|
| 🇿🇦 | af | [README-af.md](docs/README-af.md) |
| 🇸🇦 | ar | [README-ar.md](docs/README-ar.md) |
| 🇧🇾 | be | [README-be.md](docs/README-be.md) |
| 🇧🇬 | bg | [README-bg.md](docs/README-bg.md) |
| 🇧🇩 | bn | [README-bn.md](docs/README-bn.md) |
| 🇪🇸 | ca | [README-ca.md](docs/README-ca.md) |
| 🇨🇿 | cs | [README-cs.md](docs/README-cs.md) |
| 🇩🇰 | da | [README-da.md](docs/README-da.md) |
| 🇦🇹 | de-AT | [README-de-AT.md](docs/README-de-AT.md) |
| 🇨🇭 | de-CH | [README-de-CH.md](docs/README-de-CH.md) |
| 🇩🇪 | de | [README-de.md](docs/README-de.md) |
| 🇬🇷 | el | [README-el.md](docs/README-el.md) |
| 🇬🇧 | en | [README-en.md](docs/README-en.md) |
| 🇪🇸 | es-ES | [README-es-ES.md](docs/README-es-ES.md) |
| 🇲🇽 | es-MX | [README-es-MX.md](docs/README-es-MX.md) |
| 🇪🇪 | et | [README-et.md](docs/README-et.md) |
| 🇮🇷 | fa | [README-fa.md](docs/README-fa.md) |
| 🇫🇮 | fi | [README-fi.md](docs/README-fi.md) |
| 🇵🇭 | fil | [README-fil.md](docs/README-fil.md) |
| 🇫🇷 | fr | [README-fr.md](docs/README-fr.md) |
| 🇵🇾 | gn | [README-gn.md](docs/README-gn.md) |
| 🇺🇸 | haw | [README-haw.md](docs/README-haw.md) |
| 🇮🇱 | he | [README-he.md](docs/README-he.md) |
| 🇮🇳 | hi | [README-hi.md](docs/README-hi.md) |
| 🇭🇷 | hr | [README-hr.md](docs/README-hr.md) |
| 🇭🇺 | hu | [README-hu.md](docs/README-hu.md) |
| 🇦🇲 | hy-AM | [README-hy-AM.md](docs/README-hy-AM.md) |
| 🇮🇩 | id | [README-id.md](docs/README-id.md) |
| 🇮🇹 | it | [README-it.md](docs/README-it.md) |
| 🇯🇵 | ja | [README-ja.md](docs/README-ja.md) |
| 🇰🇿 | kk | [README-kk.md](docs/README-kk.md) |
| 🇰🇷 | ko | [README-ko.md](docs/README-ko.md) |
| 🏛️ | la-LA | [README-la-LA.md](docs/README-la-LA.md) |
| 🇱🇺 | lb | [README-lb.md](docs/README-lb.md) |
| 🇱🇻 | lv | [README-lv.md](docs/README-lv.md) |
| 🇲🇰 | mk | [README-mk.md](docs/README-mk.md) |
| 🇲🇳 | mn | [README-mn.md](docs/README-mn.md) |
| 🇲🇾 | ms | [README-ms.md](docs/README-ms.md) |
| 🇲🇹 | mt | [README-mt.md](docs/README-mt.md) |
| 🇳🇵 | ne-NP | [README-ne-NP.md](docs/README-ne-NP.md) |
| 🇧🇪 | nl-BE | [README-nl-BE.md](docs/README-nl-BE.md) |
| 🇳🇱 | nl | [README-nl.md](docs/README-nl.md) |
| 🇳🇴 | no | [README-no.md](docs/README-no.md) |
| 🇵🇱 | pl | [README-pl.md](docs/README-pl.md) |
| 🇧🇷 | pt-BR | [README-pt-BR.md](docs/README-pt-BR.md) |
| 🇵🇹 | pt-PT | [README-pt-PT.md](docs/README-pt-PT.md) |
| 🇷🇴 | ro | [README-ro.md](docs/README-ro.md) |
| 🇷🇺 | ru | [README-ru.md](docs/README-ru.md) |
| 🇸🇮 | sl | [README-sl.md](docs/README-sl.md) |
| 🇸🇴 | so | [README-so.md](docs/README-so.md) |
| 🇦🇱 | sq | [README-sq.md](docs/README-sq.md) |
| 🇷🇸 | sr-CS | [README-sr-CS.md](docs/README-sr-CS.md) |
| 🇷🇸 | sr | [README-sr.md](docs/README-sr.md) |
| 🇸🇪 | sv-SE | [README-sv-SE.md](docs/README-sv-SE.md) |
| 🇱🇰 | ta | [README-ta.md](docs/README-ta.md) |
| 🇹🇭 | th | [README-th.md](docs/README-th.md) |
| 🇵🇭 | tl | [README-tl.md](docs/README-tl.md) |
| 🇹🇷 | tr | [README-tr.md](docs/README-tr.md) |
| 🇨🇳 | zh-CN | [README-zh-CN.md](docs/README-zh-CN.md) |
| 🇭🇰 | zh-HK | [README-zh-HK.md](docs/README-zh-HK.md) |
| 🇹🇼 | zh-TW | [README-zh-TW.md](docs/README-zh-TW.md) |


## License

MIT

