# Penterjemah Crowdin oleh Ollama

Alat web kecil yang menerjemahkan string sumber Crowdin menggunakan model Ollama tempatan. Ia berjalan pada Node.js dan menyediakan UI statik.

## Persyaratannya

- Node.js 18 atau lebih tinggi
- Ollama berjalan secara tempatan (URL laluan `http://localhost:11434`)
- Token Akses Crowdin Peribadi dengan lesen `project.source.string` (baca) dan `project.translation` (baca/tulis)

## Pemasangan

### 1. Muat turun pembaruhan

Buat folder kosong, kemudian muat turun `start.js` ke dalamnya menggunakan perintah berikut:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. Jalankan pembaruhan

```bash
node start.js
```

Aplikasi dimuat turun oleh pembaruan ke dalam folder yang sama, dan fail config.json dan secret.key anda akan disimpan.

### 3. Kemudahgunaan Ollama

```bash
# Mulakan Ollama
ollama serve

# Tarik model terjemahan (disyorkan)
ollama pull translategemma:4b
```

### 4. Konfigurasi aplikasi


Anda juga boleh mengkonfigurasi semuanya daripada panel **Tetapan** dalam UI. Bidang utama ialah:

| Bidang | Penerangan | Laluan |
|---|---|---|
| `crowdinTokenEnc` | Token Crowdin yang dienkripsi dengan AES-256-GCM (ditetapkan melalui UI) | — |
| `ollamaUrl` | URL pelayan Ollama | `http://localhost:11434` |
| `model` | Nama model Ollama | `translategemma:4b` |
| `targetLang` | Kod bahasa Crowdin | `tr` |

### 5. Mulakan pelayan

```bash
node start.js
# atau pada Windows:
start.bat
```

### 6. Buka UI

Buka **http://127.0.0.1:3000**. Pelayan mencetak URL tempatan pada permulaan. Tetapkan `HOST=0.0.0.0` untuk juga memaparkan URL LAN.

## Penggunaan

1. Pilih projek dalam panel sisi.
2. Apabila projek dipilih, tab dan pengelompokan akan muncul.
3. Saring string mengikut mod (tidak diterjemahkan, tidak disetujui, semuanya) dan teks carian.
4. Terjemahkan string yang boleh dilihat atau string individu; hasilnya akan ke dalam barisan semakan.
5. Tulis terjemahan yang disetujui ke Crowdin daripada halaman semakan.

## Pembaruhan

Jalankan pembaruhan semula untuk menyemak perubahan:

```bash
node start.js
```

Pembaruhan membandingkan ID pengemul, dan akan melompatkan muatan jika tidak ada perubahan. Ia mengekalkan `config.json` dan `secret.key`.

## Catatan

- Crowdin hanya untuk menulis: terjemahan yang sedia ada tidak akan digantikan; rintangan 409 akan dipaparkan jika seseorang lain telah menerjemahkan string tersebut.
- Token disimpan dalam penyulitan; kunci berada dalam `secret.key` (jangan berkomitmen).
- Bahasa UI mengikuti `targetLang` yang ditetapkan.

## Lesen

MIT
