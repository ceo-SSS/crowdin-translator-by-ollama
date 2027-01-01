# Crowdin Translator af Ollama

Et lille webværktøj, der oversætter Crowdin-kilder ved hjælp af en lokal Ollama-model. Det kører på Node.js og leverer et statisk UI.

## Krav

- Node.js 18 eller nyere
- Ollama kørende lokalt (standard URL `http://localhost:11434`)
- Et Crowdin Personal Access Token med følgende scopes: `project.source.string` (læse) og `project.translation` (læse/skrive)

## Installation

### 1. Download opdatereren

Opret en tom mappe, og derefter download `start.js` ind i den med denne kommando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Kør opdatereren

```bash
node start.js
```

Opdateringen downloader applikationen til det samme mappe og bevarer din config.json og secret.key.

### 3. Opsæt Ollama

```bash
# Start Ollama
ollama serve

# Hent en oversættelsesmodel (anbefales)
ollama pull translategemma:4b
```

### 4. Konfigurer applikationen


Du kan også konfigurere alt fra **Indstillinger** panelet i UI'en. De vigtigste felter er:

| Felt | Beskrivelse | Standard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin-token krypteret med AES-256-GCM (indstilles via UI) | — |
| `ollamaUrl` | Ollama server URL | `http://localhost:11434` |
| `model` | Ollama model navn | `translategemma:4b` |
| `targetLang` | Crowdin sprogkode | `tr` |

### 5. Start serveren

```bash
node start.js
# eller på Windows:
start.bat
```

### 6. Åbn UI'en

Åbn **http://127.0.0.1:3000**. Serveren udskriver den lokale URL ved start. Indstil `HOST=0.0.0.0` for også at vise LAN-URL'en.

## Brug

1. Vælg et projekt i sidepanelet.
2. Når et projekt er valgt, vises mode-fanen og pagination.
3. Filtrer strenge efter mode (ikke oversat, ikke godkendt, alle) og efter søgetekst.
4. Oversæt de synlige strenge eller enkelte strenge; resultaterne går til review-køen.
5. Skriv de godkendte oversættelser til Crowdin fra review-siden.

## Opdatering

Kør opdatereren igen for at kontrollere efter nye commits:

```bash
node start.js
```

Opdatereren sammenligner commit-ID'er og springer nedladningen over, når der ikke er sket noget. Den bevarer `config.json` og `secret.key`.

## Noter

- Crowdin er skrive-kun: eksisterende oversættelser overskrives ikke; en 409-konflikt vises, hvis nogen allerede har oversat en streng.
- Token'et er gemt krypteret; nøglen er i `secret.key` (gem den ikke).
- UI'ens sprog følger den konfigurerede `targetLang`.

## Licens

MIT
