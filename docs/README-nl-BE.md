# Crowdin Translator door Ollama

Een klein webtool dat Crowdin bronstrings vertaalt met een lokale Ollama-model. Het draait op Node.js en serveert een statische UI.

## Voorwaarden

- Node.js 18 of hoger
- Ollama draaiend lokaal (standaard URL `http://localhost:11434`)
- Een Crowdin Personal Access Token met de scopes `project.source.string` (lezen) en `project.translation` (lezen/schrijven)

## Installatie

### 1. Download de updater

Maak een lege map aan, en download vervolgens `start.js` in deze map met het volgende commando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Voer de updater uit

```bash
node start.js
```

De update-tool downloadt de applicatie in dezelfde map en behoudt je config.json en secret.key.

### 3. Configureer Ollama

```bash
# Start Ollama
ollama serve

# Haal een vertaalmodel op (aanbevolen)
ollama pull translategemma:4b
```

### 4. Configureer de applicatie


Je kunt ook alles configureren vanuit het **Instellingen** paneel in de UI. De belangrijkste velden zijn:

| Veld | Beschrijving | Standaard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token versleuteld met AES-256-GCM (instellen via UI) | — |
| `ollamaUrl` | Ollama server URL | `http://localhost:11434` |
| `model` | Ollama model naam | `translategemma:4b` |
| `targetLang` | Crowdin taalcode | `tr` |

### 5. Start de server

```bash
node start.js
# of op Windows:
start.bat
```

### 6. Open de UI

Open **http://127.0.0.1:3000**. De server print het lokale URL bij het starten. Stel `HOST=0.0.0.0` in om ook het LAN URL te tonen.

## Gebruik

1. Selecteer een project in de zijbalk.
2. Nadat een project is geselecteerd, verschijnen de mode tabs en paginering.
3. Filter strings op mode (ongevert, ongegoord, alle) en op zoektekst.
4. Vertaal zichtbare strings of individuele strings; resultaten gaan naar de review queue.
5. Schrijf goedgekeurde vertalingen naar Crowdin vanaf de review pagina.

## Bijwerken

Voer de updater opnieuw uit om naar nieuwe commits te controleren:

```bash
node start.js
```

De updater vergelijkt commit IDs en slaat de download over wanneer er niets is veranderd. Het behoudt `config.json` en `secret.key`.

## Notities

- Crowdin is uitsluitend schrijvend: bestaande vertalingen worden niet overschreven; er wordt een 409 conflict getoond wanneer iemand anders een string al heeft vertaald.
- Het token wordt versleuteld opgeslagen; de sleutel bevindt zich in `secret.key` (niet committen).
- De UI taal volgt de geconfigureerde `targetLang`.

## Licentie

MIT
