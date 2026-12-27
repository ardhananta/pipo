Panduan Kalibrasi Web — PIPO (Next.js & Three.js)

Dokumen ini merupakan panduan konseptual dan alur kerja lengkap untuk mengimplementasikan fitur kalibrasi perangkat wearable motion-tracking PIPO di aplikasi web berbasis Next.js dan Three.js. Seluruh panduan disusun tanpa kode agar mudah dijadikan acuan oleh tim frontend, UI/UX, maupun juri kompetisi (DINACOM 12.0).

1. Tujuan Kalibrasi di Sisi Web

Perangkat PIPO menggunakan sensor MPU6050 (6-axis) yang rentan terhadap tiga kendala umum:

Sensor Offset: Nilai awal akselerometer dan giroskop tidak tepat nol saat perangkat diam.

Perbedaan Orientasi Pemakaian: Posisi gelang di pergelangan tangan setiap pemain bisa sedikit miring ke kiri atau ke kanan.

Variasi Kekuatan Ayunan: Tenaga ayunan tangan remaja, anak-anak, dan orang dewasa berbeda sehingga batas sensitivitas (threshold) tidak bisa disamakan.

Menu kalibrasi di web berfungsi menyatukan ketiga hal tersebut melalui pengalaman visual interaktif yang cepat (kurang dari 15 detik).

2. Arsitektur Peran (Next.js, Three.js, & ESP32-C3)

ESP32-C3 SuperMini (Hardware):

Menjalankan auto-zeroing (pengambilan rata-rata sampel diam) dan menyimpan hasilnya ke memori internal (NVS).

Mengirimkan aliran data sensor (ax, ay, az, gx, gy, gz, status sentuh) secara real-time melalui BLE (Nordic UART Service) dengan frekuensi sekitar 40 Hz.

Memicu umpan balik getar (haptic) sebagai konfirmasi fisik di pergelangan tangan.

Next.js (Manajemen State, Koneksi, & UI):

Mengelola koneksi Web Bluetooth API dari browser (Chrome/Edge).

Menyimpan status kalibrasi menggunakan state management lokal (misalnya langkah aktif, status koneksi PIPO-1 & PIPO-2, nilai puncak ayunan, dan batas sensitivitas dinamis).

Menampilkan antarmuka overlay yang jelas, ringan, dan ramah layar fullscreen.

Three.js (Visualisasi 3D & Umpan Balik Gerak):

Menampilkan model 3D sederhana gelang PIPO atau tangan virtual di tengah layar.

Memetakan data rotasi dan percepatan dari ESP32 menjadi gerakan 3D secara real-time agar pemain bisa melihat secara langsung bahwa sensor sudah presisi.

Memberikan efek visual (glow, motion trail, partikel, atau indikator sumbu) saat gerakan uji berhasil.

3. Alur 5 Langkah Menu Kalibrasi (User Flow)

Langkah 1 — Pairing & Deteksi Gelang

Tampilan Next.js: Kartu status untuk PIPO-1 dan PIPO-2 dengan tombol penghubung Bluetooth.

Tampilan Three.js: Model 3D gelang dalam posisi mengambang (idle animation) dengan warna redup/abu-abu.

Aksi Pengguna: Menyalakan sakelar fisik pada gelang dan memilih perangkat PIPO-1 / PIPO-2 pada dialog browser.

Umpan Balik:

Gelang bergetar 1x pendek saat berhasil terhubung.

Warna model 3D berubah menjadi cerah (aktif) dengan indikator status "Terhubung".

Langkah 2 — Posisi Netral (Zeroing / Rest Pose)

Tampilan Next.js: Instruksi singkat "Posisikan tangan lurus dan tahan diam selama 3 detik" beserta penghitung mundur (countdown).

Tampilan Three.js: Menampilkan bayangan panduan (ghost model) di posisi tengah sebagai referensi posisi ideal.

Aksi Sistem:

Setelah hitungan mundur selesai, web mengirimkan perintah mulai kalibrasi ke ESP32.

Pemain juga bisa memicu langkah ini secara mandiri dengan menekan & menahan logo PIPO (Touch Sensor) selama 2 detik.

Umpan Balik:

ESP32 menyimpan nilai offset diam baru.

Gelang bergetar 2x pendek sebagai tanda posisi netral berhasil dikunci.

Model 3D langsung terkunci lurus tepat di posisi tengah.

Langkah 3 — Uji Arah & Orientasi (Gesture & Axis Check)

Tampilan Next.js: Daftar centang 2–3 gerakan uji (misalnya Ayun Kanan, Ayun Kiri, Putar Pergelangan).

Tampilan Three.js:

Objek 3D ikut miring dan berputar mengikuti gerakan gelang secara real-time.

Muncul penanda arah 3D (panah kiri/kanan/rotasi) yang menyala hijau saat gerakan pemain sesuai arah yang diminta.

Tujuan: Memastikan tidak ada sumbu X/Y/Z yang terbalik akibat pemasangan PCB di dalam casing 3D print.

Umpan Balik: Getaran haptic ringan setiap kali satu arah uji berhasil diselesaikan.

Langkah 4 — Kalibrasi Kekuatan Ayunan (Dynamic Threshold)

Tampilan Next.js: Power meter (bar energi) dengan instruksi "Ayunkan tanganmu sekuat mungkin 1 kali!" dalam jendela waktu 3 detik.

Tampilan Three.js: Model 3D meninggalkan jejak gerak (motion trail) atau percikan partikel sesuai besarnya percepatan yang terbaca.

Aksi Sistem:

Web merekam nilai puncak percepatan dari ayunan pemain tersebut.

Batas sensitivitas deteksi ayunan (threshold) dihitung secara otomatis pada kisaran 60%–65% dari nilai puncak agar responsif namun tidak mudah terpicu oleh getaran kecil.

Umpan Balik: Bar energi berubah warna menjadi penuh dan menampilkan label singkat seperti "Sensitivitas Optimal Disesuaikan".

Langkah 5 — Konfirmasi Akhir & Masuk ke Lobi Game

Tampilan Next.js: Ringkasan singkat (Sensor: Siap, Orientasi: Normal, Sensitivitas: Terkalibrasi) beserta tombol utama MULAI MAIN dan tombol sekunder Ulangi Kalibrasi.

Tampilan Three.js: Model 3D melakukan animasi putaran selebrasi singkat sebelum transisi keluar.

Penyimpanan Sesi: Simpan nilai threshold dinamis di memori aplikasi (session/local storage) agar tidak hilang saat berpindah halaman di Next.js menuju arena mini-game.

4. Fitur Re-Center Cepat Selama Bermain

Karena sensor giroskop dapat mengalami sedikit pergeseran (drift) setelah dipakai bermain dalam waktu lama, sediakan dua jalur pintas tanpa keluar dari permainan:

Sentuh & Tahan Logo PIPO (2 detik): Langsung menjalankan ulang auto-zeroing di tangan pemain disertai konfirmasi getar 2x pendek.

Tombol Mini di Pojok Layar Game: Memungkinkan juri atau pemain membuka kembali overlay Langkah 2 secara instan jika dibutuhkan.

5. Panduan Desain Performa & Stabilitas Web

Pisahkan Render dari Pembaruan State React: Di dalam Next.js + Three.js, perbarui posisi dan rotasi objek 3D langsung melalui referensi objek scene di setiap frame animasi. Hindari memperbarui state React 40 kali per detik karena dapat menyebabkan lag atau frame drop.

Gunakan Penghalus Gerak (Smoothing / Interpolation): Terapkan teknik interpolasi halus pada perubahan sudut rotasi di Three.js agar model 3D tidak terlihat bergetar kasar akibat noise kecil dari sensor.

Kompatibilitas Browser: Pastikan aplikasi diakses melalui Google Chrome atau Microsoft Edge dengan koneksi aman (HTTPS atau localhost), karena Web Bluetooth API tidak berjalan pada protokol HTTP biasa di luar komputer lokal.

Penanganan Koneksi Terputus: Jika sinyal Bluetooth terputus di tengah kalibrasi, bekukan penghitung mundur, tampilkan peringatan koneksi terputus secara jelas, dan sediakan tombol Hubungkan Ulang tanpa mereset seluruh sesi pemain lain.

6. Checklist Pengujian Sebelum Demo Lomba

[ ] Kedua perangkat (PIPO-1 dan PIPO-2) dapat terdeteksi dan terhubung satu per satu tanpa tertukar.

[ ] Arah miring kiri/kanan pada model 3D di layar sesuai dengan arah gerak fisik tangan.

[ ] Getaran haptic muncul tepat saat perangkat terhubung dan saat kalibrasi selesai.

[ ] Fitur tahan logo PIPO (TTP223) selama 2 detik berhasil mengembalikan model 3D ke posisi tengah.

[ ] Ayunan ringan saat tangan diam tidak memicu deteksi slash secara tidak sengaja.

[ ] Nilai sensitivitas dari Langkah 4 tetap aktif saat berpindah ke halaman permainan di Next.js.