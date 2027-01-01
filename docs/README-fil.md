# Crowdin Translator by Ollama

Isang maliit na web tool na nagta-translate ng mga string mula sa Crowdin gamit ang isang lokal na modelo ng Ollama. Ito ay tumatakbo sa Node.js at nagbibigay ng isang static na UI.

## Mga Kinakailangan

- Node.js 18 o mas bago
- Ollama na tumatakbo nang lokal (default na URL `http://localhost:11434`)
- Isang Crowdin Personal Access Token na may mga scope na `project.source.string` (pagbabasa) at `project.translation` (pagbabasa/pagsulat)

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

### 3. I-configure ang Ollama

```bash
# Simulan ang Ollama
ollama serve

# I-pull ang isang translation model (inirerekomenda)
ollama pull translategemma:4b
```

### 4. I-configure ang aplikasyon


Maaari mo ring i-configure ang lahat sa pamamagitan ng **Settings** panel sa UI. Ang mga pangunahing field ay:

| Field | Paglalarawan | Default |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token na naka-encrypt gamit ang AES-256-GCM (itinakda sa pamamagitan ng UI) | — |
| `ollamaUrl` | URL ng Ollama server | `http://localhost:11434` |
| `model` | Pangalan ng modelo ng Ollama | `translategemma:4b` |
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
2. Pagkatapos piliin ang isang proyekto, lumalabas ang mga tab at pagination.
3. I-filter ang mga string batay sa mode (hindi pa na-translate, hindi pa naaprubahan, lahat) at sa pamamagitan ng teksto sa paghahanap.
4. I-translate ang mga nakikitang string o mga indibidwal na string; ang mga resulta ay pupunta sa queue ng pagsusuri.
5. Isulat ang mga naaprubahang translation sa Crowdin mula sa pahina ng pagsusuri.

## Pag-update

Patakbuhin muli ang updater upang tingnan ang mga bagong commit:

```bash
node start.js
```

Ang updater ay naghahambing ng mga ID ng commit at hindi nagda-download kung walang pagbabago. Pinapanatili nito ang `config.json` at `secret.key`.

## Tala

- Ang Crowdin ay para lamang sa pagsulat: hindi ina-overwrite ang mga umiiral na translation; ipinapakita ang error 409 kapag may ibang gumamit ng string.
- Ang token ay naka-imbak nang naka-encrypt; ang susi ay nasa `secret.key` (huwag itong i-commit).
- Ang wika ng UI ay sumusunod sa naka-configure na `targetLang`.

## Lisensya

MIT
