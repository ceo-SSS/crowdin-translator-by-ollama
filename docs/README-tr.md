# Ollama ile Crowdin Çevirmeni

Crowdin kaynak dizelerini yerel bir Ollama modeliyle çeviren küçük bir web aracıdır. Node.js üzerinde çalışır ve statik bir kullanıcı arayüzü sunar.

## Ön Gereksinimler

- Node.js 18 veya daha yüksek bir sürüm
- Yerel olarak çalışan Ollama (varsayılan URL: `http://localhost:11434`)
- `project.source.string` (okuma) ve `project.translation` (okuma/yazma) kapsamlarına sahip bir Crowdin Kişisel Erişim Token'ı

## Kurulum

### 1. Güncelleme aracını indirin

Boş bir klasör oluşturun, ardından `start.js` dosyasını bu komutla içine indirin:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Güncelleme aracını çalıştırın

```bash
node start.js
```

Güncelleme aracı, uygulamayı aynı klasöre indirir ve `config.json` ile `secret.key` dosyalarınızı korur.

### 3. Ollama'yı ayarlayın

```bash
# Ollama'yı başlatın
ollama serve

# Bir çeviri modeli çekin (önerilir)
ollama pull translategemma:4b
```

### 4. Uygulamayı yapılandırın


Ayrıca, UI'deki **Ayarlar** panelinden her şeyi yapılandırabilirsiniz. Ana alanlar şunlardır:

| Alan | Açıklama | Varsayılan |
|---|---|---|
| `crowdinTokenEnc` | AES-256-GCM ile şifrelenmiş Crowdin token'ı (UI üzerinden ayarlanır) | — |
| `ollamaUrl` | Ollama sunucu URL'si | `http://localhost:11434` |
| `model` | Ollama model adı | `translategemma:4b` |
| `targetLang` | Crowdin dil kodu | `tr` |

### 5. Sunucuyu başlatın

```bash
node start.js
# veya Windows'ta:
start.bat
```

### 6. Kullanıcı arayüzünü açın

**http://127.0.0.1:3000** adresine gidin. Sunucu, başlatıldığında yerel URL'yi yazdırır. LAN URL'sini de göstermek için `HOST=0.0.0.0` ayarın.

## Kullanım

1. Yan panelden bir projeyi seçin.
2. Bir proje seçildikten sonra, mod panelleri ve sayfalama görünür.
3. Dizeyi mod (çevrilmemiş, onaylanmamış, tüm) ve arama metni olarak filtreleyin.
4. Görünür dizeyi veya tek bir dizeyi çevirin; sonuçlar inceleme kuyruğuna gider.
5. İnceleme sayfasından onaylanan çevirileri Crowdin'e yazın.

## Güncelleme

Yeni commit'leri kontrol etmek için güncelliciyi tekrar çalıştırın:

```bash
node start.js
```

Güncellici, commit ID'lerini karşılaştırır ve herhangi bir değişiklik olmadığında indirmeyi atlar. `config.json` ve `secret.key` dosyalarını korur.

## Notlar

- Crowdin yalnızca yazma için kullanılabilir: mevcut çeviriler, başka biri tarafından zaten çevrilmiş bir dizede olduğunda bir 409 çakışması gösterilir.
- Token şifreli bir şekilde saklanır; anahtar `secret.key` dosyasındadır (commit edilmemelidir).
- Kullanıcı arayüzünün dili, yapılandırılan `targetLang` değerine göre belirlenir.

## Lisans

MIT
