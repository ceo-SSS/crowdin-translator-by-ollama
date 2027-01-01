# Crowdin Translator od Ollama

Malý webový nástroj pro překlad zdrojových řetězců Crowdin pomocí lokálního modelu Ollama. Spouští se na Node.js a poskytuje statické uživatelské rozhraní.

## Požadavky

- Node.js 18 nebo novější
- Ollama spuštěné lokálně (výchozí URL `http://localhost:11434`)
- Crowdin Personal Access Token s rozsahy `project.source.string` (čtení) a `project.translation` (čtení/zápis)

## Instalace

### 1. Stáhněte aktualizátor

Vytvořte prázdné složky a poté stáhněte soubor `start.js` do ní pomocí tohoto příkazu:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Spusťte aktualizátor

```bash
node start.js
```

Aktualizátor stahuje aplikaci do stejného složku a zachovává váš soubor config.json a secret.key.

### 3. Nastavte Ollama

```bash
# Spusťte Ollama
ollama serve

# Stáhněte model pro překlad (doporučeno)
ollama pull translategemma:4b
```

### 4. Nakonfigurujte aplikaci


Můžete také nakonfigurovat vše z panelu **Nastavení** v uživatelském rozhraní. Hlavní pole jsou:

| Pole | Popis | Výchozí |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token zakódovaný pomocí AES-256-GCM (nastaví se v UI) | — |
| `ollamaUrl` | URL serveru Ollama | `http://localhost:11434` |
| `model` | Název modelu Ollama | `translategemma:4b` |
| `targetLang` | Kód jazyka Crowdin | `tr` |

### 5. Spusťte server

```bash
node start.js
# nebo na Windows:
start.bat
```

### 6. Otevřete UI

Otevřete **http://127.0.0.1:3000**. Server vypíše lokální URL při spuštění. Nastavte `HOST=0.0.0.0`, abyste zobrazili i URL pro LAN.

## Použití

1. Vyberte projekt v bočním panelu.
2. Po výběru projektu se zobrazí záložky a paginace pro režimy.
3. Filtrujte řetězce podle režimu (překlad, schválený, všechny) a podle textu vyhledávání.
4. Přeložte viditelné řetězce nebo jednotlivé řetězce; výsledky se posílají do fronty pro revizi.
5. Pište schválené překlady do Crowdin z stránky pro revizi.

## Aktualizace

Spusťte aktualizátor znovu, abyste zkontrolovali nové commity:

```bash
node start.js
```

Aktualizátor porovnává ID commitů a bez změny se stáhnou jen nové verze. Zachová `config.json` a `secret.key`.

## Poznámky

- Crowdin je pouze pro zápis: existující překlady se nepřepisují; zobrazí se chyba 409, pokud už někdo překládl daný řetězec.
- Token je uložen zakódovaný; klíč je v `secret.key` (neukládejte ho).
- Jazyk uživatelského rozhraní odpovídá nakonfigurovanému `targetLang`.

## Licence

MIT
