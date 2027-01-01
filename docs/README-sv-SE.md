# Crowdin Translator av Ollama

Ett litet webbaserat verktyg för att översätta Crowdin-källtexter med en lokal Ollama-modell. Det körs med Node.js och serverar ett statiskt gränssnitt.

## Förkunskaper

- Node.js 18 eller senare
- Ollama körs lokalt (standard URL `http://localhost:11434`)
- Ett Crowdin Personal Access Token med behörigheterna `project.source.string` (läsa) och `project.translation` (läsa/skriva)

## Installation

### 1. Ladda ner uppdateraren

Skapa en tom mapp, och ladda sedan ner `start.js` i den med följande kommando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Kör uppdateraren

```bash
node start.js
```

Uppdateraren laddar ner applikationen till samma mapp och behåller din config.json och secret.key.

### 3. Konfigurera Ollama

```bash
# Starta Ollama
ollama serve

# Hämta en översättningsmodell (rekommenderas)
ollama pull translategemma:4b
```

### 4. Konfigurera applikationen


Du kan också konfigurera allt från **Inställningar** panelen i gränssnittet. De viktigaste fälten är:

| Fält | Beskrivning | Standard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin-token krypterad med AES-256-GCM (ställt in via UI) | — |
| `ollamaUrl` | Ollama-server URL | `http://localhost:11434` |
| `model` | Ollama-modellnamn | `translategemma:4b` |
| `targetLang` | Crowdin språkkod | `tr` |

### 5. Starta servern

```bash
node start.js
# eller på Windows:
start.bat
```

### 6. Öppna gränssnittet

Öppna **http://127.0.0.1:3000**. Servern skriver ut den lokala URL:en vid start. Ställ in `HOST=0.0.0.0` för att också visa LAN-URL:en.

## Användning

1. Välj ett projekt i sidpanelen.
2. När ett projekt har valts visas flikarna och sidinläsningen.
3. Filtrera strängar efter läge (oöversatt, godkänd, alla) och efter söktext.
4. Översätt synliga strängar eller enskilda strängar; resultaten går till granskningsköet.
5. Skriv godkända översättningar till Crowdin från granskningssidan.

## Uppdatering

Kör uppdateraren igen för att kontrollera efter nya commits:

```bash
node start.js
```

Uppdateraren jämför commit-ID:n och hoppar över nedladdningen när inget har ändrats. Den bevarar `config.json` och `secret.key`.

## Anteckningar

- Crowdin är skrivskyddat: befintliga översättningar skrivs inte över; ett 409-konflikt visas om någon annan redan har översatt en sträng.
- Token lagras krypterat; nyckeln finns i `secret.key` (kom inte med den).
- Gränssnittets språk följer det konfigurerade `targetLang`.

## Licens

MIT
