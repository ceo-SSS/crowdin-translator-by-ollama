# Crowdin Translator av Ollama

Et lite web-verktøy som oversetter Crowdin-kildetekster med en lokal Ollama-modell. Det kjører på Node.js og serverer et statisk brukergrensesnitt.

## Forutsetninger

- Node.js 18 eller nyere
- Ollama kjører lokalt (standard URL: `http://localhost:11434`)
- En Crowdin Personlig Tilgangstoken med følgende tillatelser: `project.source.string` (lese) og `project.translation` (lese/skrive)

## Installasjon

### 1. Last ned oppdatereren

Opprett en tom mappe, og last deretter ned `start.js` inn i den med denne kommandoen:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Kjør oppdatereren

```bash
node start.js
```

Oppdatereren laster ned applikasjonen til samme mappe og bevarer din config.json og secret.key.

### 3. Konfigurer Ollama

```bash
# Start Ollama
ollama serve

# Hent en oversettelsesmodell (anbefalt)
ollama pull translategemma:4b
```

### 4. Konfigurer applikasjonen


Du kan også konfigurere alt fra **Innstillinger** panelet i brukergrensesnittet. De viktigste feltene er:

| Felt | Beskrivelse | Standard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin-token kryptert med AES-256-GCM (innstilt via brukergrensesnittet) | — |
| `ollamaUrl` | Ollama-server URL | `http://localhost:11434` |
| `model` | Ollama-modellnavn | `translategemma:4b` |
| `targetLang` | Crowdin-språkcode | `tr` |

### 5. Start serveren

```bash
node start.js
# eller på Windows:
start.bat
```

### 6. Åpne brukergrensesnittet

Åpne **http://127.0.0.1:3000**. Serveren skriver ut den lokale URL-en ved oppstart. Sett `HOST=0.0.0.0` for å også vise LAN-URL-en.

## Bruk

1. Velg et prosjekt i sidepanelet.
2. Etter at et prosjekt er valgt, vises modus-faner og paginering.
3. Filtrer strenger etter modus (uten oversatt, ikke godkjent, alle) og etter søketekst.
4. Oversatt synlige strenger eller enkeltstrenger; resultatene går til gjennomgangskøen.
5. Skriv godkjente oversettelser til Crowdin fra gjennomgangssiden.

## Oppdatering

Kjør oppdatereren igjen for å sjekke etter nye commits:

```bash
node start.js
```

Oppdatereren sammenligner commit-ID-er og hopper over nedlastingen når ingenting har endret seg. Den bevarer `config.json` og `secret.key`.

## Notater

- Crowdin er skrive-bare: eksisterende oversettelser blir ikke overskrevet; en 409-konflikt vises hvis noen andre allerede har oversatt en streng.
- Tokenen lagres kryptert; nøkkelen finnes i `secret.key` (ikke committ den).
- Brukergrensesnittets språk følger den konfigurerte `targetLang`.

## Lisens

MIT
