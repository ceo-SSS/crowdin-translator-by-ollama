# Crowdin Translator per Ollama

Una petita eina web que tradueix les cadenes de Crowdin amb un model local d'Ollama. Funciona amb Node.js i serveix una interfície d'usuari estàtica.

## Requisits

- Node.js 18 o superior
- Ollama executant localment (URL per defecte: `http://localhost:11434`)
- Un Toque Personal de Crowdin amb els permisos `project.source.string` (lectura) i `project.translation` (lectura/escriptura)

## Instal·lació

### 1. Descarregar l'actualitzador

Creeu una carpeta buida, i després descarregueu `start.js` dins d'ella amb aquest comandament:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Executar l'actualitzador

```bash
node start.js
```

L'actualitzador descarrega l'aplicació a la mateixa carpeta i manté el teu config.json i secret.key.

### 3. Configurar Ollama

```bash
# Iniciar Ollama
ollama serve

# Descarregar un model de traducció (recomanat)
ollama pull translategemma:4b
```

### 4. Configurar l'aplicació


També podeu configurar tot des del panell **Settings** a la interfície d'usuari. Els camps principals són:

| Camp | Descripció | Valor per defecte |
|---|---|---|
| `crowdinTokenEnc` | Toque de Crowdin codificat amb AES-256-GCM (s'estableix a través de la interfície d'usuari) | — |
| `ollamaUrl` | URL del servidor Ollama | `http://localhost:11434` |
| `model` | Nom del model Ollama | `translategemma:4b` |
| `targetLang` | Codi de la llengua de Crowdin | `tr` |

### 5. Iniciar el servidor

```bash
node start.js
# o a Windows:
start.bat
```

### 6. Obreu la interfície d'usuari

Obreu **http://127.0.0.1:3000**. El servidor imprimeix l'URL local al començar. Configureu `HOST=0.0.0.0` per mostrar també l'URL de la LAN.

## Ús

1. Seleccioneu un projecte a la barra lateral.
2. Després de seleccionar un projecte, apareixen les pestanyes i la navegació per pàgines.
3. Filtre l'elements per mode (no traduït, no aprovat, tot) i per text de cerca.
4. Traduïu els elements visibles o elements individuals; els resultats van a la cua de revisió.
5. Escriu les traduccions aprovades a Crowdin des de la pàgina de revisió.

## Actualitzacions

Executeu l'actualitzador de nou per comprovar si hi ha nous commits:

```bash
node start.js
```

L'actualitzador compara els ID dels commits i ignora la descàrrega quan no hi ha cap canvi. Conserva els fitxers `config.json` i `secret.key`.

## Notes

- Crowdin és només de lectura: les traduccions existents no es substitueixen; s'indica un error de conflicte (409) quan algú altre ja ha traduït una cadena.
- El toque està codificat; la clau està a `secret.key` (no l'afegeu al repository).
- La interfície d'usuari segueix el llenguatge configurat.

## Llicència

MIT
