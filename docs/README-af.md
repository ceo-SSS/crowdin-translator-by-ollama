# Crowdin Translator deur Ollama

'n Klein web-instrument om Crowdin-strings met 'n plaaslike Ollama-model te vertaal. Dit loop op Node.js en bied 'n statiese UI.

## Vereistes

- Node.js 18 of later
- Ollama wat plaaslik loop (default URL `http://localhost:11434`)
- 'n Crowdin Persoonlike Toegangstoken met die skil: `project.source.string` (lees) en `project.translation` (lees/skryf)

## Installasie

### 1. Laai die updater af

Skep 'n leë folder, en laai daarna `start.js` in daarin met hierdie bevel:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Voer die updater uit

```bash
node start.js
```

Die aansoek word deur die oppdateringsprogram na dieselfde gids gedownload, en die `config.json` en `secret.key` lêers bly in plek.

### 3. Stel Ollama op

```bash
# Begin Ollama
ollama serve

# Trek 'n vertaalmodel af (aanbeveel)
ollama pull translategemma:4b
```

### 4. Stel die aansoek in


Jy kan ook alles konfigureer vanaf die **Instellings** paneel in die UI. Die belangrikste velde is:

| Veld | Beskrywing | Standaard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin-token versleutel met AES-256-GCM (gekonfigureer via die UI) | — |
| `ollamaUrl` | Ollama-server URL | `http://localhost:11434` |
| `model` | Ollama-model naam | `translategemma:4b` |
| `targetLang` | Crowdin-taalkode | `tr` |

### 5. Begin die server

```bash
node start.js
# of op Windows:
start.bat
```

### 6. Open die UI

Open **http://127.0.0.1:3000**. Die server druk die plaaslike URL uit op begin. Stel `HOST=0.0.0.0` in om ook die LAN-URL te wys.

## Gebruik

1. Kies 'n projek in die sybalk.
2. Ná 'n projek te hê, verskyn die modus-tabben en paginasie.
3. Filter strings op modus (onvertaal, nie goedgekeurde, almal) en op soektaks.
4. Vertaal geskenke strings of individuele strings; die resultate gaan na die oorslag.
5. Skryf goedgekeurde vertalings na Crowdin vanaf die oorslag bladsy.

## Opdatering

Voer die updater weer uit om na nuwe commits te kyk:

```bash
node start.js
```

Die updater verteenwoordig ID'e en skip die aflaai wanneer niks verander het nie. Dit bewaar `config.json` en `secret.key`.

## Notas

- Crowdin is slegs leesbaar: bestaande vertalings word nie oortitiseer nie; 'n 409-konflikt word getoon as iemand anders 'n string vertaal het.
- Die token word versleutel gestoor; die sleutel is in `secret.key` (commit dit nie).
- Die UI-taal volg die geconfigureerde `targetLang`.

## Lisensie

MIT
