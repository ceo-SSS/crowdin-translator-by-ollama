# Crowdin Translator door Ollama

Een klein web-tool dat Crowdin bronstrings vertaalt met een lokale Ollama-model. Het draait op Node.js en biedt een statische UI.

## Voorwaarden

- Node.js 18 of hoger
- Ollama draaiend lokaal (standaard URL `http://localhost:11434`)
- Een Crowdin Persoonlijke Toegangstoken met de scopes `project.source.string` (lezen) en `project.translation` (lezen/schrijven)

## Installatie

### 1. Download de updater

Maak een lege map, en download vervolgens `start.js` in deze map met het volgende commando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Start de updater

```bash
node start.js
```

De update-tool downloadt de applicatie in dezelfde map en behoudt uw config.json en secret.key.

### 3. Stel Ollama in

```bash
# Start Ollama
ollama serve

# Trek een vertaalmodel eruit (aanbevolen)
ollama pull translategemma:4b
```

### 4. Configureer de applicatie


Je kunt ook alles configureren via het **Instellingen** paneel in de UI. De belangrijkste velden zijn:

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

Open **http://127.0.0.1:3000**. De server print de lokale URL bij het starten. Stel `HOST=0.0.0.0` in om ook de LAN-URL te tonen.

## Gebruik

1. Selecteer een project in de zijbalk.
2. Nadat een project is geselecteerd, verschijnen de modus-tabs en de paginering.
3. Filter strings op modus (ongevert, ongoedgekeurd, alle) en op zoektekst.
4. Vertaal zichtbare strings of individuele strings; de resultaten gaan naar de review-queue.
5. Schrijf goedgekeurde vertalingen naar Crowdin vanuit de review-pagina.

## Updaten

Voer de updater opnieuw uit om naar nieuwe commits te kijken:

```bash
node start.js
```

De updater vergelijkt commit ID's en slaat de download over als er niets is veranderd. Het behoudt `config.json` en `secret.key`.

## Notities

- Crowdin is alleen voor schrijven: bestaande vertalingen worden niet overschreven; er wordt een 409-conflict weergegeven als iemand anders al een string heeft vertaald.
- Het token wordt versleuteld opgeslagen; de sleutel bevindt zich in `secret.key` (commit deze niet).
- De UI-taal volgt de geconfigureerde `targetLang`.

## Licentie

MIT
