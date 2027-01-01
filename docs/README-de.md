# Crowdin Translator von Ollama

Ein kleines Web-Tool, um Crowdin-Quellstrings mit einem lokalen Ollama-Modell zu übersetzen. Es läuft auf Node.js und stellt eine statische Benutzeroberfläche bereit.

## Voraussetzungen

- Node.js 18 oder höher
- Ollama, das lokal läuft (Standard-URL: `http://localhost:11434`)
- Ein Crowdin Personal Access Token mit den Berechtigungen `project.source.string` (lesen) und `project.translation` (lesen/schreiben)

## Installation

### 1. Herunterladen des Updaters

Erstellen Sie einen leeren Ordner und laden Sie dann `start.js` mit diesem Befehl in diesen Ordner herunter:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Ausführen des Updaters

```bash
node start.js
```

Der Updater lädt die Anwendung in das gleiche Verzeichnis herunter und behält Ihre Dateien config.json und secret.key.

### 3. Einrichtung von Ollama

```bash
# Starte Ollama
ollama serve

# Hole ein Übersetzungsmodell (empfohlen)
ollama pull translategemma:4b
```

### 4. Konfigurieren der Anwendung


Sie können auch alles über die **Einstellungen** (Settings) im UI konfigurieren. Die wichtigsten Felder sind:

| Feld | Beschreibung | Standard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin-Token, verschlüsselt mit AES-256-GCM (über die UI festgelegt) | — |
| `ollamaUrl` | URL des Ollama-Servers | `http://localhost:11434` |
| `model` | Name des Ollama-Modells | `translategemma:4b` |
| `targetLang` | Crowdin-Sprachcode | `tr` |

### 5. Starten des Servers

```bash
node start.js
# oder unter Windows:
start.bat
```

### 6. Öffnen der Benutzeroberfläche

Öffnen Sie **http://127.0.0.1:3000**. Der Server gibt die lokale URL beim Start aus. Setzen Sie `HOST=0.0.0.0`, um auch die LAN-URL anzuzeigen.

## Verwendung

1. Wählen Sie ein Projekt im Seitenleisten-Menü aus.
2. Nach der Auswahl eines Projekts erscheinen die Modustabs und die Seitenleiste.
3. Filtern Sie Strings nach Modus (nicht übersetzt, nicht genehmigt, alle) und nach Suchtext.
4. Übersetzen Sie sichtbare Strings oder einzelne Strings; die Ergebnisse gehen in die Review-Queue.
5. Schreiben Sie genehmigte Übersetzungen in Crowdin von der Review-Seite aus.

## Aktualisieren

Führen Sie den Updater erneut aus, um nach neuen Commits zu suchen:

```bash
node start.js
```

Der Updater vergleicht Commit-IDs und überspringt den Download, wenn sich nichts geändert hat. Er bewahrt `config.json` und `secret.key`.

## Hinweise

- Crowdin ist nur schreibgeschützt: bestehende Übersetzungen werden nicht überschrieben; ein 409-Konflikt wird angezeigt, wenn jemand bereits eine Übersetzung für den String erstellt hat.
- Das Token wird verschlüsselt gespeichert; der Schlüssel befindet sich in `secret.key` (commitieren Sie diesen nicht).
- Die UI-Sprache entspricht dem konfigurierten `targetLang`.

## Lizenz

MIT
