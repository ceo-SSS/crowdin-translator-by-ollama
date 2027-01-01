# Crowdin Translator nga Ollama

Një alat web i vogël që transmeton burimet e Crowdin me një model lokal Ollama. Funksionon në Node.js dhe shërbej një antarejnë UI.

## Kërkesa

- Node.js 18 ose më i re
- Ollama që rrijn në lokal (URL standard `http://localhost:11434`)
- Një Token Personal Crowdin me skajtat `project.source.string` (leximi) dhe `project.translation` (leximi/shkrimi)

## Instalim

### 1. Shkruaj azhdguesin

Krijo një folder të boş, pastaj shkruajni `start.js` në atë folder përmes kësaj komande:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Shkruaj azhdguesin

```bash
node start.js
```

Aplikacioni dhe përcaksimet e konfigurimit (config.json dhe secret.key) janë të shkruar në të njëjtën folder.

### 3. Konfiguroj Ollama

```bash
# Shkri Ollama
ollama serve

# Ngarkon një model për përkthim (rekomanduar)
ollama pull translategemma:4b
```

### 4. Konfiguroj aplikacionin


Poashtu, mund të konfigurosh të gjithë përmes panelit "Settings" në antarejnë. Fushat kryesore janë:

| Fushë | Shpjegim | Default |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin që është enkriptuar me AES-256-GCM (set përmes antarejnës) | — |
| `ollamaUrl` | URL i serverit Ollama | `http://localhost:11434` |
| `model` | Emri i modelit Ollama | `translategemma:4b` |
| `targetLang` | Koda e gjuhës Crowdin | `tr` |

### 5. Shkri serverin

```bash
node start.js
# ose në Windows:
start.bat
```

### 6. Hapur antarejnë

Hap **http://127.0.0.1:3000**. Serveri shkron URL-in lokal në fillim. Set `HOST=0.0.0.0` për të treguar edhe URL-in e LAN.

## Zgjedhje

1. Zgjedho një projekt në anën e jashtme.
2. Pas zgjedhjes së një projekti, shfaqen tab-et dhe përfundimet.
3. Filtron burimet sipas modës (e papërkthyer, e aprovuar, të gjitha) dhe duke kërkuar.
4. Transmeton burimet që janë të dukshme, ose burimet të veçanta; rezultatet shkon në renditjen e përkthimit.
5. Shkruaj përkthimin e aprovuar në Crowdin nga faqja e përkthimit.

## Azhdguesje

Shkruaj azhdguesin përsëri për të verifikuar për ndryshime të reja:

```bash
node start.js
```

Azhdguesi krahason ID-t e commit dhe shkruan atë kur nuk ka ndonjë ndrysh. Ruaj `config.json` dhe `secret.key`.

## Notë

- Crowdin është vetëm për shkrimi: përkthimet ekzistuese nuk shkrihen; shfaqet një konflikt 409 kur dikush tjetër ka përkthyer një burim.
- Tokeni ruhet enkriptuar; çelja është në `secret.key` (mos e shkruaj në kohë).
- Antareja përdor gjuhën e konfiguruar `targetLang`.

## Licencë

MIT
