# ⚡ APEX Content Engine v2.0 — Global AI Content & Monetization Factory (Local + Cloud Online Ready)

Aplikasi **mesin pembuat konten sinematik natural lengkap** yang berjalan mulus baik di **PC Windows Lokal (tanpa install Node/Python/FFmpeg)** maupun **Online di Cloud (Netlify Serverless Functions)** untuk menargetkan monetisasi audiens luar negeri (Tier-1 High-RPM: US, UK, Canada, Australia, Germany).

---

## ✨ Fitur Lengkap v2.0 Pro

1. **🌍 Radar Algoritma, Tren Live & Bedah Kompetitor YouTube**
   - **Live YouTube & Google Suggest** target pasar US/UK/CA/AU/DE real-time.
   - **🕵️ Competitor Viral Reverse-Engineer**: tempel link video YouTube kompetitor → bedah formula hook/CTR → 1-klik **Kloning & Upgrade Blueprint** jadi konten baru 100% original.
   - **Tier-1 High-RPM Niche Matrix** (\$8–\$36+ RPM), Kalkulator AdSense + Affiliate, dan **Algorithm Viral Score + AdSense Safety Audit**.

2. **🎞️ Natural Cinema Video Engine v2.0 (Anti "Video AI Kaku")**
   - Mendukung **Real HD Video B-Roll (`.mp4`/`.webm`)** dari **Pexels Video**, **Pixabay Video**, atau upload video/foto sendiri per scene + **Photorealistic Flux AI Cinema**.
   - **Smooth Cross-Dissolve 0.45s** antar scene (bukan kedip hitam kaku).
   - **Organic Handheld Cinema Breathing** + smoothstep camera easing.
   - **4 Cinema Color Grading LUTs** (*Natural Cinema*, *Hollywood Teal & Orange*, *Luxury Dark Gold*, *Clean Tech*) + **Subtle Film Grain** + opsi **Cinema Letterbox Bars**.
   - **1 Proyek → Multi-Format**: Render **YouTube Long-Form (16:9)** DAN potongan otomatis **Shorts / TikTok / Reels (9:16)** bitrate tinggi 8 Mbps.

3. **🎙️ Broadcast Voice Mastering, 8-Language Auto-Dubbing & SFX**
   - **Broadcast Voice Mastering Chain**: Highpass 85Hz + Warmth EQ + Vocal Presence + Soft Dynamics Compressor otomatis pada semua suara!
   - **4 Mesin Suara**: Cloud Multi-Lang Voice (gratis, 8 bahasa, jalan online & lokal), Windows Local `.wav` (offline), **ElevenLabs Neural v2**, dan **OpenAI TTS-HD**.
   - **🌐 Auto-Dubbing 8 Bahasa (Strategi MrBeast)**: 1-klik terjemahkan seluruh Script + Subtitle + SEO + Thumbnail + rekam dubbing ke **English, Español, Deutsch, Français, 日本語, Português, 한국어, Bahasa Indonesia**.
   - **True Sidechain Auto-Ducking BGM** (musik meredup otomatis saat narator bicara) + **Procedural Transition SFX (Whoosh & Documentary Boom)**.

4. **💬 Subtitle Viral Kata-per-Kata, SEO & Studio Thumbnail 1280×720**
   - 5 preset viral (*Hormozi Pop*, *MrBeast Impact*, *Netflix Cinematic*, *Minimal Tech*, *News Ticker*) + ekspor `.SRT` & `.VTT`.
   - A/B/C Viral Titles, Deskripsi SEO dengan `00:00` Chapter Timestamps tersinkronisasi audio, High-RPM Tags, Pinned Comment, dan **Thumbnail Maker PNG**.

5. **📅 Kalender Publikasi Global & Antrean Upload**
   - Auto-generate paket rilis 4-platform (*YouTube Long*, *YouTube Shorts*, *TikTok/Reels*, *Community Post*) sesuai **Jam Tayang Emas US/UK/AU dalam WIB** + ekspor `.CSV`.

---

## 💻 Cara Jalankan Lokal di PC Windows
Klik dua kali **`Start-ApexEngine.bat`** → browser otomatis membuka `http://localhost:8787`.

## ☁️ Cara Deploy Online Gratis ke Netlify (Siap Online!)
Proyek ini sudah memiliki konfigurasi cloud lengkap:
- `netlify.toml` (Publish: `web`, Functions: `netlify/functions`)
- `netlify/functions/health.mjs` → `/api/health`
- `netlify/functions/trends.mjs` → `/api/trends`
- `netlify/functions/competitor.mjs` → `/api/competitor`
- `netlify/functions/tts-multilang.mjs` → `/api/tts/multilang`
- `netlify/functions/proxy.mjs` → `/api/proxy`

**Langkah Online-kan:**
1. Push folder `ApexContentEngine` ke GitHub (atau gunakan Netlify CLI `netlify deploy --prod`).
2. Di **app.netlify.com** → *Add new site* → *Import an existing project* → pilih repo.
3. Klik **Deploy** (tanpa perlu konfigurasi tambahan — `netlify.toml` otomatis terbaca!).
4. Website studio konten AI kamu langsung online dengan HTTPS & siap dipakai dari mana saja!
