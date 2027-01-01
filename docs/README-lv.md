# Crowdin Translator by Ollama

Mazs tīmekļa rīks, kas tulko Crowdin avota tekstu ar vietējo Ollama modeli. Tas darbojas ar Node.js un nodrošina statisku UI.

## Pievakstāmie elementi

- Node.js 18 vai jaunāka versija
- Ollama darbojas vietēji (pēc nokārtas URL `http://localhost:11434`)
- Crowdin personāla API atslēga ar tiesībām `project.source.string` (lasīt) un `project.translation` (lasīt/rakstīt)

## Instalācija

### 1. Lejupielādēt atjauninātāju

Izveidot tukšu mapu, pēc tam lejupielādēt `start.js` šajā mapē, izmantojot šo komandu:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Palaidīt atjauninātāju

```bash
node start.js
```

Programmas atjauninātājs lejupielādē programmu tajā pašā folderā, saglabājot jūsu config.json un secret.key failus.

### 3. Iestatīt Ollama

```bash
# Palaidīt Ollama
ollama serve

# Lejupielādēt tulkošanas modeli (iesakot)
ollama pull translategemma:4b
```

### 4. Iestatīt lietojumprogrammu


Vai arī visu var konfigurēt, izmantojot **Iestatījumu** panelī UI. Galvenie lauki ir:

| Lauks | Apraksts | Nokārtas vērtība |
|---|---|---|
| `crowdinTokenEnc` | Crowdin atslēga, noslēpta ar AES-256-GCM (ierakstīts ar UI) | — |
| `ollamaUrl` | Ollama servera URL | `http://localhost:11434` |
| `model` | Ollama modelis nosaukums | `translategemma:4b` |
| `targetLang` | Crowdin valodas kods | `tr` |

### 5. Palaidīt serveri

```bash
node start.js
# vai Windows:
start.bat
```

### 6. Atvērt UI

Atvērt **http://127.0.0.1:3000**. Serveris izdrukā vietējo URL, kad sākas. Lai arī LAN URL būtu redzams, iestatiet `HOST=0.0.0.0`.

## Izmantošana

1. Izvēlēties projektu sāmsarā.
2. Pēc projekta izvēles parādās režīma joslas un failu pārlaišana.
3. Filtruēt tekstu pēc režīma (neatbalstīts, apstiprināts, visi) un pēc meklēšanas teksta.
4. Tulkot redzamus tekstu vai atsevišķus tekstus; rezultāti tiek novietoti pārskatīšanas rindā.
5. Rakstīt apstiprinātus tulkojumus Crowdin no pārskatīšanas lapas.

## Atjaunināšana

Atkal palaidīt atjauninātāju, lai pārbaudītu jaunus commitus:

```bash
node start.js
```

Atjauninātājs salīdzina commit ID un pārlaiž, ja nav mainījušies. Tas saglabā `config.json` un `secret.key`.

## Piezīmes

- Crowdin ir tikai rakstīšanas režīms: esošās tulkojumi netiek pārvietoti; tiek rādīts 409 konflikts, ja kāds jau ir tulkojis tekstu.
- Atslēga ir noslēpta; atslēga atrodas `secret.key` (neievietojiet to).
- UI valoda atbilst konfigurētajam `targetLang`.

## Licence

MIT