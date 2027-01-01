# Crowdin Translator by Ollama

Un instrument web mic care traduce șirurile din Crowdin folosind un model local Ollama. Rulează pe Node.js și servește o interfață de utilizator statică.

## Cerințe

- Node.js 18 sau mai nou
- Ollama rulează local (URL implicit `http://localhost:11434`)
- Un token de acces personal Crowdin cu permisiunile `project.source.string` (citire) și `project.translation` (citire/scriere)

## Instalare

### 1. Descarcă actualizatorul

Creați un folder gol, apoi descărcați `start.js` în acesta folosind următoarea comandă:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Rulează actualizatorul

```bash
node start.js
```

Actualizatorul descarcă aplicația în același folder și păstrează fișierul config.json și secret.key.

### 3. Configurează Ollama

```bash
# Rulează Ollama
ollama serve

# Descarcă un model de traducere (recomandat)
ollama pull translategemma:4b
```

### 4. Configurează aplicația


De asemenea, poți configura totul din panoul **Settings** din interfața de utilizator. Câmpurile principale sunt:

| Câmp | Descriere | Implicit |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin criptat cu AES-256-GCM (setat prin interfața de utilizator) | — |
| `ollamaUrl` | URL al serverului Ollama | `http://localhost:11434` |
| `model` | Numele modelului Ollama | `translategemma:4b` |
| `targetLang` | Codul limbii Crowdin | `tr` |

### 5. Rulează serverul

```bash
node start.js
# sau pe Windows:
start.bat
```

### 6. Deschide interfața de utilizator

Deschide **http://127.0.0.1:3000**. Serverul afișează URL-ul local la pornire. Setează `HOST=0.0.0.0` pentru a afișa și URL-ul LAN.

## Utilizare

1. Selectează un proiect în bara laterală.
2. După selectarea unui proiect, apar tab-urile și paginarea pentru mod.
3. Filtrează șirurile după mod (neredate, neaprobate, toate) și după text de căutare.
4. Traduce șirurile vizibile sau șiruri individuale; rezultatele merg în coada de revizuire.
5. Scrie traduceri aprobate în Crowdin de pe pagina de revizuire.

## Actualizare

Rulează actualizatorul din nou pentru a verifica dacă există comite noi:

```bash
node start.js
```

Actualizatorul compară ID-urile commit-urilor și sare de descărcare atunci când nu s-au făcut modificări. Păstrează fișierele `config.json` și `secret.key`.

## Note

- Crowdin este de doar scriere: traducările existente nu sunt suprascrise; apare un conflict 409 atunci când cineva altcineva a tradus deja șirul.
- Token-ul este stocat criptat; cheia se află în `secret.key` (nu o comiteți).
- Limbajul interfeței de utilizator urmează codul lingvistic configurat `targetLang`.

## Licență

MIT
