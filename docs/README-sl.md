# Crowdin Translator by Ollama

Majhen spletni orodje za prevajanje izvorne niz Crowdin s lokalnim modelom Ollama. Deluje na Node.js in zagotavlja statično uporabniško vmesnico.

## Zahtevane predvsem

- Node.js 18 ali kasneje
- Ollama, ki teče lokalno (privzeti URL: `http://localhost:11434`)
- Crowdin osebni dostopni token z dovoljenji `project.source.string` (ber) in `project.translation` (ber/piše)

## Namestitev

### 1. Prenesite posodbitev

Ustvarite prazen slož, nato pa datoteko `start.js` v njem naložite s tem ukazom:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Uporabite posodbitev

```bash
node start.js
```

Programsko posodabljanje prenese aplikacijo v isto mapo in ohranja vaš `config.json` in `secret.key`.

### 3. Konfigurirajte Ollama

```bash
# Zaženite Ollama
ollama serve

# Pripravite model prevajanja (priporočljivo)
ollama pull translategemma:4b
```

### 4. Konfigurirajte aplikacijo


Lahko konfigurirate vse tudi iz **Panelu nastavitve** v uporabniški vmesnici. Osnovna polja so:

| Polje | Opis | Privzeto |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token šifriran z AES-256-GCM (nastavite preko UI) | — |
| `ollamaUrl` | URL Ollama strežnika | `http://localhost:11434` |
| `model` | Ime model Ollama | `translategemma:4b` |
| `targetLang` | Koda jezika Crowdin | `tr` |

### 5. Zaženite strežnik

```bash
node start.js
# ali na Windows:
start.bat
```

### 6. Odprite uporabniško vmesnico

Odprite **http://127.0.0.1:3000**. Strežnik izpiše lokalni URL ob začetku. Za prikaz tudi LAN URL nastavite `HOST=0.0.0.0`.

## Uporaba

1. Izberite projekt na stranezi.
2. Po izbiri projekta se pojavijo lahko okna in navigacija po straneh.
3. Filtrirajte niz na podlagi načina (neprivezani, neodobreni, vsi) in po tekst polja za iskanje.
4. Prevedite vidne niz ali posamezne niz, rezultati se posredujejo v red za preverjanje.
5. Pišite odobrene prevode v Crowdin iz strani za preverjanje.

## Posodobitve

Za preverjanje novih sprememb znova zaženite posodbitev:

```bash
node start.js
```

Posodbitev primerja ID sprememb in preskoči prenos, če ni bilo sprememb. Ohranja `config.json` in `secret.key`.

## Opombe

- Crowdin je samo za pisanje: obstoječi prevodi niso nadomeščeni; pri pojavitvi konflikta se prikaže napaka 409, če ga nekdo že prevedel.
- Token je shranjen šifrirano; ključ je v `secret.key` (ne posredujte ga).
- Uporabniška vmesnica uporablja jezik, ki je konfiguriran v `targetLang`.

## Licenca

MIT
