# Crowdin Translator by Ollama

Pieni verkkotyökalu, joka kääntää Crowdin lähdekoodin merkit paikallisella Ollama-mallilla. Se toimii Node.js:llä ja tarjoaa staattisen käyttöliittymän.

## Edellytykset

- Node.js 18 tai uudempi
- Ollama toiminnassa paikallisesti (oletus URL: `http://localhost:11434`)
- Crowdin henkilökohtainen pääsytoken, jossa on oikeudet `project.source.string` (luku) ja `project.translation` (luku/kirjoitus)

## Asennus

### 1. Lataa päivitys

Luo tyhjä kansio, ja sitten lataa `start.js` tähän kansioon käyttämällä tätä komentoa:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Käynnistä päivitys

```bash
node start.js
```

Päivitys lataa sovelluksen samaan kansioon ja säilyttää config.json- ja secret.key-tiedostosi.

### 3. Asenna Ollama

```bash
# Käynnistä Ollama
ollama serve

# Hae translation-malli (suositeltavaa)
ollama pull translategemma:4b
```

### 4. Määritä sovellus


Voit myös konfiguroida kaiken **Asetukset** -paneelista käyttöliittymässä. Pääkentät ovat:

| Kenttä | Kuvaus | Oletusarvo |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token, joka on salattu AES-256-GCM:llä (asetetaan käyttöliittymässä) | — |
| `ollamaUrl` | Ollama-palvelimen URL | `http://localhost:11434` |
| `model` | Ollama-mallin nimi | `translategemma:4b` |
| `targetLang` | Crowdin kielen koodi | `tr` |

### 5. Käynnistä palvelin

```bash
node start.js
# tai Windowsissa:
start.bat
```

### 6. Avaa käyttöliittymä

Avaa **http://127.0.0.1:3000**. Palvelin tulostaa paikallisen URL:n käynnistyessään. Aseta `HOST=0.0.0.0`, jotta myös LAN-URL näkyy.

## Käyttö

1. Valitse projekti sivupalkista.
2. Kun projekti on valittu, näytetään tilat ja sivutus.
3. Suodattaa merkit tilan (kääntämätön, hyväksymätön, kaikki) ja hakutekstin mukaan.
4. Käännä näkyvät merkit tai yksittäiset merkit; tulokset menevät hyväksymisjonoon.
5. Kirjoita hyväksytyt käännökset Crowdiin hyväksymis-sivulta.

## Päivittäminen

Käynnistä päivitys uudelleen, jotta voidaan tarkistaa uudet commitit:

```bash
node start.js
```

Päivitys vertaa commit-tunnuksia ja ohittaa latauksen, jos mitään ei ole muuttunut. Se säilyttää `config.json` ja `secret.key` -tiedostot.

## Huomioitavaa

- Crowdin on kirjoitustoiminto: olemassa olevat käännökset eivät ole päivitettävissä; saat virheen, jos joku on jo kääntänyt merkin.
- Token on tallennettu salattuina; avain on tiedostossa `secret.key` (älä commitoi sitä).
- Käyttöliittymän kieli noudattaa määritettyä `targetLang` -arvoa.

## Lisenssi

MIT
