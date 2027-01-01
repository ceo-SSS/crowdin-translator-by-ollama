# Crowdin Translator przez Ollama

Mała aplikacja webowa, która tłumaczy łańcuchy Crowdin za pomocą lokalnego modelu Ollama. Działa na Node.js i serwuje statyczny interfejs użytkownika.

## Wymagania

- Node.js 18 lub nowszy
- Ollama uruchomione lokalnie (domyślny URL `http://localhost:11434`)
- Token dostępu Crowdin Personal z uprawnieniami `project.source.string` (odczyt) i `project.translation` (odczyt/zapis)

## Instalacja

### 1. Pobierz aktualizator

Utwórz pustą folder, a następnie pobierz plik `start.js` do niego, używając następującego polecenia:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Uruchom aktualizator

```bash
node start.js
```

Aplikacja jest pobierana przez menadżera i umieszczana w tym samym folderze, a jednocześnie zachowane są pliki config.json i secret.key.

### 3. Skonfiguruj Ollama

```bash
# Uruchom Ollama
ollama serve

# Pobierz model tłumaczeń (zalecane)
ollama pull translategemma:4b
```

### 4. Skonfiguruj aplikację


Możesz również skonfigurować wszystko z panelu **Ustawienia** w interfejsie. Główne pola to:

| Pole | Opis | Domyślne |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin zaszyfrowany za pomocą AES-256-GCM (ustawione w UI) | — |
| `ollamaUrl` | URL serwera Ollama | `http://localhost:11434` |
| `model` | Nazwa modelu Ollama | `translategemma:4b` |
| `targetLang` | Kod języka Crowdin | `tr` |

### 5. Uruchom serwer

```bash
node start.js
# lub w Windows:
start.bat
```

### 6. Otwórz interfejs

Otwórz **http://127.0.0.1:3000**. Serwer drukuje lokalny URL podczas uruchamiania. Ustaw `HOST=0.0.0.0` aby również wyświetlić URL LAN.

## Użycie

1. Wybierz projekt w bocznym panelu.
2. Po wybraniu projektu pojawiają się zakładki i nawigacja.
3. Filtruj łańcuchy według trybu (nieprzetłumaczone, niezatwierdzone, wszystkie) oraz tekstu wyszukiwania.
4. Tłumacz widoczne łańcuchy lub pojedyncze łańcuchy; wyniki trafiają do kolejki do weryfikacji.
5. Pisuj zatwierdzone tłumaczenia do Crowdin ze strony kolejki do weryfikacji.

## Aktualizacja

Uruchom ponownie aktualizator, aby sprawdzić, czy są nowe commity:

```bash
node start.js
```

Aktualizator porównuje ID commity i pomija pobieranie, gdy nic się nie zmieniło. Zachowuje pliki `config.json` i `secret.key`.

## Uwagi

- Crowdin jest tylko do zapisu: istniejące tłumaczenia nie są nadpisywane; pojawia się błąd 409, gdy ktoś inny przetłumaczył dany łańcuch.
- Token jest przechowywany w zaszyfrowanej formie; klucz znajduje się w pliku `secret.key` (nie commituj go).
- Język interfejsu użytkownika odpowiada skonfigurowanemu `targetLang`.

## Licencja

MIT
