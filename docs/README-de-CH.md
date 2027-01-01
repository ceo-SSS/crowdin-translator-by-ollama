# Crowdin Translator by Ollama

Ein kleines Web-Tool, das Crowdin-Strings mit einem lokalen Ollama-Modell übersetzt. Es läuft auf Node.js und stellt eine statische Benutzeroberfläche bereit.

## Voraussetzungen

- Node.js 18 oder höher
- Ollama, das lokal läuft (Standard-URL: `http://localhost:11434`)
- Ein Crowdin Personal Access Token mit den Berechtigungen `project.source.string` (Lesen) und `project.translation` (Lesen/Schreiben)

## Installation

### 1. Herunterladen des Updaters

Erstellen Sie einen leeren Ordner und laden Sie dann die Datei `start.js` mit diesem Befehl in diesen Ordner:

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


Sie können auch alles über das **Einstellungen**-Panel in der Benutzeroberfläche konfigurieren. Die Hauptfelder sind:

| Feld | Beschreibung | Standard |
|---|---|---|
| `crowdinTokenEnc` | Crowdin-Token, verschlüsselt mit AES-256-GCM (über die Benutzeroberfläche festgelegt) | — |
| `ollamaUrl` | Ollama-Server-URL | `http://localhost:11434` |
| `model` | Ollama-Modellname | `translategemma:4b` |
| `targetLang` | Crowdin-Sprachcode | `tr` |

### 5. Starten des Servers

```bash
node start.js
# oder unter Windows:
start.bat
```

### 6. Öffnen der Benutzeroberfläche

Öffnen Sie **http://127.0.0.1:3000**. Der Server gibt die lokale URL beim Start aus. Setzen Sie `HOST=0.0.0.0`, um die URL für das LAN anzuzeigen.

## Verwendung

1. Wählen Sie ein Projekt auf der Seitenleiste aus.
2. Nachdem ein Projekt ausgewählt wurde, erscheinen die Modetabs und die Navigation.
3. Filtern Sie Strings nach Modus (nicht übersetzt, nicht genehmigt, alle) und nach Suchtext.
4. Übersetzen Sie sichtbare Strings oder einzelne Strings; die Ergebnisse gehen in die Überprüfungs-Queue.
5. Schreiben Sie genehmigte Übersetzungen in Crowdin von der Überprüfungsseite aus.

## Aktualisieren

Führen Sie den Updater erneut aus, um nach neuen Commits zu suchen:

```bash
node start.js
```

Der Updater vergleicht Commit-IDs und überspringt den Download, wenn sich nichts geändert hat. Er behält `config.json` und `secret.key` bei.

## Hinweise

- Crowdin ist nur zum Schreiben geeignet: bestehende Übersetzungen werden nicht überschrieben; ein 409-Konflikt wird angezeigt, wenn jemand anderes bereits einen String übersetzt hat.
- Das Token wird verschlüsselt gespeichert; der Schlüssel befindet sich in `secret.key` (nicht einchecken).
- Die Benutzeroberfläche verwendet die konfigurierte `targetLang`-Sprache.

## Lizenz

MIT
