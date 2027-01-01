# Crowdin Translator de Ollama

Eng fir de Crowdin Source Strings mat engem lokalem Ollama Modell. Et leeft op Node.js an ass eng statesch UI.

## Prärequisite

- Node.js 18 oder méi laisch
- Ollama déi lokal (default URL `http://localhost:11434`) leeft
- Eng Crowdin Personal Access Token mat de Scope `project.source.string` (lese) an `project.translation` (lese/schreiwen)

## Installatioun

### 1. Download den Updater

Erstellt eentëm, dann lädt `start.js` dës mam folgende Kommando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Läsche den Updater

```bash
node start.js
```

De Updater läscht d'Applikatioun an dasselbe Verzeeche un hält eise config.json un secret.key.

### 3. Konfiguréiere Ollama

```bash
# Start Ollama
ollama serve

# Pull eng Translation Modell (empfollegt)
ollama pull translategemma:4b
```

### 4. Konfiguréiere d'Applikatioun


Dir kënnt all ucks konfiguréieren am **Settings** Panel an der UI. D'Haapt Felder sinn:

| Feld | Besch besch | Default |
|---|---|---|
| `crowdinTokenEnc` | Crowdin Token encryptéiert mat AES-256-GCM (definéiert via UI) | — |
| `ollamaUrl` | Ollama Server URL | `http://localhost:11434` |
| `model` | Ollama Modell Naam | `translategemma:4b` |
| `targetLang` | Crowdin Sprooche Code | `tr` |

### 5. Startt de Server

```bash
node start.js
# oder op Windows:
start.bat
```

### 6. Opge de UI

Opge **http://127.0.0.1:3000**. De Server printt d'lokal URL beim Start. Set `HOST=0.0.0.0` fir och d'LAN URL ze zeet.

## Benotzung

1. Wielt e Projekt am Sidebar.
2. Nodeck e Projekt ass ausgewielt, verschëmmeren d'Mode Tabs an d'Pagination.
3. Filtert Strings nodeck Mode (unübersatt, unapprobiert, all) an nodeck Search Text.
4. Übersatt d'gesicht Strings oder iwwerge einzelne Strings; d'Resultate gënne an d'Review Queue.
5. Schreiwen approuvéiert Übersetzungen an Crowdin vum Review Page.

## Aktualiséierung

Runn de Updater neeg fir nei Commits ze sécheren:

```bash
node start.js
```

De Updater vergleicht Commit IDen an vermëtt d'Download wann nimm Änneschën. Et bewahrt `config.json` an `secret.key`.

## Notizen

- Crowdin ass schreiwen-noen: existéierende Übersetzungen ginn net iwwergeschriwen; eng 409 Konflikt gëtt gewëssen wann eppes aneren dës schonn iwwersatt hat.
- D'Token ass encryptéiert, d'Schlüssel ass an `secret.key` (méiicht et net).
- D'UI Sprooche follget d'konfiguréiert `targetLang`.

## Lizenz

MIT
