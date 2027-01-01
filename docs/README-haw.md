# Crowdin Translator e Ollama

ʻŌlelo ʻana o nā huna o Crowdin me kahi moʻolelo Ollama hana ʻia ma ka ʻĀina. Hoʻomaʻana i Node.js a me kahi UI static.

## Manaʻo ʻana

- Node.js 18 a i ʻole nā mea hou aku
- Ollama hana ʻia ma ka ʻĀina (URL kūpono: `http://localhost:11434`)
- ʻIke Crowdin Personal Access Token me nā scope `project.source.string` (hoʻike) a me `project.translation` (hoʻike/hana)

## Hoʻomau

### 1. Hoʻoiho i ke kelepona

Hoʻoikaika i kahi kaʻa waihona, a laila hoʻoiho i `start.js` i loko o ia me kēia kauoha:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Hana i ke kelepona

```bash
node start.js
```

Hoʻokoi ka polokalamu e loaʻa i ka noi i loko o ka hale waihona sama a e mālama i kāu config.json a secret.key.

### 3. Hoʻonui i Ollama

```bash
# E hoʻoiho i Ollama
ollama serve

# E hoʻohā o ke moʻolelo (hoʻomaʻalahua)
ollama pull translategemma:4b
```

### 4. Hoʻonui i ka kaʻana


Hiki iā ʻoe ke hoʻonui i nā mea āpau mai ka **Pūnaewele Hoʻonui** ma ka UI. Nā papahana koʻikoʻi:

| Pūnaewele | Nohomo |
|---|---|
| `crowdinTokenEnc` | Crowdin token i hoʻonui ʻia me AES-256-GCM (e hoʻonui ma ka UI) | — |
| `ollamaUrl` | URL o Ollama server | `http://localhost:11434` |
| `model` | Inoa o moʻolelo Ollama | `translategemma:4b` |
| `targetLang` | Kūpono ʻōlelo Crowdin | `tr` |

### 5. E hoʻomau i ke kelepona

```bash
node start.js
# A i ʻole ma Windows:
start.bat
```

### 6. E hoʻāki i ka UI

E hoʻāki i **http://127.0.0.1:3000**. E hōʻike ka kelepona i ka URL ma ka ʻĀina. E hoʻonui i `HOST=0.0.0.0` e hōʻike nā URL ma ka LAN.

## Hoʻohana

1. E koʻi i kahi moʻolelo ma ka pīpili.
2. Ma mālau i kahi moʻolelo, e hōʻike ʻia nā pīpili a me nā waihona.
3. E hoʻomaʻa i nā huna (untranslated, unapproved, all) a me nā kikokikilikilikilikilikilikiliki.
4. E hana i nā huna e hoʻoponopono i Crowdin mai ka waihona hoʻomākaukau.

## Hoʻomaʻa

E hana i ke kelepona hou e kiʻi i nā hoʻomākaukau hou:

```bash
node start.js
```

E hāʻawi i ke kelepona i nā hoʻomākaukau hou a me ka hoʻohana ʻana i nā mea hou. E hoʻolilikia i `config.json` a me `secret.key`.

## Nohomo

- Crowdin he hana-only: ʻaʻole i hoʻoponopono i nā huna, e hōʻike i kahi 409 conflict inā he mea ʻē aʻe i hana i ka huna.
- E hoʻolilikia i ka token, e ma `secret.key` (e hoʻopuka ʻaʻole).
- E hoʻolilikia i ka ʻōlelo o ka UI i ka kūpono ʻōlelo i hoʻonui.

## Hoʻopili

MIT
