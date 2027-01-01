# Crowdin Translator by Ollama

Strument web żgħal li jtraducew l-istringijiet ta' Crowdin bl-użu ta' mudell lokali ta' Ollama. Jiġġieħ fuq Node.js u jservi interfaċċja utente statika.

## Prerekjisti

- Node.js 18 jew aktar
- Ollama li jaħdem fil-lokal (URL preżent: `http://localhost:11434`)
- Token personali ta' Crowdin bl-aħrajt `project.source.string` (qari) u `project.translation` (qari/ktieb)

## Installazzjoni

### 1. Niżil l-app għall-aggir

Crea l-fajl tal-folder, imbagħad ittajja l-fajl `start.js` fih bl-użu tal-kmand li ġej:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Għaddi l-app għall-aggir

```bash
node start.js
```

L-applikazzjoni tiġġettjar minn l-apparat u tiġborha fl-istess direttorju, filwaqt li iżżomm il-fajl config.json u secret.key.

### 3. Ipposda l-Ollama

```bash
# Ibda l-Ollama
ollama serve

# Iġett mudell ta' traduzzjoni (irrakkomandat)
ollama pull translategemma:4b
```

### 4. Ipposda l-applikazzjoni


Jistgħu wkoll jipposdu l-ġid kollu mill-pannal **Settings** fl-interfaċċja utente. L-oqsma ewlenin huma:

| Oqsma | Deskripzjoni | Default |
|---|---|---|
| `crowdinTokenEnc` | Token ta' Crowdin imħallas bl-AES-256-GCM (jissettja mill-interfaċċja utente) | — |
| `ollamaUrl` | URL tal-server ta' Ollama | `http://localhost:11434` |
| `model` | Isem tal-mudell ta' Ollama | `translategemma:4b` |
| `targetLang` | Kodu tal-lingwa ta' Crowdin | `tr` |

### 5. Ibda s-server

```bash
node start.js
# jew fuq Windows:
start.bat
```

### 6. Fun öppri l-interfaċċja

Fun öppri **http://127.0.0.1:3000**. Is-server jipprinta l-URL lokali fidawwa. Uża `HOST=0.0.0.0` biex taħdem ukoll l-URL tal-LAN.

## Użu

1. Selezzjna proġett fis-sidebar.
2. Meta proġett jiġi seleġzit, il-tab u l-pagination huma viżibbli.
3. Filtra l-istringijiet bbażati fuq mod (mhux traduzzjonati, mhux approvati, kollu) u bbażati fuq it-test ta' riċerca.
4. Traduzzjoni l-istringijiet viżibbli jew singoli, it-riżultati jiġu f'queue ta' review.
5. Iktabb il-traduzzjonijiet approvati f'Crowdin mill-paġna ta' review.

## Aggir

Għaddi l-app għall-aggir mill-ġod biex tiġi kkalkulat it-edizzjonijiet ġod:

```bash
node start.js
```

L-app għall-aggir ikompara l-ID tal-edizzjonijiet u jipprovdi użu mill-ġod meta ma jsib nulla. Jipproteġi `config.json` u `secret.key`.

## Noti

- Crowdin huwa għal ktieb: traduzzjonijiet esistenti mighaltwx; jipperċetta 409 conflict meta ħaddiekt il-ħadd traduzzjonali.
- It-token imħalles bil-kif, il-kif huwa f' `secret.key` (mighaltx).
- L-lingwa tal-interfaċċja segwit il- `targetLang` konfigurat.

## Ħels

MIT
