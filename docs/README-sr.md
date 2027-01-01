# Crowdin Translator od Ollama

Mali web alat za prevođenje izvornih stringova Crowdin-a pomoću lokalnog modela Ollama. Pokreće se na Node.js i pruža statični UI.

## Preduvjeti

- Node.js 18 ili novije
- Ollama koji se pokreće lokalno (default URL `http://localhost:11434`)
- Crowdin Personal Access Token sa scopes `project.source.string` (čitanje) i `project.translation` (čitanje/pis)

## Instalacija

### 1. Preuzmite alat za ažuriranje

Kreirajte praznu mapu, a zatim preuzmite `start.js` u nju pomoću sledeće komande:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Pokrenite alat za ažuriranje

```bash
node start.js
```

Апdater preuzima aplikaciju u isti folder i zadržava vaš `config.json` i `secret.key`.

### 3. Konfiguracija Ollama

```bash
# Pokrenite Ollama
ollama serve

# Uklonite model za prevođenje (preporučeno)
ollama pull translategemma:4b
```

### 4. Konfiguracija aplikacije


Takođe možete konfigurirati sve iz **Settings** panel-a u UI. Glavni polja su:

| Polje | Opis | Zadani |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token šifiran sa AES-256-GCM (postavi preko UI) | — |
| `ollamaUrl` | URL Ollama servera | `http://localhost:11434` |
| `model` | Ime modela Ollama | `translategemma:4b` |
| `targetLang` | Kod jezika Crowdin-a | `tr` |

### 5. Pokrenite server

```bash
node start.js
# ili na Windows:
start.bat
```

### 6. Otvorite UI

Otvorite **http://127.0.0.1:3000**. Server štampa lokalni URL na startu. Postavite `HOST=0.0.0.0` da bi se prikazao i LAN URL.

## Upotreba

1. Izaberite projekt u bočnom panelu.
2. Nakon izbora projekta, se pojavljuju tabovi i navigacija.
3. Filtrirajte stringove po režimu (neprevedeni, neprihvaćeni, svi) i po tekstu pretrage.
4. Prevodite vidljive stringove ili pojedinačne stringove; rezultati idu u red za reviziju.
5. Pišite odobrene prevođenja u Crowdin sa stranice za reviziju.

## Ažuriranje

Ponovite pokretanje alata za ažuriranje da biste proverili za nove komite:

```bash
node start.js
```

Alat za ažuriranje komparira ID-eve komita i izbegava preuzimanje kada ništa nije promenjeno. Čuva `config.json` i `secret.key`.

## Napomene

- Crowdin je samo za pisanje: postojeći prevodi se ne prepisuju, prikazuje se greška 409 kada neko već preveo string.
- Token se čuva šifrovano; ključ se nalazi u `secret.key` (ne komitujte ga).
- Jezik UI sledi konfigurisan `targetLang`.

## Licenca

MIT
