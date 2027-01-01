# Crowdin Translator oleh Ollama

Sebuah alat web kecil yang menerjemahkan string sumber Crowdin menggunakan model lokal Ollama. Alat ini berjalan dengan Node.js dan menyajikan antarmuka UI statis.

## Persyaratan

- Node.js 18 atau yang lebih baru
- Ollama yang berjalan secara lokal (URL default `http://localhost:11434`)
- Token Akses Crowdin Pribadi dengan cakupan `project.source.string` (baca) dan `project.translation` (baca/tulis)

## Instalasi

### 1. Unduh pembaruan

Buat folder kosong, lalu unduh `start.js` ke dalamnya menggunakan perintah berikut:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Jalankan pembaruan

```bash
node start.js
```

Pembaruan mengunduh aplikasi ke dalam folder yang sama dan mempertahankan file config.json dan secret.key Anda.

### 3. Siapkan Ollama

```bash
# Mulai Ollama
ollama serve

# Tarik model terjemahan (direkomendasikan)
ollama pull translategemma:4b
```

### 4. Konfigurasikan aplikasi


Anda juga dapat mengonfigurasi semuanya dari panel **Pengaturan** di UI. Bidang utamanya adalah:

| Bidang | Deskripsi | Default |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin yang dienkripsi dengan AES-256-GCM (diatur melalui UI) | — |
| `ollamaUrl` | URL server Ollama | `http://localhost:11434` |
| `model` | Nama model Ollama | `translategemma:4b` |
| `targetLang` | Kode bahasa Crowdin | `tr` |

### 5. Mulai server

```bash
node start.js
# atau di Windows:
start.bat
```

### 6. Buka UI

Buka **http://127.0.0.1:3000**. Server mencetak URL lokal saat memulai. Atur `HOST=0.0.0.0` untuk juga menampilkan URL LAN.

## Penggunaan

1. Pilih proyek di bilah sisi.
2. Setelah proyek dipilih, tab mode dan navigasi muncul.
3. Saring string berdasarkan mode (tidak diterjemahkan, tidak disetujui, semua) dan teks pencarian.
4. Terjemahkan string yang terlihat atau string individual; hasilnya masuk ke antrian tinjauan.
5. Tulis terjemahan yang disetujui ke Crowdin dari halaman tinjauan.

## Memperbarui

Jalankan pembaruan lagi untuk memeriksa pembaruan:

```bash
node start.js
```

Pembaruan membandingkan ID commit dan melewati pengunduhan saat tidak ada yang berubah. Ini mempertahankan `config.json` dan `secret.key`.

## Catatan

- Crowdin hanya untuk penulisan: terjemahan yang ada tidak ditimpa; kesalahan konflik ditampilkan saat seseorang sudah menerjemahkan string tersebut.
- Token disimpan dalam bentuk terenkripsi; kunci berada di `secret.key` (jangan berkomitmen).
- Bahasa UI mengikuti `targetLang` yang dikonfigurasi.

## Lisensi

MIT
