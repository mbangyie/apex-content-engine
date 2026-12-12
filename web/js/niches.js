// Global Tier-1 High-RPM Niche & Algorithm Intelligence Engine

export const TARGET_MARKETS = [
  { code: 'US', lang: 'en', name: 'United States (Tier-1 #1 RPM)', rpmMultiplier: 1.45, currency: 'USD', peakTimesWIB: ['12:00 / 15:00 / 18:00 New York (otomatis EST/EDT)'] },
  { code: 'AU', lang: 'en', name: 'Australia (Tier-1 High CPM)', rpmMultiplier: 1.35, currency: 'AUD', peakTimesWIB: ['12:00 / 15:00 / 17:00 Sydney (otomatis AEST/AEDT)'] },
  { code: 'CA', lang: 'en', name: 'Canada (Tier-1 Strong RPM)', rpmMultiplier: 1.28, currency: 'CAD', peakTimesWIB: ['12:00 / 15:00 / 18:00 Toronto (otomatis EST/EDT)'] },
  { code: 'GB', lang: 'en', name: 'United Kingdom (Tier-1)', rpmMultiplier: 1.22, currency: 'GBP', peakTimesWIB: ['12:00 / 15:00 / 17:00 London (otomatis GMT/BST)'] },
  { code: 'DE', lang: 'de', name: 'Germany (High EU CPM)', rpmMultiplier: 1.18, currency: 'EUR', peakTimesWIB: ['12:00 / 15:00 / 17:00 Berlin (otomatis CET/CEST)'] },
  { code: 'GLOBAL', lang: 'en', name: 'Global English (US + UK + CA + AU)', rpmMultiplier: 1.25, currency: 'USD', peakTimesWIB: ['10:00 / 13:00 New York = 15:00 / 18:00 London (otomatis DST)'] },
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
  // 1. Violence / Graphic / Sensitive Events (Yellow/Red AdSense Icon)
  { word: 'kill', category: 'policy', risk: 'Violence / Yellow Icon Risk', fix: 'eliminate', safeRegex: /\bkill(ed|ing|s)?\b/gi },
  { word: 'murder', category: 'policy', risk: 'Graphic Crime Risk', fix: 'mysterious case', safeRegex: /\bmurder(ed|ing|s)?\b/gi },
  { word: 'suicide', category: 'policy', risk: 'Self-Harm Policy Violation', fix: 'severe mental crisis', safeRegex: /\bsuicide\b/gi },
  { word: 'self-harm', category: 'policy', risk: 'Self-Harm Policy Violation', fix: 'emotional struggle', safeRegex: /\bself[\s-]harm\b/gi },
  { word: 'terrorist', category: 'policy', risk: 'Sensitive Events Policy', fix: 'extremist threat', safeRegex: /\bterrorist(s)?\b/gi },
  { word: 'mass shooting', category: 'policy', risk: 'Tragedy / Sensitive Events', fix: 'tragic incident', safeRegex: /\bmass\s+shooting(s)?\b/gi },
  { word: 'blood', category: 'policy', risk: 'Graphic Content Trigger', fix: 'intense moment', safeRegex: /\bblood(y)?\b/gi },
  { word: 'drugs', category: 'policy', risk: 'Dangerous Substances Trigger', fix: 'harmful substances', safeRegex: /\bdrug(s)?\b/gi },
  { word: 'overdose', category: 'policy', risk: 'Dangerous Substances Trigger', fix: 'severe health crisis', safeRegex: /\boverdose(d|s)?\b/gi },
  { word: 'assassinate', category: 'policy', risk: 'Violence Policy Trigger', fix: 'remove from power', safeRegex: /\bassassinat(e|ed|ion)\b/gi },

  // 2. Misleading Financial / Scam / Spam Classifiers
  { word: 'hack bank', category: 'policy', risk: 'Illegal Activity Policy', fix: 'cybersecurity case study', safeRegex: /\bhack\s+bank\b/gi },
  { word: 'illegal hack', category: 'policy', risk: 'Harmful/Illegal Acts', fix: 'security vulnerability', safeRegex: /\billegal\s+hack\b/gi },
  { word: 'guaranteed money', category: 'policy', risk: 'Financial Misleading Claim', fix: 'structured income framework', safeRegex: /\bguaranteed\s+money\b/gi },
  { word: 'guaranteed profit', category: 'policy', risk: 'Financial Misleading Claim', fix: 'historical return pattern', safeRegex: /\bguaranteed\s+profit(s)?\b/gi },
  { word: 'risk-free profit', category: 'policy', risk: 'Financial Misleading Claim', fix: 'lower-volatility approach', safeRegex: /\brisk[\s-]free\s+profit(s)?\b/gi },
  { word: 'get rich quick', category: 'policy', risk: 'Spam / Scam Classifier', fix: 'scalable wealth strategy', safeRegex: /\bget\s+rich\s+quick\b/gi },
  { word: 'get rich overnight', category: 'policy', risk: 'Spam / Scam Classifier', fix: 'accelerate long-term wealth', safeRegex: /\bget\s+rich\s+overnight\b/gi },
  { word: 'easy money overnight', category: 'policy', risk: 'Deceptive Financial Claim', fix: 'practical income system', safeRegex: /\beasy\s+money\s+overnight\b/gi },
  { word: '100% guaranteed', category: 'policy', risk: 'Misleading Guarantee Claim', fix: 'data-backed strategy', safeRegex: /\b100%\s+guaranteed\b/gi },
  { word: 'free cash hack', category: 'policy', risk: 'Scam / Deceptive Practice', fix: 'smart savings method', safeRegex: /\bfree\s+cash\s+hack\b/gi },
  { word: 'free money glitch', category: 'policy', risk: 'Scam / Deceptive Practice', fix: 'overlooked financial advantage', safeRegex: /\bfree\s+money\s+glitch\b/gi },
  { word: 'secret loophole', category: 'policy', risk: 'Deceptive Financial Clickbait', fix: 'little-known legal rule', safeRegex: /\bsecret\s+loophole\b/gi },
  { word: '100x guaranteed', category: 'policy', risk: 'Crypto Scam Classifier', fix: 'high-growth potential', safeRegex: /\b100x\s+guaranteed\b/gi },

  // 3. Medical Misinformation Policy
  { word: 'cure cancer', category: 'policy', risk: 'Medical Misinformation Policy', fix: 'support cellular health', safeRegex: /\bcure(s|d)?\s+cancer\b/gi },
  { word: 'cure diabetes', category: 'policy', risk: 'Medical Misinformation Policy', fix: 'support blood sugar balance', safeRegex: /\bcure(s|d)?\s+diabetes\b/gi },
  { word: 'miracle cure', category: 'policy', risk: 'Medical Misinformation Policy', fix: 'evidence-based habit', safeRegex: /\bmiracle\s+cure\b/gi },
  { word: 'instant weight loss', category: 'policy', risk: 'Health Misleading Claim', fix: 'sustainable metabolic shift', safeRegex: /\binstant\s+weight\s+loss\b/gi },
  { word: "doctors don't want you to know", category: 'policy', risk: 'Medical Conspiracy Clickbait', fix: 'recent clinical studies reveal', safeRegex: /doctors\s+don['’]?t\s+want\s+you\s+to\s+know/gi },

  // 4. Deceptive Clickbait / False Urgency
  { word: 'watch before deleted', category: 'policy', risk: 'Deceptive Clickbait Metadata', fix: 'watch this complete breakdown', safeRegex: /\bwatch\s+before\s+(it'?s\s+)?deleted\b/gi },
  { word: 'banned by government', category: 'policy', risk: 'Misleading Policy Clickbait', fix: 'heavily debated by regulators', safeRegex: /\bbanned\s+by\s+(the\s+)?government\b/gi },
  { word: 'youtube will delete this', category: 'policy', risk: 'Deceptive Clickbait Metadata', fix: 'few people talk about this', safeRegex: /\byoutube\s+will\s+delete\s+this\b/gi },
];

// YouTube 2025/2026 Inauthentic / Mass-Produced AI Content Cliché Guard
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
];

function testRuleSafe(regex, text) {
  return new RegExp(regex.source, 'i').test(text);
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

  // 1. Title CTR Score
  let ctrScore = 52;
  const lowerTitle = title.toLowerCase();
  const matchedPowerWords = POWER_WORDS.filter(w => lowerTitle.includes(w));
  ctrScore += Math.min(24, matchedPowerWords.length * 8);
  if (/\d+/.test(title)) ctrScore += 10;
  if (title.length >= 38 && title.length <= 68) ctrScore += 12;
  else if (title.length > 0 && title.length < 38) ctrScore += 5;
  ctrScore = Math.min(99, ctrScore);

  // 2. Hook Retention Score (First 3-8 seconds)
  let hookScore = 50;
  const firstWords = firstScene.split(/\s+/).filter(Boolean).length;
  if (firstWords >= 10 && firstWords <= 42) hookScore += 18;
  if (/[?!]/.test(firstScene)) hookScore += 10;
  if (/\d+|%|\$/.test(firstScene)) hookScore += 8;
  if (/(imagine|what if|most people|nobody|secret|quietly|right now|here'?s why|ever wondered|changed|mistake|truth|until)/i.test(firstScene)) {
    hookScore += 14;
  }
  if (/^(welcome|hello|hey guys|in this video|today we)/i.test(firstScene.trim())) {
    hookScore -= 24;
  }
  hookScore = Math.max(30, Math.min(99, hookScore));

  // 3. Mid-Video Retention & Open-Loop Score
  let retentionScore = 58;
  if (/(but here'?s|what happened next|the real reason|even stranger|the twist|however|that'?s when|yet|most people miss|the second|meanwhile)/i.test(midScenes)) {
    retentionScore += 22;
  }
  if (/\?|comment|which|would you|agree|what do you think/i.test(lastScene)) {
    retentionScore += 14;
  }
  if (scenes.length >= 6) retentionScore += 5;
  retentionScore = Math.min(99, retentionScore);

  // 4. Pacing & Pattern Interrupt Score
  const avgSceneSec = scenes.length > 0 ? totalDuration / scenes.length : 10;
  let pacingScore = 55;
  if (scenes.length >= 5) pacingScore += 15;
  if (avgSceneSec <= 9 && avgSceneSec >= 3) pacingScore += 22;
  else if (avgSceneSec <= 14) pacingScore += 12;
  const hasVisualVariety = new Set(scenes.map(s => s.motion)).size >= 3;
  if (hasVisualVariety) pacingScore += 6;
  pacingScore = Math.min(99, pacingScore);

  // 5. Monetization Safety & Anti-AI-Slop Originality Check
  const combinedText = `${title} ${fullNarration}`;
  const flagged = DEMONETIZATION_RISKS.filter(item => testRuleSafe(item.safeRegex, combinedText));
  const clichesFlagged = AI_SLOP_CLICHES.filter(item => testRuleSafe(item.regex, combinedText));
  const safetyScore = Math.max(35, 100 - flagged.length * 22);
  const originalityScore = Math.max(45, 100 - clichesFlagged.length * 16);

  // 6. Overall Viral Readiness
  const overall = Math.round(
    ctrScore * 0.24 +
    hookScore * 0.26 +
    retentionScore * 0.16 +
    pacingScore * 0.14 +
    safetyScore * 0.12 +
    originalityScore * 0.08
  );

  const tips = [];
  if (title.length > 70) tips.push('Judul terlalu panjang (>70 karakter) — ringkas ke 45–65 karakter agar tidak terpotong di HP US/UK.');
  if (!/\d+/.test(title) && matchedPowerWords.length < 2) tips.push('Tambahkan angka konkret atau power word ("Quietly", "Why", "Truth") untuk mendongkrak CTR.');
  if (hookScore < 78) tips.push('Perkuat Hook 3 detik pertama dengan angka mengejutkan atau kontras langsung tanpa salam pembuka.');
  if (retentionScore < 76) tips.push('Tambahkan jembatan open-loop di tengah narasi ("but here is the twist...") agar retensi tidak drop.');
  if (avgSceneSec > 10) tips.push('Durasi rata-rata per scene >10 detik — idealnya 4–8 detik per potong visual agar penonton betah.');
  if (clichesFlagged.length > 0) tips.push(`Terdeteksi klise AI (${clichesFlagged.map(c => c.phrase).join(', ')}) — bersihkan agar lolos aturan Authentic Content YouTube.`);
  if (flagged.length > 0) tips.push(`Terdeteksi kata berisiko AdSense: ${flagged.map(f => f.word).join(', ')} — klik Auto-Amankan!`);
  if (tips.length === 0) tips.push('Narasi tajam, bebas klise AI, aman aturan AdSense Green-Icon, & siap bersaing di pasar Tier-1!');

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

// --- YPP 2026 & TikTok Anti-Rejection Monetization Compliance Audit ---
export function auditMonetizationCompliance(project) {
  const scenes = project.scenes || [];
  const title = (project.seo?.selectedTitle || project.topic || '').trim();
  const desc = (project.seo?.description || '').trim();
  const fullNarration = scenes.map(s => s.narration || '').join(' ');
  const combinedText = `${title} ${desc} ${fullNarration}`;

  const flaggedWords = DEMONETIZATION_RISKS.filter(item => testRuleSafe(item.safeRegex, combinedText));
  const flaggedCliches = AI_SLOP_CLICHES.filter(item => testRuleSafe(item.regex, combinedText));
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;
  const hasShield = project.monetizationShield !== false;
  const hasBrand = !!(project.channelHandle && project.channelHandle.trim().length >= 2);
  const hasVisualTransform = (project.colorGrade && project.colorGrade !== 'none') && project.filmGrain !== false;
  const hasCommentary = wordCount >= 45 && scenes.length >= 4;
  const isCopyrightSafeAudio = !project.customBgmUrl;
  const isTitleClean = title.length >= 15 && title.length <= 95 && title !== title.toUpperCase();

  const checks = [
    {
      name: 'Anti-Reused Content (Transformative Visual Filter)',
      pass: hasShield && hasVisualTransform,
      detail: hasShield && hasVisualTransform
        ? 'LUT + Film Grain + Dynamic Framing + Watermark aktif (aman dari filter reused footage)'
        : 'Aktifkan Filter Anti-Tolak Monetisasi & Color LUT agar tidak dianggap konten ulang',
      weight: 20,
    },
    {
      name: 'AdSense Green-Icon Policy (Bebas Pelanggaran & Klaim Terlarang)',
      pass: flaggedWords.length === 0,
      detail: flaggedWords.length === 0
        ? 'Lolos 30+ aturan kebijakan AdSense (kekerasan, klaim finansial/medis, clickbait palsu)'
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

// 1-Click Auto-Sanitizer (Cleans ALL Policy Triggers + Robotic AI Clichés + Enforces Visual Shield)
export function sanitizeProjectForMonetization(project) {
  let fixesCount = 0;

  const cleanText = (str) => {
    if (!str) return str;
    let out = str;
    for (const rule of DEMONETIZATION_RISKS) {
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
