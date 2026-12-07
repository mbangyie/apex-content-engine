// Global Tier-1 High-RPM Niche & Algorithm Intelligence Engine

export const TARGET_MARKETS = [
  { code: 'US', lang: 'en', name: 'United States (Tier-1 #1 RPM)', rpmMultiplier: 1.45, currency: 'USD', peakTimesWIB: ['20:00 WIB (09:00 EST)', '00:00 WIB (13:00 EST)', '04:00 WIB (17:00 EST)'] },
  { code: 'AU', lang: 'en', name: 'Australia (Tier-1 High CPM)', rpmMultiplier: 1.35, currency: 'AUD', peakTimesWIB: ['14:00 WIB (17:00 AEST)', '17:00 WIB (20:00 AEST)'] },
  { code: 'CA', lang: 'en', name: 'Canada (Tier-1 Strong RPM)', rpmMultiplier: 1.28, currency: 'CAD', peakTimesWIB: ['21:00 WIB (10:00 EST)', '03:00 WIB (16:00 EST)'] },
  { code: 'GB', lang: 'en', name: 'United Kingdom (Tier-1)', rpmMultiplier: 1.22, currency: 'GBP', peakTimesWIB: ['21:00 WIB (14:00 GMT)', '01:00 WIB (18:00 GMT)'] },
  { code: 'DE', lang: 'de', name: 'Germany (High EU CPM)', rpmMultiplier: 1.18, currency: 'EUR', peakTimesWIB: ['22:00 WIB (16:00 CET)', '00:30 WIB (18:30 CET)'] },
  { code: 'GLOBAL', lang: 'en', name: 'Global English (US + UK + CA + AU)', rpmMultiplier: 1.25, currency: 'USD', peakTimesWIB: ['21:00 WIB (Prime EU/US Morning)', '01:00 WIB (US Midday Peak)'] },
];

export const HIGH_RPM_NICHES = [
  {
    id: 'ai-wealth-tech',
    name: 'AI Tools, Tech & Future Wealth',
    rpmRange: [14, 28],
    shortsRpm: 0.14,
    competition: 'Medium-High',
    viralSpeed: 94,
    bestLength: '8–12 min (Long) + 45s (Shorts)',
    monetization: ['YouTube AdSense ($14-$28 RPM)', 'SaaS Recurring Affiliates (30-40%)', 'AI Tool Sponsorships'],
    hookFormula: 'Pattern Interrupt + Looming Shift ("95% of people will miss this AI shift before December...")',
    sampleTopics: [
      '7 Free AI Tools That Replace a $5,000/Month Team in 2026',
      'Why Google and OpenAI Are Quietly Changing How Money Is Made Online',
      'I Built a Faceless Automated Business Using 3 AI Agents in 48 Hours',
    ],
    palette: ['#0f172a', '#06b6d4', '#3b82f6'],
    bgmStyle: 'tech-pulse',
  },
  {
    id: 'personal-finance',
    name: 'Personal Finance & Investing Psychology',
    rpmRange: [18, 36],
    shortsRpm: 0.16,
    competition: 'High',
    viralSpeed: 88,
    bestLength: '10–16 min (Long) + 50s (Shorts)',
    monetization: ['Top-Tier AdSense ($18-$36 RPM)', 'Brokerage & Credit Card Affiliates', 'Fintech Sponsors'],
    hookFormula: 'Counter-Intuitive Stat + Pain Point ("The middle class trap nobody warns you about until age 35...")',
    sampleTopics: [
      'Why $100,000 Feels Like Poverty in America Right Now',
      'The Silent Money Rule That Separates the Top 1% From Everyone Else',
      '7 Assets That Quietly Pay You Every Single Month While You Sleep',
    ],
    palette: ['#090d16', '#f59e0b', '#10b981'],
    bgmStyle: 'inspiring-finance',
  },
  {
    id: 'dark-psychology',
    name: 'Dark Psychology, Stoicism & Human Behavior',
    rpmRange: [8, 16],
    shortsRpm: 0.11,
    competition: 'Medium',
    viralSpeed: 97,
    bestLength: '8–11 min (Long) + 38s (Shorts)',
    monetization: ['High-Volume AdSense ($8-$16 RPM)', 'Audible / Book Affiliates', 'Digital Self-Mastery Guides'],
    hookFormula: 'Direct Identity Callout ("If someone does these 3 subtle things, they secretly respect you...")',
    sampleTopics: [
      '7 Psychological Tricks That Instantly Make People Respect Your Silence',
      'The Ancient Stoic Method to Become Emotionally Untouchable',
      'Why High-IQ People Prefer Being Alone (Backed by Psychology)',
    ],
    palette: ['#0c0a14', '#8b5cf6', '#ec4899'],
    bgmStyle: 'dark-documentary',
  },
  {
    id: 'business-case-study',
    name: 'Business Breakdowns & Empire Collapses',
    rpmRange: [15, 29],
    shortsRpm: 0.14,
    competition: 'Medium',
    viralSpeed: 91,
    bestLength: '12–18 min (Long) + 55s (Shorts)',
    monetization: ['High AdSense ($15-$29 RPM)', 'B2B Software Sponsors', 'Newsletter Funnel'],
    hookFormula: 'Billion-Dollar Twist ("How a tiny 3-person company quietly beat a $50 Billion giant...")',
    sampleTopics: [
      'How One Simple Pricing Trick Made NVIDIA Unstoppable',
      'The Insane Strategy Behind Costco Making Billions Without Selling Products',
      'Why Luxury Brands Destroy Millions of Dollars of Unsold Inventory',
    ],
    palette: ['#0b1120', '#eab308', '#ef4444'],
    bgmStyle: 'dark-documentary',
  },
  {
    id: 'mystery-history',
    name: 'Unsolved Mysteries, Deep Ocean & Space Docs',
    rpmRange: [7, 15],
    shortsRpm: 0.10,
    competition: 'Medium',
    viralSpeed: 96,
    bestLength: '10–20 min (Long) + 45s (Shorts)',
    monetization: ['Massive Binge Watch-Time AdSense', 'VPN / CuriosityStream Sponsors', 'Patreon Deep Dives'],
    hookFormula: 'Eerie Discovery + Open Loop ("In 2024, sonar picked up a signal 4 miles beneath the Pacific that shouldn\'t exist...")',
    sampleTopics: [
      'What NASA Actually Found Beneath the Ice of Europa',
      'The Strangest Underwater Signal Ever Recorded in Human History',
      '5 Ancient Engineering Secrets Modern Scientists Still Cannot Explain',
    ],
    palette: ['#030712', '#38bdf8', '#6366f1'],
    bgmStyle: 'suspense-mystery',
  },
  {
    id: 'longevity-health',
    name: 'Biohacking, Brain Science & Longevity',
    rpmRange: [12, 24],
    shortsRpm: 0.13,
    competition: 'Medium',
    viralSpeed: 92,
    bestLength: '9–13 min (Long) + 42s (Shorts)',
    monetization: ['Health AdSense ($12-$24 RPM)', 'Supplement & Wearable Affiliates', 'Wellness Sponsors'],
    hookFormula: 'Shocking Biological Fact ("What happens to your brain after just 72 hours of dopamine detox...")',
    sampleTopics: [
      'What Happens to Your Brain When You Quit Sugar for 14 Days',
      'The Japanese Morning Habit Linked to Living Past 100 Years Old',
      'Why You Wake Up Tired Even After 8 Hours of Sleep (Science Explained)',
    ],
    palette: ['#041518', '#14b8a6', '#22c55e'],
    bgmStyle: 'lofi-story',
  },
];

const POWER_WORDS = [
  'secret', 'quietly', 'never', 'actually', 'truth', 'hidden', 'billion', 'million',
  'mistake', 'trap', 'instant', 'shocking', 'why', 'how', 'stop', 'free', 'science',
  'psychology', 'rule', 'strategy', 'insane', 'unstoppable', 'dark', 'silent', 'nobody'
];

const DEMONETIZATION_RISKS = [
  { word: 'kill', risk: 'Violence / Yellow Icon Risk', fix: 'eliminate', safeRegex: /\bkill(ed|ing|s)?\b/gi },
  { word: 'murder', risk: 'Graphic Crime Risk', fix: 'mysterious case', safeRegex: /\bmurder(ed|ing|s)?\b/gi },
  { word: 'suicide', risk: 'Self-Harm Policy Violation', fix: 'mental crisis', safeRegex: /\bsuicide\b/gi },
  { word: 'terrorist', risk: 'Sensitive Events Policy', fix: 'extremist threat', safeRegex: /\bterrorist(s)?\b/gi },
  { word: 'hack bank', risk: 'Illegal Activity Policy', fix: 'cybersecurity case study', safeRegex: /\bhack\s+bank\b/gi },
  { word: 'guaranteed money', risk: 'Financial Misleading Claim', fix: 'proven income framework', safeRegex: /\bguaranteed\s+money\b/gi },
  { word: 'get rich quick', risk: 'Spam / Scam Classifier', fix: 'scalable wealth strategy', safeRegex: /\bget\s+rich\s+quick\b/gi },
  { word: '100% guaranteed', risk: 'Misleading Guarantee Claim', fix: 'data-backed strategy', safeRegex: /\b100%\s+guaranteed\b/gi },
  { word: 'blood', risk: 'Graphic Content Trigger', fix: 'intense scene', safeRegex: /\bblood(y)?\b/gi },
  { word: 'drugs', risk: 'Dangerous Substances Trigger', fix: 'harmful substances', safeRegex: /\bdrug(s)?\b/gi },
  { word: 'free cash hack', risk: 'Scam / Deceptive Practice', fix: 'smart savings method', safeRegex: /\bfree\s+cash\s+hack\b/gi },
  { word: 'cure cancer', risk: 'Medical Misinformation Policy', fix: 'support cellular health', safeRegex: /\bcure\s+cancer\b/gi },
];

export function analyzeAlgorithmScore(project) {
  const title = (project.seo?.selectedTitle || project.topic || '').trim();
  const scenes = project.scenes || [];
  const fullNarration = scenes.map(s => s.narration || '').join(' ');
  const firstScene = scenes[0]?.narration || '';
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;
  const totalDuration = scenes.reduce((sum, s) => sum + (Number(s.duration) || 5), 0);

  // 1. Title CTR Score
  let ctrScore = 52;
  const lowerTitle = title.toLowerCase();
  const matchedPowerWords = POWER_WORDS.filter(w => lowerTitle.includes(w));
  ctrScore += Math.min(24, matchedPowerWords.length * 8);
  if (/\d+/.test(title)) ctrScore += 10; // Numbers increase CTR
  if (title.length >= 38 && title.length <= 68) ctrScore += 12; // Ideal YouTube mobile truncation range
  else if (title.length > 0 && title.length < 38) ctrScore += 5;
  ctrScore = Math.min(99, ctrScore);

  // 2. Hook Retention Score (First 3-8 seconds)
  let hookScore = 50;
  const firstWords = firstScene.split(/\s+/).filter(Boolean).length;
  if (firstWords >= 10 && firstWords <= 42) hookScore += 18;
  if (/[?!]/.test(firstScene)) hookScore += 10;
  if (/(imagine|what if|most people|nobody|secret|stop|right now|in the next|here's why|ever wondered)/i.test(firstScene)) {
    hookScore += 18;
  }
  hookScore = Math.min(99, hookScore);

  // 3. Pacing & Pattern Interrupt Score
  const avgSceneSec = scenes.length > 0 ? totalDuration / scenes.length : 10;
  let pacingScore = 55;
  if (scenes.length >= 5) pacingScore += 15;
  if (avgSceneSec <= 9 && avgSceneSec >= 3) pacingScore += 22;
  else if (avgSceneSec <= 14) pacingScore += 12;
  const hasVisualVariety = new Set(scenes.map(s => s.motion)).size >= 3;
  if (hasVisualVariety) pacingScore += 6;
  pacingScore = Math.min(99, pacingScore);

  // 4. Monetization Safety Check
  const combinedText = `${title} ${fullNarration}`.toLowerCase();
  const flagged = DEMONETIZATION_RISKS.filter(item => combinedText.includes(item.word));
  const safetyScore = Math.max(40, 100 - flagged.length * 25);

  // 5. Overall Viral Readiness
  const overall = Math.round(ctrScore * 0.28 + hookScore * 0.32 + pacingScore * 0.22 + safetyScore * 0.18);

  const tips = [];
  if (title.length > 70) tips.push('Judul terlalu panjang (>70 karakter) — bisa terpotong di mobile US/UK. Ringkas ke 45–65 karakter.');
  if (!/\d+/.test(title) && matchedPowerWords.length < 2) tips.push('Tambahkan angka spesifik atau power word ("Secret", "Quietly", "Why") untuk menaikkan CTR.');
  if (hookScore < 75) tips.push('Perkuat Hook Scene 1 dengan pertanyaan pemicu rasa penasaran (Curiosity Gap) di 3 detik pertama.');
  if (avgSceneSec > 10) tips.push('Durasi per scene terlalu lama (>10 detik). Pecah jadi scene 4–8 detik agar retensi penonton luar negeri tidak drop.');
  if (scenes.length < 5) tips.push('Tambahkan minimal 5–8 scene untuk menciptakan ritme visual yang disukai algoritma.');
  if (flagged.length > 0) tips.push(`Terdeteksi kata berisiko AdSense (Yellow Icon): ${flagged.map(f => f.word).join(', ')}.`);
  if (tips.length === 0) tips.push('Struktur konten sudah sangat optimal untuk retensi audiens Tier-1 & lolos monetisasi penuh!');

  return {
    overall,
    ctrScore,
    hookScore,
    pacingScore,
    safetyScore,
    wordCount,
    totalDuration: Math.round(totalDuration),
    avgSceneSec: Number(avgSceneSec.toFixed(1)),
    matchedPowerWords,
    flagged,
    tips,
  };
}

export function estimateMonetization(nicheId, marketCode, monthlyLongViews = 100000, monthlyShortViews = 500000) {
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const avgRpm = ((niche.rpmRange[0] + niche.rpmRange[1]) / 2) * market.rpmMultiplier;
  const longUsd = (monthlyLongViews / 1000) * avgRpm;
  const shortUsd = (monthlyShortViews / 1000) * (niche.shortsRpm * market.rpmMultiplier);
  const affiliateUsd = longUsd * 0.35; // Typical overseas affiliate uplift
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

// --- YPP & TikTok Anti-Rejection Monetization Compliance Audit ---
export function auditMonetizationCompliance(project) {
  const scenes = project.scenes || [];
  const title = (project.seo?.selectedTitle || project.topic || '').trim();
  const desc = (project.seo?.description || '').trim();
  const fullNarration = scenes.map(s => s.narration || '').join(' ');
  const combinedText = `${title} ${desc} ${fullNarration}`.toLowerCase();

  const flaggedWords = DEMONETIZATION_RISKS.filter(item => item.safeRegex.test(combinedText));
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;
  const hasShield = project.monetizationShield !== false;
  const hasBrand = !!(project.channelHandle && project.channelHandle.trim().length >= 2);
  const hasVisualTransform = (project.colorGrade && project.colorGrade !== 'none') && project.filmGrain !== false;
  const hasCommentary = wordCount >= 45 && scenes.length >= 4;
  const isCopyrightSafeAudio = !project.customBgmUrl; // Procedural BGM is 100% original copyright-free
  const isTitleClean = title.length >= 15 && title.length <= 95 && title !== title.toUpperCase();

  const checks = [
    {
      name: 'Anti-Reused Content (Transformative Visual Filter)',
      pass: hasShield && hasVisualTransform,
      detail: hasShield && hasVisualTransform
        ? 'LUT + Film Grain + Dynamic Framing + Light-Leak aktif (lolos filter reused footage)'
        : 'Aktifkan Filter Anti-Tolak Monetisasi & Color LUT agar tidak dianggap konten ulang',
      weight: 24,
    },
    {
      name: 'Identitas Brand Channel Asli (YPP Ownership Proof)',
      pass: hasShield && hasBrand,
      detail: hasShield && hasBrand
        ? `Watermark editorial "${project.channelHandle}" terpasang rapi`
        : 'Isi Nama Watermark Channel (@ChannelKamu) untuk bukti kepemilikan original',
      weight: 16,
    },
    {
      name: 'AdSense Safe Script & Judul (Bebas Ikon Kuning)',
      pass: flaggedWords.length === 0,
      detail: flaggedWords.length === 0
        ? 'Tidak ada kata pemicu demonetisasi atau klaim finansial/kekerasan berisiko'
        : `Terdeteksi ${flaggedWords.length} kata berisiko: ${flaggedWords.map(f => f.word).join(', ')} — klik Auto-Sanitasi!`,
      weight: 24,
    },
    {
      name: 'Audio 100% Bebas Klaim Hak Cipta (Content ID Safe)',
      pass: isCopyrightSafeAudio,
      detail: isCopyrightSafeAudio
        ? 'Procedural BGM original + B-Roll video di-mute otomatis + Broadcast Mastering'
        : 'Memakai custom BGM — pastikan file musik upload bebas copyright/royalty-free',
      weight: 16,
    },
    {
      name: 'Kepadatan Narasi Editorial (Anti Low-Effort / Repetitious)',
      pass: hasCommentary,
      detail: hasCommentary
        ? `${wordCount} kata narasi original di ${scenes.length} scene bervariasi`
        : 'Tambahkan narasi minimal 45+ kata & 4+ scene agar tidak dianggap low-effort',
      weight: 12,
    },
    {
      name: 'Judul & Metadata Bebas Spam (Anti ALL-CAPS / Stuffing)',
      pass: isTitleClean,
      detail: isTitleClean
        ? 'Format judul natural & ramah algoritma YouTube'
        : 'Hindari judul ALL-CAPS penuh atau terlalu panjang (>95 karakter)',
      weight: 8,
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.pass ? c.weight : Math.round(c.weight * 0.25)), 0);
  return {
    score: Math.min(100, score),
    readyForMonetization: score >= 85 && flaggedWords.length === 0,
    flaggedWords,
    checks,
  };
}

// 1-Click Auto-Sanitizer to Clean Risky Words & Enable Full Monetization Shield
export function sanitizeProjectForMonetization(project) {
  let fixesCount = 0;

  const cleanText = (str) => {
    if (!str) return str;
    let out = str;
    for (const rule of DEMONETIZATION_RISKS) {
      if (rule.safeRegex.test(out)) {
        out = out.replace(rule.safeRegex, rule.fix);
        fixesCount++;
      }
    }
    return out;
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
    if (project.seo.description) {
      project.seo.description = cleanText(project.seo.description);
    }
  }

  for (const s of (project.scenes || [])) {
    s.narration = cleanText(s.narration);
    s.headline = cleanText(s.headline);
  }

  // Enforce full visual & audio anti-rejection shield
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
    project.channelHandle = '@ApexGlobalStudio';
    fixesCount++;
  }
  if (project.showHeadlines === false) {
    project.showHeadlines = true;
    fixesCount++;
  }

  return { fixesCount };
}
