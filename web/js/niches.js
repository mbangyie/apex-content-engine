// Global + Indonesia Omni-Genre Fast-Monetization & YPP/COPPA Intelligence Engine (v6.0 PRO)

export const TARGET_MARKETS = [
  { code: 'ID', lang: 'id', name: '🇮🇩 Indonesia (Viral Cepat & Bahasa Indonesia)', rpmMultiplier: 0.35, currency: 'IDR', peakTimesWIB: ['11:30 / 16:30 / 19:30 WIB (Prime Time Indonesia)'] },
  { code: 'US', lang: 'en', name: '🇺🇸 United States (Tier-1 #1 RPM)', rpmMultiplier: 1.45, currency: 'USD', peakTimesWIB: ['12:00 / 15:00 / 18:00 New York (otomatis EST/EDT)'] },
  { code: 'AU', lang: 'en', name: '🇦🇺 Australia (Tier-1 High CPM)', rpmMultiplier: 1.35, currency: 'AUD', peakTimesWIB: ['12:00 / 15:00 / 17:00 Sydney (otomatis AEST/AEDT)'] },
  { code: 'CA', lang: 'en', name: '🇨🇦 Canada (Tier-1 Strong RPM)', rpmMultiplier: 1.28, currency: 'CAD', peakTimesWIB: ['12:00 / 15:00 / 18:00 Toronto (otomatis EST/EDT)'] },
  { code: 'GB', lang: 'en', name: '🇬🇧 United Kingdom (Tier-1)', rpmMultiplier: 1.22, currency: 'GBP', peakTimesWIB: ['12:00 / 15:00 / 17:00 London (otomatis GMT/BST)'] },
  { code: 'DE', lang: 'de', name: '🇩🇪 Germany (High EU CPM)', rpmMultiplier: 1.18, currency: 'EUR', peakTimesWIB: ['12:00 / 15:00 / 17:00 Berlin (otomatis CET/CEST)'] },
  { code: 'GLOBAL', lang: 'en', name: '🌎 Global English (US + UK + CA + AU)', rpmMultiplier: 1.25, currency: 'USD', peakTimesWIB: ['10:00 / 13:00 New York = 15:00 / 18:00 London (otomatis DST)'] },
];

// 7 Proven Fast-Monetization Narration Characters (High Retention + High Watch Time)
export const NARRATION_PERSONAS = [
  {
    id: 'auto-best',
    name: '🤖 Otomatis Cocokkan dengan Niche (Rekomendasi)',
    shortTag: 'Auto Smart',
    pacing: 'Adaptive high-retention pacing matched to genre',
    enDirective: 'Use the highest-retention storytelling style tailored specifically to this niche.',
    idDirective: 'Gunakan gaya penceritaan dengan retensi tertinggi yang paling pas dengan niche ini.',
  },
  {
    id: 'sharp-docu',
    name: '🎙️ Dokumenter Tajam & Data (Ala Johnny Harris / Raymond Chin)',
    shortTag: 'Dokumenter Tajam',
    pacing: 'Hook angka/kontras di detik 0-3 -> eskalasi data nyata -> open-loop di tengah -> kesimpulan tajam',
    enDirective: 'Sharp investigative documentary narrator (like MagnatesMedia / Johnny Harris): crisp spoken rhythm, concrete numbers, pattern-interrupt contrast in the first 3 seconds, mid-video open-loop twist ("but here is the quiet catch..."), zero fluff.',
    idDirective: 'Gaya narator dokumenter bisnis & tech top Indonesia (ala Raymond Chin / Ferry Irwandi): kalimat tajam, lugas, pakai sapaan luwes "kamu/kita", buka langsung dengan fakta mengejutkan atau angka konkret tanpa basa-basi, selipkan jembatan rasa penasaran di tengah ("tapi tunggu dulu, ternyata ada celah yang jarang dibahas..."), dan akhiri dengan insight menohok.',
  },
  {
    id: 'curious-edu',
    name: '💡 Edukasi Santai & Bikin Penasaran (Ala Kurzgesagt / Kok Bisa?)',
    shortTag: 'Edukasi Penasaran',
    pacing: 'Pertanyaan "Pernah kepikiran nggak?" -> analogi sederhana -> fakta sains -> klimaks "Oh begitu!"',
    enDirective: 'Warm, mind-expanding edutainment storyteller (like Kurzgesagt / Veritasium): spark instant wonder with a relatable "What if..." or "Ever wondered why..." hook, explain complex mechanisms via vivid everyday analogies, keep curiosity snowballing every scene.',
    idDirective: 'Gaya edukasi santai penuh rasa penasaran (ala Kok Bisa? / Kurzgesagt Indonesia): buka dengan pertanyaan yang langsung bikin mikir ("Pernah kepikiran nggak kenapa..."), jelaskan hal rumit pakai analogi sehari-hari yang gampang dibayangkan, terasa ramah, cerdas, dan bikin penonton ingin nonton sampai habis.',
  },
  {
    id: 'comedy-twist',
    name: '😂 Komedi Relatable & Plot Twist Cepat (Sketsa & Hiburan Viral)',
    shortTag: 'Komedi & Twist',
    pacing: 'Setup keseharian yang relate -> eskalasi kocak -> punchline cepat & plot twist tak terduga',
    enDirective: 'Witty, high-energy clean comedy storyteller: open with an instantly relatable funny dilemma or absurd true fact, escalate the comedic stakes every scene, land crisp punchlines and an unexpected lighthearted plot twist at the end. 100% family-friendly & advertiser-safe humor (zero profanity, zero bullying).',
    idDirective: 'Gaya penceritaan komedi santai & relatable ala sketsa viral Indonesia: buka dengan situasi sehari-hari yang bikin penonton langsung senyum dan bilang "wah ini gue banget", naikkan kelucuannya di tiap adegan dengan perbandingan kocak yang tak terduga, dan tutup dengan plot twist lucu yang bikin orang mau kirim ke teman atau komen. 100% humor bersih ramah iklan (tanpa kata kasar/SARA/bullying).',
  },
  {
    id: 'kids-magical',
    name: '🧸 Dongeng Anak Ceria & Interaktif (Ramah Anak & Aman COPPA)',
    shortTag: 'Anak & Dongeng',
    pacing: 'Sapaan ceria hangat -> petualangan penuh imajinasi -> pertanyaan interaktif -> pesan moral positif',
    enDirective: 'Warm, cheerful children storybook narrator: simple joyful vocabulary, vivid magical imagery, gentle curiosity questions ("Can you guess what happened next?"), lovable characters, and a heartwarming positive lesson. STRICTLY 100% child-safe: zero violence, zero scary monsters, zero dark themes.',
    idDirective: 'Gaya pendongeng anak ceria dan penuh kehangatan (ala cerita bergambar & edukasi anak positif): gunakan bahasa Indonesia sederhana yang ceria, imajinatif, penuh keajaiban, selipkan ajakan interaktif ringan ("Coba tebak, siapa yang datang membantu?"), dan akhiri dengan pesan kebaikan yang mudah diingat anak. WAJIB 100% ramah anak: tanpa kekerasan, tanpa unsur menakutkan, tanpa bahasa dewasa.',
  },
  {
    id: 'cinematic-anim',
    name: '🎬 Sutradara Film Animasi / Fabel 3D (Gaya Pixar / Ghibli)',
    shortTag: 'Animasi Cerita',
    pacing: 'Perkenalan tokoh unik -> konflik emosional -> titik balik berani -> akhir menyentuh & berkesan',
    enDirective: 'Cinematic animated short-film narrator (Pixar / Studio Ghibli feel): introduce a vivid, memorable character in Scene 1, build emotional stakes and visual wonder across every scene, deliver a moving turning point and an unforgettable heartfelt ending that appeals to ALL ages (teens, adults & families).',
    idDirective: 'Gaya sutradara film animasi pendek & fabel modern (nuansa Pixar / Ghibli): perkenalkan tokoh unik dan dunianya sejak detik pertama, bangun ketegangan emosional dan imajinasi visual yang kuat di setiap adegan, hadirkan titik balik yang menyentuh hati, dan tutup dengan makna mendalam yang disukai remaja, dewasa, maupun keluarga.',
  },
  {
    id: 'fast-viral',
    name: '⚡ Kilat Viral & Berita Panas (Kecepatan Shorts 10M+ Views)',
    shortTag: 'Kilat Viral',
    pacing: 'Detik 0 langsung inti mengejutkan -> 3 fakta beruntun tanpa jeda -> pertanyaan pancingan debat',
    enDirective: 'Ultra-fast viral Shorts/news narrator engineered for 100%+ average view duration: ZERO intro, drop the craziest fact or breaking twist in the first 5 words, fire rapid high-impact insights every 4 seconds, and end with a clean debate question that floods the comments.',
    idDirective: 'Gaya narator viral tempo cepat khusus kejar jutaan views: NOL basa-basi, langsung lempar fakta paling gila atau kabar terbaru di 5 kata pertama, susun poin mengejutkan bertubi-tubi tiap 4-6 detik agar penonton tidak sempat swipe, dan tutup dengan pertanyaan pilihan yang memancing ribuan komentar.',
  },
];

export const HIGH_RPM_NICHES = [
  {
    id: 'ai-wealth-tech',
    name: 'AI Tools, Tech & Future Wealth',
    nameId: 'Teknologi AI, Aplikasi & Peluang Cuan',
    rpmRange: [14, 28],
    shortsRpm: 0.14,
    competition: 'Medium-High',
    viralSpeed: 94,
    defaultPersona: 'sharp-docu',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['AI gratis 2026', 'teknologi AI terbaru', 'cara pakai AI kerja', 'aplikasi AI viral'],
    bestLength: '8–12 min (Long) + 45s (Shorts)',
    monetization: ['YouTube AdSense ($14-$28 RPM)', 'SaaS Recurring Affiliates (30-40%)', 'AI Tool Sponsorships'],
    hookFormula: 'Pattern Interrupt + Looming Shift ("95% of people will miss this AI shift...")',
    sampleTopics: [
      '7 Free AI Tools That Replace a $5,000/Month Team in 2026',
      'Why Google and OpenAI Are Quietly Changing How Money Is Made Online',
      'I Built a Faceless Automated Business Using 3 AI Agents in 48 Hours',
    ],
    sampleTopicsId: [
      '5 AI Gratis 2026 yang Diam-Diam Bisa Menggantikan Kerja Satu Tim',
      'Kenapa Cara Cari Penghasilan Online Berubah Total di Era AI Tahun Ini',
      'Rahasia Kreator Tanpa Wajah Menghasilkan Konten Otomatis Pakai AI',
    ],
    palette: ['#0f172a', '#06b6d4', '#3b82f6'],
    bgmStyle: 'tech-pulse',
  },
  {
    id: 'personal-finance',
    name: 'Personal Finance & Investing Psychology',
    nameId: 'Keuangan Pribadi, Gaji & Psikologi Uang',
    rpmRange: [18, 36],
    shortsRpm: 0.16,
    competition: 'High',
    viralSpeed: 89,
    defaultPersona: 'sharp-docu',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['atur gaji bulanan', 'investasi pemula 2026', 'jebakan keuangan kelas menengah', 'cara menabung cepat'],
    bestLength: '10–16 min (Long) + 50s (Shorts)',
    monetization: ['Top-Tier AdSense ($18-$36 RPM)', 'Brokerage & Credit Card Affiliates', 'Fintech Sponsors'],
    hookFormula: 'Counter-Intuitive Stat + Pain Point ("The middle class trap nobody warns you about...")',
    sampleTopics: [
      'Why $100,000 Feels Like Poverty in America Right Now',
      'The Silent Money Rule That Separates the Top 1% From Everyone Else',
      '7 Assets That Quietly Pay You Every Single Month While You Sleep',
    ],
    sampleTopicsId: [
      'Kenapa Gaji Naik Terus Tapi Tabungan Tetap Kosong di Akhir Bulan',
      'Aturan Uang Diam-Diam yang Membedakan Orang Kaya dan Kelas Menengah',
      '5 Kebiasaan Kecil yang Tanpa Sadar Menguras Uangmu Setiap Tahun',
    ],
    palette: ['#090d16', '#f59e0b', '#10b981'],
    bgmStyle: 'inspiring-finance',
  },
  {
    id: 'business-case-study',
    name: 'Business Breakdowns, UMKM & Empire Stories',
    nameId: 'Rahasia Bisnis, UMKM & Kisah Merek Besar',
    rpmRange: [15, 29],
    shortsRpm: 0.14,
    competition: 'Medium',
    viralSpeed: 92,
    defaultPersona: 'sharp-docu',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['strategi bisnis viral', 'rahasia sukses UMKM', 'ide usaha modal kecil', 'kenapa bisnis bangkrut'],
    bestLength: '10–16 min (Long) + 55s (Shorts)',
    monetization: ['High AdSense ($15-$29 RPM)', 'B2B & UMKM Sponsors', 'Digital Playbook Funnel'],
    hookFormula: 'Billion-Dollar Twist ("How a tiny 3-person company quietly beat a giant...")',
    sampleTopics: [
      'How One Simple Pricing Trick Made NVIDIA Unstoppable',
      'The Insane Strategy Behind Costco Making Billions Without Selling Products',
      'Why Luxury Brands Destroy Millions of Dollars of Unsold Inventory',
    ],
    sampleTopicsId: [
      'Trik Harga Sederhana yang Membuat Bisnis Kecil Mengalahkan Merek Raksasa',
      'Kenapa Minimarket Besar Selalu Bersebelahan dan Tetap Sama-Sama Ramai',
      'Strategi Psikologi Warung Kopi Modern yang Bikin Pelanggan Balik Lagi',
    ],
    palette: ['#0b1120', '#eab308', '#ef4444'],
    bgmStyle: 'dark-documentary',
  },
  {
    id: 'viral-trending-all',
    name: '🔥 Daily Viral Trends, Fun Facts & World Buzz',
    nameId: '🔥 Fakta Unik, Tren Harian & Fenomena Viral',
    rpmRange: [9, 18],
    shortsRpm: 0.12,
    competition: 'Medium',
    viralSpeed: 99,
    defaultPersona: 'fast-viral',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['fakta unik dunia', 'fenomena viral hari ini', 'hal aneh tapi nyata', 'berita teknologi viral'],
    bestLength: '5–9 min (Long) + 35–48s (Shorts)',
    monetization: ['Fastest 10M Shorts & 4K Watch Hours Growth', 'Broad AdSense', 'Brand Integrations'],
    hookFormula: 'Instant Pattern Interrupt ("What just happened this week proves one crazy fact...")',
    sampleTopics: [
      '5 Everyday Objects Designed With Secret Features Nobody Notices',
      'Why Japan Built an Entire Train Station for Just One Student',
      'The Strange Reason Airplane Windows Always Have a Tiny Hole',
    ],
    sampleTopicsId: [
      '5 Benda Sehari-hari yang Punya Fungsi Rahasia dan Jarang Disadari Orang',
      'Kenapa Jendela Pesawat Selalu Punya Lubang Kecil yang Menyelamatkan Nyawa',
      'Fakta Mengejutkan di Balik Kebiasaan Unik Negara Paling Disiplin di Dunia',
    ],
    palette: ['#0f172a', '#f97316', '#06b6d4'],
    bgmStyle: 'tech-pulse',
  },
  {
    id: 'comedy-relatable',
    name: '😂 Clean Comedy, Relatable Skits & Funny Twists',
    nameId: '😂 Konten Lucu, Komedi Relatable & Plot Twist',
    rpmRange: [7, 14],
    shortsRpm: 0.11,
    competition: 'Medium',
    viralSpeed: 98,
    defaultPersona: 'comedy-twist',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['kejadian lucu sehari hari', 'fakta kocak tapi nyata', 'komedi relatable', 'cerita lucu plot twist'],
    bestLength: '4–8 min (Long) + 30–45s (Shorts)',
    monetization: ['Explosive Share & Replay Velocity', 'Full Family-Friendly AdSense', 'Consumer Brand Deals'],
    hookFormula: 'Relatable Absurd Setup ("Everyone acts calm until this one awkward moment happens...")',
    sampleTopics: [
      '5 Hilarious Things Our Brains Do at 2 AM for Absolutely No Reason',
      'Why Buying One Item Online Turns Into a Comedy of Terrible Decisions',
      'The Funniest Real-Life Engineering Fails That Somehow Became Famous',
    ],
    sampleTopicsId: [
      '5 Kelakuan Absurd Otak Manusia Jam 2 Pagi yang Bikin Ketawa Sendiri',
      'Kenapa Niat Beli Satu Barang di Toko Online Berujung Penuh Drama Kocak',
      'Kejadian Salah Paham Paling Lucu dalam Sejarah yang Ternyata Benar Terjadi',
    ],
    palette: ['#1e1b4b', '#facc15', '#ec4899'],
    bgmStyle: 'lofi-story',
  },
  {
    id: 'animation-story',
    name: '🎬 3D/2D Animated Tales, Fables & Visual Stories',
    nameId: '🎬 Animasi 3D/2D Storytelling & Fabel Modern',
    rpmRange: [10, 20],
    shortsRpm: 0.13,
    competition: 'Low-Medium',
    viralSpeed: 96,
    defaultPersona: 'cinematic-anim',
    visualStyle: 'animation-3d',
    defaultMadeForKids: false,
    seedKeywordsId: ['cerita animasi menyentuh', 'fabel penuh makna', 'animasi pendek viral', 'kisah inspiratif animasi'],
    bestLength: '6–12 min (Long) + 45s (Shorts)',
    monetization: ['High Replay Watch-Time AdSense (General Audience)', 'Global Dubbing Expansion', 'Merch & Storybooks'],
    hookFormula: 'Pixar-Style Character Hook ("In a quiet clockwork village, one tiny robot refused to stop dreaming...")',
    sampleTopics: [
      'The Tiny Paper Boat That Crossed an Ocean to Deliver One Forgotten Promise',
      'A Little Fox Who Traded His Golden Scarf for a Stranger’s Warmth',
      'The Old Clockmaker Who Built a Robot Just So He Wouldn’t Eat Alone',
    ],
    sampleTopicsId: [
      'Kisah Robot Kecil Tua yang Merawat Satu-Satunya Bunga di Kota Besi',
      'Perjalanan Perahu Kertas Kecil yang Membawa Janji Melintasi Lautan Luas',
      'Rubah Kecil yang Menukar Syal Emasnya Demi Menolong Burung yang Tersesat',
    ],
    palette: ['#17102a', '#38bdf8', '#f472b6'],
    bgmStyle: 'lofi-story',
  },
  {
    id: 'kids-edutainment',
    name: '🧸 Kids Stories, Fun Learning & Magical Adventures',
    nameId: '🧸 Edukasi Anak, Dongeng Ceria & Petualangan Hewan',
    rpmRange: [6, 13],
    shortsRpm: 0.09,
    competition: 'Medium',
    viralSpeed: 97,
    defaultPersona: 'kids-magical',
    visualStyle: 'animation-3d',
    defaultMadeForKids: true,
    seedKeywordsId: ['dongeng anak sebelum tidur', 'cerita hewan pintar', 'fakta seru dinosaurus anak', 'edukasi anak sains seru'],
    bestLength: '5–10 min (Long) + 40s (Shorts)',
    monetization: ['Massive Repeat-View Watch Hours', 'Contextual Kids Ads (COPPA Safe)', 'Toy & Educational Sponsors'],
    hookFormula: 'Warm Magical Wonder ("Have you ever wondered where rainbows sleep after the rain stops?")',
    sampleTopics: [
      'Why Baby Penguins Never Get Lost in a Giant Snowstorm (Fun Animal Story)',
      'The Curious Little Cloud Who Wanted to Visit Every Animal on Earth',
      'How Tiny Honeybees Dance to Tell Their Friends Where Sweet Flowers Hide',
    ],
    sampleTopicsId: [
      'Petualangan Awan Kecil yang Ingin Membantu Taman Bunga yang Kehausan',
      'Kenapa Lebah Kecil Menari Lucu untuk Memberi Tahu Temannya Letak Madu',
      'Kisah Kura-Kura Pintar dan Kelinci Ceria yang Belajar Arti Kerja Sama',
    ],
    palette: ['#0f2942', '#38bdf8', '#fbbf24'],
    bgmStyle: 'lofi-story',
  },
  {
    id: 'dark-psychology',
    name: 'Psychology, Stoicism & Human Behavior',
    nameId: 'Psikologi Manusia, Mindset & Komunikasi',
    rpmRange: [8, 16],
    shortsRpm: 0.11,
    competition: 'Medium',
    viralSpeed: 97,
    defaultPersona: 'curious-edu',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['psikologi manusia unik', 'cara membaca bahasa tubuh', 'kebiasaan orang cerdas', 'cara tenang menghadapi masalah'],
    bestLength: '8–11 min (Long) + 38s (Shorts)',
    monetization: ['High-Volume AdSense ($8-$16 RPM)', 'Book Affiliates', 'Digital Self-Mastery Guides'],
    hookFormula: 'Direct Identity Callout ("If someone does these 3 subtle things, they secretly respect you...")',
    sampleTopics: [
      '7 Psychological Tricks That Instantly Make People Respect Your Silence',
      'The Ancient Stoic Method to Become Emotionally Untouchable',
      'Why High-IQ People Prefer Being Alone (Backed by Psychology)',
    ],
    sampleTopicsId: [
      '5 Tanda Bahasa Tubuh yang Menunjukkan Seseorang Diam-Diam Menghormatimu',
      'Kenapa Orang yang Tenang dan Sedikit Bicara Sering Lebih Disegani',
      'Trik Psikologi Sederhana Agar Ucapanmu Langsung Didengarkan Orang Lain',
    ],
    palette: ['#0c0a14', '#8b5cf6', '#ec4899'],
    bgmStyle: 'dark-documentary',
  },
  {
    id: 'mystery-history',
    name: 'Unsolved Mysteries, Deep Ocean & Space Docs',
    nameId: 'Misteri Dunia, Sejarah & Rahasia Antariksa',
    rpmRange: [7, 15],
    shortsRpm: 0.10,
    competition: 'Medium',
    viralSpeed: 96,
    defaultPersona: 'curious-edu',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['misteri lautan dalam', 'fakta sejarah tersembunyi', 'penemuan luar angkasa terbaru', 'keajaiban arsitektur kuno'],
    bestLength: '10–18 min (Long) + 45s (Shorts)',
    monetization: ['Massive Binge Watch-Time AdSense', 'Documentary Sponsors', 'High International Replay'],
    hookFormula: 'Eerie Discovery + Open Loop ("Deep beneath the ocean, sonar picked up a signal nobody could explain...")',
    sampleTopics: [
      'What NASA Actually Found Beneath the Ice of Europa',
      'The Strangest Underwater Signal Ever Recorded in Human History',
      '5 Ancient Engineering Secrets Modern Scientists Still Cannot Explain',
    ],
    sampleTopicsId: [
      'Apa yang Sebenarnya Ditemukan Peneliti di Dasar Palung Laut Terdalam',
      '5 Keajaiban Teknik Bangunan Kuno yang Masih Membuat Ilmuwan Bingung',
      'Misteri Sinyal Aneh dari Luar Angkasa yang Pernah Terekam Teleskop',
    ],
    palette: ['#030712', '#38bdf8', '#6366f1'],
    bgmStyle: 'suspense-mystery',
  },
  {
    id: 'longevity-health',
    name: 'Brain Science, Healthy Habits & Longevity',
    nameId: 'Sains Otak, Kebiasaan Sehat & Tidur Berkualitas',
    rpmRange: [12, 24],
    shortsRpm: 0.13,
    competition: 'Medium',
    viralSpeed: 92,
    defaultPersona: 'curious-edu',
    visualStyle: 'cinematic',
    defaultMadeForKids: false,
    seedKeywordsId: ['cara tidur nyenyak sains', 'efek berhenti gula 14 hari', 'kebiasaan pagi otak cerdas', 'rahasia panjang umur jepang'],
    bestLength: '9–13 min (Long) + 42s (Shorts)',
    monetization: ['Health AdSense ($12-$24 RPM)', 'Wellness Affiliates', 'Lifestyle Sponsors'],
    hookFormula: 'Shocking Biological Fact ("What happens to your brain after just 72 hours of dopamine detox...")',
    sampleTopics: [
      'What Happens to Your Brain When You Quit Sugar for 14 Days',
      'The Japanese Morning Habit Linked to Living Past 100 Years Old',
      'Why You Wake Up Tired Even After 8 Hours of Sleep (Science Explained)',
    ],
    sampleTopicsId: [
      'Apa yang Terjadi pada Tubuhmu Saat Mengurangi Gula Selama 14 Hari',
      'Kenapa Badan Tetap Lelah Meski Sudah Tidur 8 Jam Menurut Sains',
      'Kebiasaan Pagi Sederhana Orang Jepang yang Membuat Mereka Tetap Bugar',
    ],
    palette: ['#041518', '#14b8a6', '#22c55e'],
    bgmStyle: 'lofi-story',
  },
];

const POWER_WORDS = [
  'secret', 'quietly', 'never', 'actually', 'truth', 'hidden', 'billion', 'million',
  'mistake', 'trap', 'instant', 'shocking', 'why', 'how', 'stop', 'free', 'science',
  'psychology', 'rule', 'strategy', 'insane', 'unstoppable', 'dark', 'silent', 'nobody',
  'funny', 'hilarious', 'magic', 'little', 'adventure', 'story',
  'rahasia', 'ternyata', 'fakta', 'kenapa', 'mengapa', 'jangan', 'cara', 'diam-diam',
  'terbongkar', 'juta', 'miliar', 'kesalahan', 'jebakan', 'unik', 'aneh', 'lucu',
  'kocak', 'ajaib', 'dongeng', 'kisah', 'petualangan', 'sains', 'psikologi', 'gratis',
  'viral', 'terbaru', 'mengejutkan', 'jarang', 'trik', 'strategi', 'plot twist'
];

const DEMONETIZATION_RISKS = [
  { word: 'kill', category: 'policy', risk: 'Violence / Yellow Icon Risk', fix: 'eliminate', safeRegex: /\bkill(ed|ing|s)?\b/gi },
  { word: 'murder', category: 'policy', risk: 'Graphic Crime Risk', fix: 'mysterious case', safeRegex: /\bmurder(ed|ing|s)?\b/gi },
  { word: 'suicide', category: 'policy', risk: 'Self-Harm Policy Violation', fix: 'severe mental crisis', safeRegex: /\bsuicide\b/gi },
  { word: 'bunuh diri', category: 'policy', risk: 'Pelanggaran Kebijakan Self-Harm', fix: 'tekanan mental berat', safeRegex: /\bbunuh\s+diri\b/gi },
  { word: 'pembunuhan sadis', category: 'policy', risk: 'Kekerasan Grafis (Ikon Kuning)', fix: 'kasus misterius', safeRegex: /\bpembunuhan(\s+sadis)?\b/gi },
  { word: 'self-harm', category: 'policy', risk: 'Self-Harm Policy Violation', fix: 'emotional struggle', safeRegex: /\bself[\s-]harm\b/gi },
  { word: 'terrorist', category: 'policy', risk: 'Sensitive Events Policy', fix: 'extremist threat', safeRegex: /\bterrorist(s)?\b/gi },
  { word: 'mass shooting', category: 'policy', risk: 'Tragedy / Sensitive Events', fix: 'tragic incident', safeRegex: /\bmass\s+shooting(s)?\b/gi },
  { word: 'blood', category: 'policy', risk: 'Graphic Content Trigger', fix: 'intense moment', safeRegex: /\bblood(y)?\b/gi },
  { word: 'drugs', category: 'policy', risk: 'Dangerous Substances Trigger', fix: 'harmful substances', safeRegex: /\bdrug(s)?\b/gi },
  { word: 'narkoba', category: 'policy', risk: 'Zat Terlarang (Ikon Kuning)', fix: 'zat berbahaya', safeRegex: /\bnarkoba\b/gi },
  { word: 'overdose', category: 'policy', risk: 'Dangerous Substances Trigger', fix: 'severe health crisis', safeRegex: /\boverdose(d|s)?\b/gi },
  { word: 'assassinate', category: 'policy', risk: 'Violence Policy Trigger', fix: 'remove from power', safeRegex: /\bassassinat(e|ed|ion)\b/gi },
  { word: 'judi online', category: 'policy', risk: 'Pelanggaran Kebijakan Perjudian', fix: 'risiko finansial digital', safeRegex: /\b(judi\s+online|judol|slot\s+gacor|situs\s+slot)\b/gi },
  { word: 'hack bank', category: 'policy', risk: 'Illegal Activity Policy', fix: 'cybersecurity case study', safeRegex: /\bhack\s+(bank|rekening)\b/gi },
  { word: 'illegal hack', category: 'policy', risk: 'Harmful/Illegal Acts', fix: 'security vulnerability', safeRegex: /\billegal\s+hack\b/gi },
  { word: 'guaranteed money', category: 'policy', risk: 'Financial Misleading Claim', fix: 'structured income framework', safeRegex: /\bguaranteed\s+money\b/gi },
  { word: 'guaranteed profit', category: 'policy', risk: 'Financial Misleading Claim', fix: 'historical return pattern', safeRegex: /\bguaranteed\s+profit(s)?\b/gi },
  { word: 'dijamin untung', category: 'policy', risk: 'Klaim Finansial Menyesatkan', fix: 'strategi terukur', safeRegex: /\b(dijamin\s+untung|pasti\s+cuan\s+100%|cepat\s+kaya\s+instan|kaya\s+mendadak)\b/gi },
  { word: 'risk-free profit', category: 'policy', risk: 'Financial Misleading Claim', fix: 'lower-volatility approach', safeRegex: /\brisk[\s-]free\s+profit(s)?\b/gi },
  { word: 'get rich quick', category: 'policy', risk: 'Spam / Scam Classifier', fix: 'scalable wealth strategy', safeRegex: /\bget\s+rich\s+quick\b/gi },
  { word: 'get rich overnight', category: 'policy', risk: 'Spam / Scam Classifier', fix: 'accelerate long-term wealth', safeRegex: /\bget\s+rich\s+overnight\b/gi },
  { word: 'easy money overnight', category: 'policy', risk: 'Deceptive Financial Claim', fix: 'practical income system', safeRegex: /\beasy\s+money\s+overnight\b/gi },
  { word: '100% guaranteed', category: 'policy', risk: 'Misleading Guarantee Claim', fix: 'data-backed strategy', safeRegex: /\b100%\s+guaranteed\b/gi },
  { word: 'free cash hack', category: 'policy', risk: 'Scam / Deceptive Practice', fix: 'smart savings method', safeRegex: /\bfree\s+cash\s+hack\b/gi },
  { word: 'free money glitch', category: 'policy', risk: 'Scam / Deceptive Practice', fix: 'overlooked financial advantage', safeRegex: /\bfree\s+money\s+glitch\b/gi },
  { word: 'secret loophole', category: 'policy', risk: 'Deceptive Financial Clickbait', fix: 'little-known legal rule', safeRegex: /\bsecret\s+loophole\b/gi },
  { word: '100x guaranteed', category: 'policy', risk: 'Crypto Scam Classifier', fix: 'high-growth potential', safeRegex: /\b100x\s+guaranteed\b/gi },
  { word: 'cure cancer', category: 'policy', risk: 'Medical Misinformation Policy', fix: 'support cellular health', safeRegex: /\bcure(s|d)?\s+cancer\b/gi },
  { word: 'cure diabetes', category: 'policy', risk: 'Medical Misinformation Policy', fix: 'support blood sugar balance', safeRegex: /\bcure(s|d)?\s+diabetes\b/gi },
  { word: 'obat ajaib', category: 'policy', risk: 'Klaim Medis Menyesatkan', fix: 'kebiasaan sehat berbasis sains', safeRegex: /\b(obat\s+ajaib|sembuh\s+total\s+(kanker|diabetes)|langsung\s+kurus\s+instan)\b/gi },
  { word: 'miracle cure', category: 'policy', risk: 'Medical Misinformation Policy', fix: 'evidence-based habit', safeRegex: /\bmiracle\s+cure\b/gi },
  { word: 'instant weight loss', category: 'policy', risk: 'Health Misleading Claim', fix: 'sustainable metabolic shift', safeRegex: /\binstant\s+weight\s+loss\b/gi },
  { word: "doctors don't want you to know", category: 'policy', risk: 'Medical Conspiracy Clickbait', fix: 'recent clinical studies reveal', safeRegex: /doctors\s+don['’]?t\s+want\s+you\s+to\s+know/gi },
  { word: 'watch before deleted', category: 'policy', risk: 'Deceptive Clickbait Metadata', fix: 'watch this complete breakdown', safeRegex: /\bwatch\s+before\s+(it'?s\s+)?deleted\b/gi },
  { word: 'tonton sebelum dihapus', category: 'policy', risk: 'Clickbait Menyesatkan', fix: 'simak penjelasan lengkapnya', safeRegex: /\b(tonton\s+sebelum\s+dihapus|youtube\s+akan\s+menghapus\s+ini)\b/gi },
  { word: 'banned by government', category: 'policy', risk: 'Misleading Policy Clickbait', fix: 'heavily debated by regulators', safeRegex: /\bbanned\s+by\s+(the\s+)?government\b/gi },
  { word: 'youtube will delete this', category: 'policy', risk: 'Deceptive Clickbait Metadata', fix: 'few people talk about this', safeRegex: /\byoutube\s+will\s+delete\s+this\b/gi },
];

const KIDS_SAFETY_RISKS = [
  { word: 'scary', category: 'kids', risk: 'Unsuitable for Young Children', fix: 'surprising', safeRegex: /\b(scary|terrifying|nightmare|horror|demon|monster\s+attack)\b/gi },
  { word: 'menyeramkan', category: 'kids', risk: 'Kurang Ramah Anak (COPPA)', fix: 'mengejutkan', safeRegex: /\b(menyeramkan|horor|hantu\s+jahat|darah|berkelahi\s+kasar|mati\s+mengenaskan)\b/gi },
  { word: 'stupid', category: 'kids', risk: 'Harsh Language in Kids Content', fix: 'silly', safeRegex: /\b(stupid|idiot|dumb|bodoh|tolol|goblok)\b/gi },
];

export const AI_SLOP_CLICHES = [
  { phrase: "in today's fast-paced world", fix: 'right now', regex: /in\s+today['’]?s\s+fast[\s-]paced\s+(digital\s+)?world/gi },
  { phrase: 'in this video we will', fix: 'here is what actually happens when', regex: /in\s+this\s+video,?\s+we\s+(will|are\s+going\s+to)\s+(explore|discuss|look\s+at|cover)/gi },
  { phrase: "let's dive in", fix: 'look at the numbers', regex: /let['’]?s\s+dive\s+(right\s+)?in(to\s+it)?/gi },
  { phrase: 'delve into', fix: 'unpack', regex: /\bdelv(e|ing)\s+into\b/gi },
  { phrase: 'without further ado', fix: 'starting immediately', regex: /\bwithout\s+further\s+ado\b/gi },
  { phrase: 'welcome back to my channel', fix: 'look closely at this shift', regex: /\bwelcome\s+back\s+to\s+(my|our|the)\s+channel\b/gi },
  { phrase: 'game-changer', fix: 'turning point', regex: /\bgame[\s-]changer\b/gi },
  { phrase: 'unlock the secret', fix: 'see the real mechanism', regex: /\bunlock\s+the\s+secret(s)?\b/gi },
  { phrase: 'buckle up', fix: 'watch closely', regex: /\bbuckle\s+up\b/gi },
  { phrase: "it's no secret that", fix: 'the data shows', regex: /it['’]?s\s+no\s+secret\s+that/gi },
  { phrase: 'stop scrolling right now', fix: 'look at what just changed', regex: /\bstop\s+scrolling(\s+right\s+now)?\b/gi },
  { phrase: 'di era digital yang serba cepat', fix: 'sekarang ini', regex: /di\s+era\s+(digital\s+)?yang\s+serba\s+cepat(\s+ini)?/gi },
  { phrase: 'mari kita selami lebih dalam', fix: 'coba lihat faktanya', regex: /mari\s+kita\s+(selami|telusuri)\s+lebih\s+dalam/gi },
  { phrase: 'tanpa basa-basi lagi', fix: 'langsung saja', regex: /tanpa\s+(basa[\s-]basi|berlama[\s-]lama)\s+lagi/gi },
  { phrase: 'di video kali ini kita akan membahas', fix: 'inilah fakta menarik tentang', regex: /di\s+video\s+kali\s+ini,?\s+kita\s+akan\s+(membahas|mengulas|mengupas)/gi },
  { phrase: 'selamat datang kembali di channel', fix: 'perhatikan baik-baik', regex: /selamat\s+datang\s+kembali\s+di\s+channel(\s+kami|\s+ini)?/gi },
  { phrase: 'bukan rahasia lagi bahwa', fix: 'faktanya', regex: /bukan\s+rahasia\s+lagi\s+bahwa/gi },
];

function testRuleSafe(regex, text) {
  return new RegExp(regex.source, 'i').test(text);
}

function getActivePolicyRules(project) {
  const isKids = !!(project?.madeForKids || project?.nicheId === 'kids-edutainment');
  return isKids ? [...DEMONETIZATION_RISKS, ...KIDS_SAFETY_RISKS] : DEMONETIZATION_RISKS;
}

export function analyzeAlgorithmScore(project) {
  const title = (project.seo?.selectedTitle || project.topic || '').trim();
  const scenes = project.scenes || [];
  const fullNarration = scenes.map(s => s.narration || '').join(' ');
  const firstScene = scenes[0]?.narration || '';
  const midScenes = scenes.slice(1, Math.max(2, scenes.length - 1)).map(s => s.narration || '').join(' ');
  const lastScene = scenes[scenes.length - 1]?.narration || '';
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;
  const totalDuration = scenes.reduce((sum, s) => sum + (Number(s.duration) || 5), 0);

  let ctrScore = 52;
  const lowerTitle = title.toLowerCase();
  const matchedPowerWords = POWER_WORDS.filter(w => lowerTitle.includes(w));
  ctrScore += Math.min(24, matchedPowerWords.length * 8);
  if (/\d+/.test(title)) ctrScore += 10;
  if (title.length >= 34 && title.length <= 72) ctrScore += 12;
  else if (title.length > 0 && title.length < 34) ctrScore += 6;
  ctrScore = Math.min(99, ctrScore);

  let hookScore = 50;
  const firstWords = firstScene.split(/\s+/).filter(Boolean).length;
  if (firstWords >= 9 && firstWords <= 45) hookScore += 18;
  if (/[?!]/.test(firstScene)) hookScore += 10;
  if (/\d+|%|\$|rp|juta|miliar/i.test(firstScene)) hookScore += 8;
  if (/(imagine|what if|most people|nobody|secret|quietly|right now|here'?s why|ever wondered|changed|mistake|truth|until|bayangkan|pernah|ternyata|kebanyakan|rahasia|diam-diam|faktanya|kenapa|coba tebak|suatu hari|lucunya|anehnya)/i.test(firstScene)) {
    hookScore += 14;
  }
  if (/^(welcome|hello|hey guys|in this video|today we|halo teman|selamat datang|di video kali ini)/i.test(firstScene.trim())) {
    hookScore -= 24;
  }
  hookScore = Math.max(30, Math.min(99, hookScore));

  let retentionScore = 58;
  if (/(but here'?s|what happened next|the real reason|even stranger|the twist|however|that'?s when|yet|most people miss|the second|meanwhile|tapi tunggu|ternyata|yang mengejutkan|anehnya|justru|namun|tiba-tiba|nah di sinilah|bukan cuma itu|lucunya lagi)/i.test(midScenes)) {
    retentionScore += 22;
  }
  if (/\?|comment|which|would you|agree|what do you think|komentar|menurutmu|setuju|pilih mana|tulis di bawah|bagikan|tebak/i.test(lastScene)) {
    retentionScore += 14;
  }
  if (scenes.length >= 6) retentionScore += 5;
  retentionScore = Math.min(99, retentionScore);

  const avgSceneSec = scenes.length > 0 ? totalDuration / scenes.length : 10;
  let pacingScore = 55;
  if (scenes.length >= 5) pacingScore += 15;
  if (avgSceneSec <= 9 && avgSceneSec >= 3) pacingScore += 22;
  else if (avgSceneSec <= 14) pacingScore += 12;
  const hasVisualVariety = new Set(scenes.map(s => s.motion)).size >= 3;
  if (hasVisualVariety) pacingScore += 6;
  pacingScore = Math.min(99, pacingScore);

  const combinedText = `${title} ${fullNarration}`;
  const activeRules = getActivePolicyRules(project);
  const flagged = activeRules.filter(item => testRuleSafe(item.safeRegex, combinedText));
  const clichesFlagged = AI_SLOP_CLICHES.filter(item => testRuleSafe(item.regex, combinedText));
  const safetyScore = Math.max(35, 100 - flagged.length * 22);
  const originalityScore = Math.max(45, 100 - clichesFlagged.length * 16);

  const overall = Math.round(
    ctrScore * 0.24 +
    hookScore * 0.26 +
    retentionScore * 0.16 +
    pacingScore * 0.14 +
    safetyScore * 0.12 +
    originalityScore * 0.08
  );

  const tips = [];
  if (title.length > 72) tips.push('Judul terlalu panjang (>72 karakter) — ringkas ke 45–65 karakter agar tidak terpotong di layar HP.');
  if (!/\d+/.test(title) && matchedPowerWords.length < 2) tips.push('Tambahkan angka konkret atau power word ("Ternyata", "Kenapa", "Rahasia", "Why") untuk mendongkrak CTR.');
  if (hookScore < 78) tips.push('Perkuat Hook 3 detik pertama dengan pertanyaan tajam, kejutan, atau angka konkret tanpa salam pembuka.');
  if (retentionScore < 76) tips.push('Tambahkan jembatan open-loop di tengah narasi ("tapi tunggu, ternyata...") agar penonton betah sampai akhir.');
  if (avgSceneSec > 10) tips.push('Durasi rata-rata per scene >10 detik — idealnya 4–8 detik per potong visual agar retensi tinggi.');
  if (clichesFlagged.length > 0) tips.push(`Terdeteksi klise AI (${clichesFlagged.map(c => c.phrase).join(', ')}) — bersihkan agar lolos aturan Authentic Content YouTube.`);
  if (flagged.length > 0) tips.push(`Terdeteksi kata berisiko kebijakan: ${flagged.map(f => f.word).join(', ')} — klik Auto-Amankan!`);
  if (tips.length === 0) tips.push('Narasi tajam, bebas klise AI, aman aturan AdSense Green-Icon & siap mengejar syarat monetisasi cepat!');

  return {
    overall,
    ctrScore,
    hookScore,
    retentionScore,
    pacingScore,
    safetyScore,
    originalityScore,
    wordCount,
    totalDuration: Math.round(totalDuration),
    avgSceneSec: Number(avgSceneSec.toFixed(1)),
    matchedPowerWords,
    flagged,
    clichesFlagged,
    tips,
  };
}

export function estimateMonetization(nicheId, marketCode, monthlyLongViews = 100000, monthlyShortViews = 500000) {
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const avgRpm = ((niche.rpmRange[0] + niche.rpmRange[1]) / 2) * market.rpmMultiplier;
  const longUsd = (monthlyLongViews / 1000) * avgRpm;
  const shortUsd = (monthlyShortViews / 1000) * (niche.shortsRpm * market.rpmMultiplier);
  const affiliateUsd = longUsd * 0.35;
  const totalUsd = longUsd + shortUsd + affiliateUsd;
  const idrRate = 16000;

  return {
    effectiveRpm: Number(avgRpm.toFixed(2)),
    longUsd: Math.round(longUsd),
    shortUsd: Math.round(shortUsd),
    affiliateUsd: Math.round(affiliateUsd),
    totalUsd: Math.round(totalUsd),
    totalIdr: Math.round(totalUsd * idrRate),
    peakTimesWIB: market.peakTimesWIB,
  };
}

export function auditMonetizationCompliance(project) {
  const scenes = project.scenes || [];
  const title = (project.seo?.selectedTitle || project.topic || '').trim();
  const desc = (project.seo?.description || '').trim();
  const fullNarration = scenes.map(s => s.narration || '').join(' ');
  const combinedText = `${title} ${desc} ${fullNarration}`;

  const activeRules = getActivePolicyRules(project);
  const flaggedWords = activeRules.filter(item => testRuleSafe(item.safeRegex, combinedText));
  const flaggedCliches = AI_SLOP_CLICHES.filter(item => testRuleSafe(item.regex, combinedText));
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;
  const hasShield = project.monetizationShield !== false;
  const hasBrand = !!(project.channelHandle && project.channelHandle.trim().length >= 2);
  const hasVisualTransform = (project.colorGrade && project.colorGrade !== 'none') && project.filmGrain !== false;
  const hasCommentary = wordCount >= 40 && scenes.length >= 4;
  const isCopyrightSafeAudio = !project.customBgmUrl;
  const isTitleClean = title.length >= 14 && title.length <= 95 && title !== title.toUpperCase();
  const isKids = !!(project?.madeForKids || project?.nicheId === 'kids-edutainment');

  const checks = [
    {
      name: 'Anti-Reused Content (Transformative Visual Filter)',
      pass: hasShield && hasVisualTransform,
      detail: hasShield && hasVisualTransform
        ? 'LUT + Film Grain + Dynamic Framing + Watermark aktif (aman dari filter konten ulang)'
        : 'Aktifkan Filter Anti-Tolak Monetisasi & Color LUT agar tidak dianggap konten ulang',
      weight: 20,
    },
    {
      name: isKids ? 'COPPA Kids Safety & AdSense Green-Icon Policy' : 'AdSense Green-Icon Policy (EN + ID)',
      pass: flaggedWords.length === 0,
      detail: flaggedWords.length === 0
        ? (isKids ? 'Lolos filter aman anak (COPPA) + 38 aturan kebijakan AdSense' : 'Lolos 38 aturan kebijakan AdSense Indonesia & Global')
        : `Terdeteksi ${flaggedWords.length} pemicu kebijakan: ${flaggedWords.map(f => f.word).join(', ')}`,
      weight: 24,
    },
    {
      name: 'YouTube Authentic Content (Bebas Klise AI Mass-Produced)',
      pass: flaggedCliches.length === 0 && hasCommentary,
      detail: flaggedCliches.length === 0 && hasCommentary
        ? `Narasi natural ${wordCount} kata di ${scenes.length} scene, 0 klise AI generik`
        : `Bersihkan klise AI (${flaggedCliches.map(c => c.phrase).join(', ') || 'tambah narasi original'})`,
      weight: 18,
    },
    {
      name: 'Identitas Brand Channel Asli (YPP Ownership Proof)',
      pass: hasShield && hasBrand,
      detail: hasShield && hasBrand
        ? `Watermark editorial "${project.channelHandle}" terpasang rapi`
        : 'Isi Nama Watermark Channel (@ChannelKamu) untuk bukti kepemilikan original',
      weight: 14,
    },
    {
      name: 'Audio 100% Bebas Klaim Hak Cipta (Content ID Safe)',
      pass: isCopyrightSafeAudio,
      detail: isCopyrightSafeAudio
        ? 'Procedural BGM original + B-Roll video di-mute otomatis + Broadcast Mastering'
        : 'Memakai custom BGM — pastikan file musik bebas copyright/royalty-free',
      weight: 14,
    },
    {
      name: 'Judul & Metadata Bebas Spam (Anti ALL-CAPS / Stuffing)',
      pass: isTitleClean,
      detail: isTitleClean
        ? 'Format judul natural & ramah algoritma YouTube'
        : 'Hindari judul ALL-CAPS penuh atau terlalu panjang (>95 karakter)',
      weight: 10,
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.pass ? c.weight : Math.round(c.weight * 0.2)), 0);
  return {
    score: Math.min(100, score),
    readyForMonetization: score >= 88 && flaggedWords.length === 0 && flaggedCliches.length === 0,
    flaggedWords,
    flaggedCliches,
    checks,
  };
}

export function sanitizeProjectForMonetization(project) {
  let fixesCount = 0;
  const activeRules = getActivePolicyRules(project);

  const cleanText = (str) => {
    if (!str) return str;
    let out = str;
    for (const rule of activeRules) {
      if (testRuleSafe(rule.safeRegex, out)) {
        out = out.replace(new RegExp(rule.safeRegex.source, 'gi'), rule.fix);
        fixesCount++;
      }
    }
    for (const cliche of AI_SLOP_CLICHES) {
      if (testRuleSafe(cliche.regex, out)) {
        out = out.replace(new RegExp(cliche.regex.source, 'gi'), cliche.fix);
        fixesCount++;
      }
    }
    return out.replace(/\s{2,}/g, ' ').trim();
  };

  if (project.seo) {
    if (project.seo.selectedTitle) {
      let t = cleanText(project.seo.selectedTitle);
      if (t === t.toUpperCase() && t.length > 10) {
        t = t.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
        fixesCount++;
      }
      project.seo.selectedTitle = t.slice(0, 95);
    }
    if (Array.isArray(project.seo.titles)) {
      project.seo.titles = project.seo.titles.map(item => ({
        ...item,
        text: cleanText(item.text || '').slice(0, 95),
      }));
    }
    if (project.seo.description) {
      project.seo.description = cleanText(project.seo.description);
    }
    if (project.seo.pinnedComment) {
      project.seo.pinnedComment = cleanText(project.seo.pinnedComment);
    }
  }

  for (const s of (project.scenes || [])) {
    s.narration = cleanText(s.narration);
    s.headline = cleanText(s.headline);
  }

  project.monetizationShield = true;
  if (!project.colorGrade || project.colorGrade === 'none') {
    project.colorGrade = 'natural-cinema';
    fixesCount++;
  }
  if (project.filmGrain === false) {
    project.filmGrain = true;
    fixesCount++;
  }
  if (!project.channelHandle || !project.channelHandle.trim()) {
    project.channelHandle = '@ApexAIWealth';
    fixesCount++;
  }

  return { fixesCount };
}
