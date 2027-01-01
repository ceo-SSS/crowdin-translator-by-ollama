# Crowdin Translator ni Ollama

Isang maliit na web tool na nagta-translate ng mga string mula sa Crowdin gamit ang lokal na Ollama model. Ito ay tumatakbo sa Node.js at nagbibigay ng static UI.

## Mga Kinakailangan

- Node.js 18 o mas mataas
- Ang Ollama ay tumatakbo nang lokal (default URL `http://localhost:11434`)
- Isang Crowdin Personal Access Token na may mga scope na `project.source.string` (basahin) at `project.translation` (basahin/isulat)

## Pag-install

### 1. I-download ang updater

Gumawa ng isang walang laman na folder, pagkatapos ay i-download ang `start.js` dito gamit ang sumusunod na command:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Patakbuhin ang updater

```bash
node start.js
```

Ang updater ay nagda-download ng application sa parehong folder at pinapanatili ang iyong config.json at secret.key.

### 3. I-set up ang Ollama

```bash
# Simulan ang Ollama
ollama serve

# Kumuha ng translation model (inirerekomenda)
ollama pull translategemma:4b
```

### 4. I-configure ang application


Maaari mo ring i-configure ang lahat sa pamamagitan ng **Settings** panel sa UI. Ang pangunahing mga field ay:

| Field | Paglalarawan | Default |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token na naka-encrypt gamit ang AES-256-GCM (itakda sa pamamagitan ng UI) | — |
| `ollamaUrl` | URL ng Ollama server | `http://localhost:11434` |
| `model` | Pangalan ng Ollama model | `translategemma:4b` |
| `targetLang` | Code ng wika sa Crowdin | `tr` |

### 5. Simulan ang server

```bash
node start.js
# o sa Windows:
start.bat
```

### 6. Buksan ang UI

Buksan ang **http://127.0.0.1:3000**. Ang server ay nagpi-print ng lokal na URL sa simula. Itakda ang `HOST=0.0.0.0` upang ipakita rin ang LAN URL.

## Paggamit

1. Piliin ang isang proyekto sa sidebar.
2. Pagkatapos piliin ang isang proyekto, lumalabas ang mga tab ng mode at pag-paginate.
3. I-filter ang mga string ayon sa mode (hindi pa nagawa, hindi pa aprubado, lahat) at sa pamamagitan ng paghahanap.
4. I-translate ang nakikitang mga string o indibidwal na mga string; ang mga resulta ay pumupunta sa review queue.
5. Isulat ang mga aprubadong translation sa Crowdin mula sa review page.

## Pag-update

Patakbuhin muli ang updater upang tingnan kung may mga bagong commit:

```bash
node start.js
```

Ang updater ay naghahambing ng mga ID ng commit at hindi nagda-download kung walang pagbabago. Pinapanatili nito ang `config.json` at `secret.key`.

## Mga Tala

- Ang Crowdin ay write-only: hindi ina-overwrite ang mga umiiral na translation; ipinapakita ang 409 conflict kung may isa pang tao na nag-translate ng string.
- Ang token ay naka-store na naka-encrypt; ang key ay nasa `secret.key` (huwag itong i-commit).
- Ang wika ng UI ay sumusunod sa naka-configure na `targetLang`.

## Lisensya

MIT
