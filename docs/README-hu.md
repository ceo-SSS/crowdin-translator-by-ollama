# Crowdin Translator by Ollama

Egy kis webes eszköz, amely a helyi Ollama modell segítségével fordítja le a Crowdin forrás szövegeit. Node.js-en fut, és statikus felületet kínál.

## Előfeltételek

- Node.js 18 vagy újabb
- Helyileg futó Ollama (alapértelmezett URL: `http://localhost:11434`)
- Crowdin személyes hozzáférési token a `project.source.string` (olvasás) és `project.translation` (olvasás/írás) tartományokkal

## Telepítés

### 1. Letöltés a frissítő

Hozzon létre egy üres mappát, majd töltse le a `start.js` fájlt a következő paranccsal:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. A frissítő futtatása

```bash
node start.js
```

Az frissítő az alkalmazást ugyanabba a mappába tölt le, és megőrzi a config.json és a secret.key fájljait.

### 3. Ollama beállítása

```bash
# Elindítsd az Ollama-t
ollama serve

# Szerezz be egy fordítási modellt (ajánlott)
ollama pull translategemma:4b
```

### 4. Az alkalmazás konfigurálása


Az alkalmazást konfigurálhatsz a **Beállítások** panelban is. A fő beállítások:

| Beállítás | Leírás | Alapértelmezett |
|---|---|---|
| `crowdinTokenEnc` | Crowdin token, amelyet AES-256-GCM-mel titkosított (a UI-n keresztül beállítható) | — |
| `ollamaUrl` | Ollama szerver URL-je | `http://localhost:11434` |
| `model` | Ollama modell neve | `translategemma:4b` |
| `targetLang` | Crowdin nyelvi kód | `tr` |

### 5. A szerver indítása

```bash
node start.js
# vagy Windows-on:
start.bat
```

### 6. A felület megnyitása

Nyisd meg a **http://127.0.0.1:3000**. A szerver a betöltéskor kiírja a helyi URL-t. A `HOST=0.0.0.0`-t beállítva a LAN-en is megtekinthető.

## Használat

1. Válassz egy projektet a mellette található menüből.
2. Amikor egy projekt kiválasztva, megjelennek a módok és a págról való navigáció.
3. Szűrd a szövegeket a mód (új, elfogadott, minden) és a keresési szöveg alapján.
4. Fordítsd le a látható szövegeket, vagy egyetlen szöveget; az eredményeket a megtekintési sorba helyezed.
5. Írd le a Crowdinre az elfogadott fordításokat a megtekintési oldalon.

## Frissítés

Futass újra a frissítőt, hogy ellenőrizd az új commit-okat:

```bash
node start.js
```

A frissítő összehasonlítható a commit-id-k, és nem tölt le semmit, ha semmi sem változott. Megőrzi a `config.json` és a `secret.key` fájlokat.

## Megjegyzések

- A Crowdin csak írásra engedélyezett: az meglévő fordításokat nem írja át; 409 hibát jelenít meg, ha valaki már fordított egy szöveget.
- A token titkosított formában tárolva; a kulcs a `secret.key` fájlban található (ne feltesd a fájlt a git repository-ba).
- A felület nyelve követi a konfigurált `targetLang` beállítást.

## Licenc

MIT
