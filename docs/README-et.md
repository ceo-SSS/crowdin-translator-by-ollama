# Crowdin Translator by Ollama

Väike veebirakendus, mis tõlgib Crowdi allika stringe kohalike Ollama mudelite abil. See töötab Node.js-il ja pakub staatilist kasutajaliidest.

## Vahendid

- Node.js 18 või hilisem
- Ollama, mis töötab kohalikul masinal (oletuslik URL `http://localhost:11434`)
- Crowdi personali juurdepääsu token, millel on scope'id `project.source.string` (loeb) ja `project.translation` (loeb/kirjutab)

## Paigaldamine

### 1. Lae alla uuendaja

Loo tühi kaust, seejärel lae `start.js` selle alla, kasutades järgmist käsu:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Jälgi uuendajat

```bash
node start.js
```

Autoupdater alla laeb rakenduse sama kausta, säilitades samas teie config.json ja secret.key failid.

### 3. Seadistage Ollama

```bash
# Käivita Ollama
ollama serve

# Lae alla tõlketõlg (soovitav)
ollama pull translategemma:4b
```

### 4. Konfigureeri rakendust


Võid konfigureerida ka kõik **Settings** paneelis kasutajaliideses. Peamised väljad on:

| Väljalang
|---|---|---|
| `crowdinTokenEnc` | Crowdi token, mis on enkriptitud AES-256-GCM-iga (määratud kasutajaliideses) | — |
| `ollamaUrl` | Ollama serveri URL | `http://localhost:11434` |
| `model` | Ollama mudeli nimi | `translategemma:4b` |
| `targetLang` | Crowdi keel | `tr` |

### 5. Käivita server

```bash
node start.js
# või Windows-is:
start.bat
```

### 6. Ava kasutajaliides

Ava **http://127.0.0.1:3000**. Server kuvab kohalik URL alustamisel. Määra `HOST=0.0.0.0`, et kuvada ka LAN URL.

## Kasutus

1. Vali projekt kõrvalpaneelist.
2. Pärast projekti valimist ilmnevad moodi tabid ja siduda.
3. Filtreeri stringid moodi järgi (untranslated, unapproved, all) ja tekstile järgi.
4. Tõlgi nähtavad stringid või ühed stringid; tulemused lähevad ülevaatusjärjekorda.
5. Kirja heakskiidud tõlked Crowdini ülevaatusjärjekorrast.

## Päivitamine

Jälgi uuendajat uute commitide kontrollimiseks:

```bash
node start.js
```

Uuendaja võrdleb commit ID-sid ja ei alla uuesti, kui midagi ei ole muutunud. See säilitab `config.json` ja `secret.key` failid.

## Mõtteid

- Crowdi on ainult kirjutamiseks: olemasolevad tõlked ei asendata; ilmub vea 409, kui keegi on juba stringi tõlkinud.
- Token on salvestatud enkriptitud kujul; võti on failis `secret.key` (ei tohi commitida).
- Kasutajaliidese keel järgib konfigureeritud `targetLang`.

## Litsents

MIT
