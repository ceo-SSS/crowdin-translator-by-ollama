# Crowdin Translator by Ollama

Mali web alat za prevođenje izvorskih stringova Crowdina pomoću lokalnog Ollama modela. Pokreće se na Node.js i pruža statični UI.

## Preduvjeti

- Node.js 18 ili noviji
- Ollama koji radi lokalno (zadan URL: `http://localhost:11434`)
- Crowdin Personal Access Token s dopuštenjima `project.source.string` (čitanje) i `project.translation` (čitanje/pis)

## Instalacija

### 1. Preuzmite alat za ažuriranje

Kreirajte praznu mapu, a zatim preuzmite `start.js` u nju pomoću ove naredbe:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Pokrenite alat za ažuriranje

```bash
node start.js
```

Aplikacija se preuzima i instalira u istu mapu, a vaša konfiguracija (config.json) i ključ (secret.key) ostaju nepromijenjeni.

### 3. Postavite Ollama

```bash
# Pokrenite Ollama
ollama serve

# Preuzmite model za prevođenje (preporučeno)
ollama pull translategemma:4b
```

### 4. Konfigurirajte aplikaciju


Možete konfigurirati sve i iz **Settings** panela u UI. Glavni polja su:

| Polje | Opis | Zadani |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token šifiran AES-256-GCM (postavljeno putem UI) | — |
| `ollamaUrl` | URL Ollama servera | `http://localhost:11434` |
| `model` | Ime Ollama modela | `translategemma:4b` |
| `targetLang` | Kod jezika Crowdina | `tr` |

### 5. Pokrenite server

```bash
node start.js
# ili na Windows:
start.bat
```

### 6. Otvorite UI

Otvorite **http://127.0.0.1:3000**. Server štampa lokalni URL na početku. Postavite `HOST=0.0.0.0` da biste prikazali i LAN URL.

## Upotreba

1. Odaberite projekt u lijevoj strani.
2. Nakon odabira projekta pojavljuju se tabovi i paginacija za modu.
3. Filtrirajte stringove po modima (neprevedeni, neodobreni, svi) i po tekstualnom pretraživanju.
4. Prevodite vidljive stringove ili pojedinačne stringove; rezultati se šalju u red za pregled.
5. Pišite odobrene prijevoje u Crowdin iz stranice za pregled.

## Ažuriranje

Ponovno pokrenite alat za ažuriranje kako biste provjerili za nove komite:

```bash
node start.js
```

Alat za ažuriranje uspoređuje ID-ove komita i izbjegava preuzimanje kada ništa nije promijenjeno. Čuva `config.json` i `secret.key`.

## Bilješke

- Crowdin je samo za pisanje: postojeći prijevoji se ne nadograđuju; prikazuje se greška 409 kada je nekdo već prijevodio string.
- Token se pohranjuje šifriranim; ključ se nalazi u `secret.key` (nemojte ga kopirati).
- Jezik UI slijedi konfigurirani `targetLang`.

## Licence

MIT
