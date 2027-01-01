# Crowdin Translator by Ollama

Uno piccolo strumento web che traduce le stringhe di Crowdin utilizzando un modello locale Ollama. Funziona con Node.js e fornisce un'interfaccia utente statica.

## Prerequisiti

- Node.js 18 o successivo
- Ollama in esecuzione localmente (URL predefinito `http://localhost:11434`)
- Un token di accesso Crowdin Personal con gli scope `project.source.string` (lettura) e `project.translation` (lettura/scrittura)

## Installazione

### 1. Scaricare l'aggiornatore

Creare una cartella vuota, quindi scaricare `start.js` al suo interno utilizzando questo comando:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Eseguire l'aggiornatore

```bash
node start.js
```

L'aggiornatore scarica l'applicazione nella stessa cartella e mantiene il tuo file config.json e secret.key.

### 3. Configurare Ollama

```bash
# Avvia Ollama
ollama serve

# Recupera un modello di traduzione (consigliato)
ollama pull translategemma:4b
```

### 4. Configurare l'applicazione


È inoltre possibile configurare tutto dal pannello **Settings** nell'interfaccia utente. I campi principali sono:

| Campo | Descrizione | Valore predefinito |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin crittografato con AES-256-GCM (impostato tramite l'interfaccia utente) | — |
| `ollamaUrl` | URL del server Ollama | `http://localhost:11434` |
| `model` | Nome del modello Ollama | `translategemma:4b` |
| `targetLang` | Codice della lingua Crowdin | `tr` |

### 5. Avviare il server

```bash
node start.js
# oppure su Windows:
start.bat
```

### 6. Aprire l'interfaccia utente

Aprire **http://127.0.0.1:3000**. Il server stampa l'URL locale all'avvio. Imposta `HOST=0.0.0.0` per visualizzare anche l'URL della rete locale.

## Utilizzo

1. Selezionare un progetto nella barra laterale.
2. Dopo aver selezionato un progetto, compaiono le schede e la paginazione.
3. Filtrare le stringhe per modalità (non tradotte, non approvate, tutte) e per testo di ricerca.
4. Tradurre le stringhe visibili o singole; i risultati vengono aggiunti alla coda di revisione.
5. Scrivere le traduzioni approvate su Crowdin dalla pagina di revisione.

## Aggiornamento

Eseguire nuovamente l'aggiornatore per controllare se ci sono nuovi commit:

```bash
node start.js
```

L'aggiornatore confronta gli ID dei commit e salta il download se non ci sono modifiche. Preserva `config.json` e `secret.key`.

## Note

- Crowdin è solo in scrittura: le traduzioni esistenti non vengono sovrascritte; viene visualizzato un errore 409 quando qualcun altro ha già tradotto una stringa.
- Il token è memorizzato in forma criptata; la chiave si trova in `secret.key` (non committerlo).
- La lingua dell'interfaccia utente segue la lingua configurata (`targetLang`).

## Licenza

MIT
