# Crowdin Translator by Ollama

ئەوکە، تەعەبا، کە ڕەقەکانی Crowdin دەخزێت بە کارەی Ollama، بە ڕێوڕەوی، لە Node.js.

## پێویستەکان

- Node.js 18 یا هین
- Ollama کە ڕێوڕەوی، لە ڕێوڕەوی (ڕێوڕەوی سەرەتایی `http://localhost:11434`)
- ئەی Crowdin، لەگەڵ دەنگیان `project.source.string` (ڕێد) و `project.translation` (ڕێد/ڕای)

## ڕێوڕەوی

### 1. دەرلەوەکردنەوەی ڕێگەی کردنی

خلق ل目錄, ثم داallo `start.js` ku, iyadoo isticmaalida amarka soo socota:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. ڕێوڕەوی کردنی

```bash
node start.js
```

Naga-qodinta waxay soo-nooleesha barnaamijka ka soo saar waxay u dhigto samee, waxayna hoos u saartaa failka {config.json} iyo {secret.key}.

### 3. ڕێوڕەوی Ollama

```bash
# ڕێوڕەوی Ollama
ollama serve

# دەرگەیەک ڕێوڕەوی (ڕێكۆمان)
ollama pull translategemma:4b
```

### 4. ڕێوڕەوی ئەرەوی


شەش، دەبێتە ڕێوڕەوی لە پەلوشی **Settings** لەڕێوی. ڕەقەکانی سەرەنجە:

| ڕەق | ڕەق | ڕەق |
|---|---|---|
| `crowdinTokenEnc` | ئەی Crowdin کە ڕێوڕەوی بە AES-256-GCM (ئەوڕێوڕەوی لە ڕێوی) | — |
| `ollamaUrl` | ڕێوڕەوی سەرەنجەی Ollama | `http://localhost:11434` |
| `model` | نەمەی Ollama | `translategemma:4b` |
| `targetLang` | کۆدی ڕەقەکانی Crowdin | `tr` |

### 5. ڕێوڕەوی سەرەنج

```bash
node start.js
# یان لە Windows:
start.bat
```

### 6. پێشگەی ڕێوی

پێشگەی **http://127.0.0.1:3000**. سەرەنجەکە، ڕێوڕەوی سەرەتایی، بڕ. بڕ **HOST=0.0.0.0** بۆ نمایش لە ڕێگەی LAN.

## بەڕێوڕەوی

1. لەلایەن بەڕێ، بڕ.
2. دوو، لەگەڵ، ڕێیەکانی، و پەلوشی.
3. ڕەقەکانی، بڕ، بە ڕێوڕەوی، و بڕ.
4. ڕەقەکانی، لە ڕێوی، لە ڕێوی، و بڕ.

## ڕێگەیکردنەوە

ڕێوڕەوی ڕێگەی، بۆ دەشۆن:

```bash
node start.js
```

ڕێوڕەویەکە، کۆمیتەکانی، بڕ، و ڕێگەیکردنەوە لەگەڵ بڕ. دەخزێت `config.json` و `secret.key`.

## نۆتاکان

- Crowdin، ڕێوڕەوی: ڕەقەکانی، ڕێوڕەوی، بەک، و 409، کە ڕێوڕەوی، دەشۆن.
- ئەی، ڕێوڕەوی، لە `secret.key`، ڕێوڕەوی.
- ڕێوی، لەڕێوی، لەڕێوی `targetLang`.

## ڕێوڕەوی

MIT