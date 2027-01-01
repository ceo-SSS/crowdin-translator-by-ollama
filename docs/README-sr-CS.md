# Crowdin Translator by Ollama

Mali web alat za prevođenje izvorskih stringova Crowdin-a koristeći lokalni Ollama model. Radi na Node.js-u i pruža statični UI.

## Zahtevi

- Node.js 18 ili noviji
- Ollama koji radi lokalno (default URL `http://localhost:11434`)
- Personalni token Crowdin-a sa ovlašćenjima `project.source.string` (čitanje) i `project.translation` (čitanje/pisanje)

## Instalacija

### 1. Preuzmite alat za ažuriranje

Създайте празна папиру, а затим преузмите `start.js` у њу користећи следећу команду:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Pokrenite alat za ažuriranje

```bash
node start.js
```

Апdater преузима апликацију у исту папир, и чува ваш config.json и secret.key.

### 3. Konfiguracija Ollama

```bash
# Pokrenite Ollama
ollama serve

# Preuzmite model za prevođenje (preporučeno)
ollama pull translategemma:4b
```

### 4. Konfiguracija aplikacije


Možete konfigurirati sve i kroz **Settings** panel u UI-ju. Glavna polja su:

| Polje | Opis | Default |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token šifrovan AES-256-GCM (postavljeno kroz UI) | — |
| `ollamaUrl` | URL Ollama servera | `http://localhost:11434` |
| `model` | Ime Ollama modela | `translategemma:4b` |
| `targetLang` | Kôd jezika Crowdin-a | `tr` |

### 5. Pokrenite server

```bash
node start.js
# ili na Windows:
start.bat
```

### 6. Otvorite UI

Otvorite **http://127.0.0.1:3000**. Server štampa lokalni URL na startu. Postavite `HOST=0.0.0.0` da biste prikazali i LAN URL.

## Upotreba

1. Izaberite projekt u bočnom panelu.
2. Nakon izbora projekta, pojavljuju se tablice i paginacija.
3. Filtrirajte stringove po režimu (neprevedeni, neodobreni, svi) i po tekstu pretrage.
4. Prevodite vidljive stringove ili pojedinačne stringove; rezultati idu u red za preglasanje.
5. Pišite odobrene prevode u Crowdin sa stranice za preglasanje.

## Ažuriranje

Pokrenite alat za ažuriranje ponovo da biste proverili za nove commit-ove:

```bash
node start.js
```

Alat za ažuriranje komparira ID-ove commit-ova i izbegava preuzimanje kada ništa nije promenjeno. Čuva `config.json` i `secret.key`.

## Napomene

- Crowdin je pisani režim: postojeći prevodi se ne prekidaju; prikazuje se greška 409 kada neko već prevodi string.
- Token se čuva šifrovan; ključ se nalazi u `secret.key` (nemojte ga prekopirati).
- Jezik UI prati konfigurirani `targetLang`.

## Licenca

MIT
