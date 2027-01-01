/**
 * Shared Services & Entry Points Catalog
 * Single source of truth for:
 * - Client navigation hubs (/explore, Home, Header launcher, Settings start screen)
 * - Build-time per-route SEO HTML shell generation (scripts/generate-seo.ts)
 * - Sitemap generation (server/routes/sitemap.routes.ts)
 */

export type ServicePillarId = "express" | "connect" | "reflect" | "unwind" | "read";
export type ServiceStatus = "live" | "beta" | "coming_soon";

export interface ServicePillar {
  id: ServicePillarId;
  title: string;
  tagline: string;
  accent: string;
  accentRgb: string;
  intentLabel: string;
}

export interface ServiceDefinition {
  id: string;
  slug: string;
  pillar: ServicePillarId;
  title: string;
  appName?: string;
  tagline: string;
  description: string;
  emoji: string;
  accent: string;
  accentRgb: string;
  status: ServiceStatus;
  featuredOnHome?: boolean;
  featuredInShortcuts?: boolean;
  shortcutName?: string;
  seo: {
    title: string;
    description: string;
    keywords: string;
    changefreq: "daily" | "weekly" | "monthly";
    priority: number;
    schemaType?: "WebPage" | "WebApplication";
  };
}

export interface StaticSeoRoute {
  path: string;
  title: string;
  description: string;
  keywords: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: number;
}

export const SITE_BASE_URL = "https://nocturnesocial.in";

export const SERVICE_PILLARS: ServicePillar[] = [
  {
    id: "express",
    title: "Express & Share",
    tagline: "Anonymous late-night whispers and honest thoughts",
    accent: "#818cf8",
    accentRgb: "129,140,248",
    intentLabel: "I want to vent or share",
  },
  {
    id: "connect",
    title: "Connect Live",
    tagline: "Intimate 1:1 matches, circles, cafés, and voice rooms",
    accent: "#a78bfa",
    accentRgb: "167,139,250",
    intentLabel: "I want company tonight",
  },
  {
    id: "reflect",
    title: "Reflect & Grow",
    tagline: "Private sanctuary, Book-to-Practice, prompts, and puzzles",
    accent: "#34d399",
    accentRgb: "52,211,153",
    intentLabel: "I want to reflect or grow",
  },
  {
    id: "unwind",
    title: "Sound & Unwind",
    tagline: "Ambient audio, binaural affirmations, and quiet spaces",
    accent: "#c084fc",
    accentRgb: "192,132,252",
    intentLabel: "I want to calm down",
  },
  {
    id: "read",
    title: "Read",
    tagline: "Free classic library and immersive late-night reading",
    accent: "#f59e0b",
    accentRgb: "245,158,11",
    intentLabel: "I want something to read",
  },
];

export const SERVICES_CATALOG: ServiceDefinition[] = [
  // ── Express & Share ────────────────────────────────────────────────────────
  {
    id: "feed",
    slug: "/feed",
    pillar: "express",
    title: "Whispers Feed",
    appName: "Whispers",
    tagline: "Anonymous micro-posts",
    description: "Read and share fleeting, anonymous late-night thoughts that fade gently over time.",
    emoji: "💭",
    accent: "#818cf8",
    accentRgb: "129,140,248",
    status: "live",
    featuredOnHome: true,
    featuredInShortcuts: true,
    shortcutName: "Whispers",
    seo: {
      title: "Whispers – Anonymous Thoughts & Late-Night Venting | Nocturne",
      description: "Share anonymous late-night thoughts, vent freely, and read ephemeral confessions from people awake right now. Part of the Nocturne night ecosystem.",
      keywords: "anonymous thoughts, late-night venting, ephemeral confessions, anonymous whispers, 3am thoughts, nocturne",
      changefreq: "daily",
      priority: 0.9,
      schemaType: "WebApplication",
    },
  },
  {
    id: "night-thoughts",
    slug: "/night-thoughts",
    pillar: "express",
    title: "Night Thoughts",
    tagline: "Raw scroll-feed stream",
    description: "Unfiltered midnight stream for thoughts, diaries, and quiet confessions after dark.",
    emoji: "🌌",
    accent: "#fb7185",
    accentRgb: "251,113,133",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "3 AM Thoughts & Anonymous Late-Night Diaries | Nocturne",
      description: "Read and write unfiltered 3 AM thoughts, late-night confessions, and anonymous midnight diaries from people awake when the world is asleep.",
      keywords: "3am thoughts, late night thoughts, cant sleep thoughts, midnight diaries, anonymous confessions, nocturne",
      changefreq: "daily",
      priority: 0.8,
    },
  },

  // ── Connect Live ───────────────────────────────────────────────────────────
  {
    id: "resonance",
    slug: "/resonance",
    pillar: "connect",
    title: "Resonance",
    appName: "Resonance",
    tagline: "1:1 live mood match",
    description: "Match privately with someone feeling the same late-night mood for an honest 1:1 chat.",
    emoji: "📡",
    accent: "#60a5fa",
    accentRgb: "96,165,250",
    status: "live",
    featuredOnHome: true,
    featuredInShortcuts: true,
    shortcutName: "Resonance",
    seo: {
      title: "Talk to Someone Anonymously at Night – 1:1 Mood Chat | Nocturne",
      description: "Feeling lonely or awake late? Match one-on-one with someone sharing your exact mood for a calm, anonymous late-night chat—no sign-up clutter, no algorithms.",
      keywords: "talk to someone at night, anonymous 1 on 1 chat, talk to a stranger anonymously, lonely at night chat, late night chat, resonance, nocturne",
      changefreq: "daily",
      priority: 0.9,
      schemaType: "WebApplication",
    },
  },
  {
    id: "night-circles",
    slug: "/night-circles",
    pillar: "connect",
    title: "Night Circles",
    appName: "Night Rooms",
    tagline: "Anonymous group chats",
    description: "Small, themed late-night group conversations built for warmth rather than noise.",
    emoji: "🌙",
    accent: "#a78bfa",
    accentRgb: "167,139,250",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "Night Rooms – Anonymous Late-Night Chat & Talk | Nocturne",
      description: "Join small, anonymous late-night chat rooms to talk with people awake right now. No algorithms, no clutter—just real midnight conversations.",
      keywords: "anonymous late-night chat, night rooms, anonymous group chat, midnight conversations, talk at night, nocturne",
      changefreq: "weekly",
      priority: 0.8,
      schemaType: "WebApplication",
    },
  },
  {
    id: "midnight-cafe",
    slug: "/midnight-cafe",
    pillar: "connect",
    title: "Midnight Café",
    tagline: "Ambient visual hangout",
    description: "Pull up a chair at a quiet virtual café table with warm ambience and slow conversation.",
    emoji: "☕",
    accent: "#fb923c",
    accentRgb: "251,146,60",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "Virtual Late-Night Café – Chill Hangout & Ambient Chat | Nocturne",
      description: "Sit in a cozy virtual late-night café with warm ambient soundscapes, quiet focus energy, and slow conversations with fellow night owls.",
      keywords: "virtual cafe, late night hangout, study cafe ambience, cozy virtual cafe, chill online hangout, midnight cafe, nocturne",
      changefreq: "weekly",
      priority: 0.8,
    },
  },
  {
    id: "starlit-speaker",
    slug: "/starlit-speaker",
    pillar: "connect",
    title: "Starlit Speaker",
    tagline: "Anonymous voice rooms",
    description: "Practice speaking aloud, tell midnight stories, or pitch ideas in a low-pressure room.",
    emoji: "🎤",
    accent: "#34d399",
    accentRgb: "52,211,153",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "Practice Speaking Aloud – Anonymous Voice Prompts | Nocturne",
      description: "Build speaking confidence privately with timed impromptu prompts, storytelling challenges, and live waveform feedback in a calm late-night space.",
      keywords: "practice speaking aloud, impromptu speaking prompts, anonymous voice room, storytelling practice, public speaking practice, starlit speaker, nocturne",
      changefreq: "weekly",
      priority: 0.8,
    },
  },
  {
    id: "moon-messenger",
    slug: "/moon-messenger",
    pillar: "connect",
    title: "Moon Messenger",
    tagline: "Random midnight pairing",
    description: "Get paired anonymously in real time for a quiet one-off late-night conversation.",
    emoji: "💌",
    accent: "#818cf8",
    accentRgb: "129,140,248",
    status: "live",
    seo: {
      title: "Random Anonymous Chat at Night – Real-Time Pairing | Nocturne",
      description: "Start a quiet, anonymous 1:1 text chat with another night owl awake right now. Simple real-time pairing with zero profiles or pressure.",
      keywords: "random anonymous chat, chat with strangers at night, anonymous text chat, late night messaging, moon messenger, nocturne",
      changefreq: "weekly",
      priority: 0.7,
    },
  },
  {
    id: "night-conversations",
    slug: "/night-conversations",
    pillar: "connect",
    title: "Night Conversations",
    tagline: "Threaded midnight talks",
    description: "Community discussion threads for night-shift workers, dreamers, and insomniacs.",
    emoji: "💬",
    accent: "#94a3b8",
    accentRgb: "148,163,184",
    status: "beta",
    seo: {
      title: "Night Conversations & Insomniac Discussions | Nocturne",
      description: "Connect with fellow insomniacs, deep thinkers, and nocturnal wanderers worldwide in honest midnight conversations.",
      keywords: "night conversations, insomniac chat, midnight discussions, late night connection, nocturne",
      changefreq: "weekly",
      priority: 0.6,
    },
  },

  // ── Reflect & Grow ─────────────────────────────────────────────────────────
  {
    id: "sanctuary",
    slug: "/sanctuary",
    pillar: "reflect",
    title: "Sanctuary",
    tagline: "Personal private vault",
    description: "Your quiet, private space for diaries, saved whispers, and midnight self-reflection.",
    emoji: "🔒",
    accent: "#a78bfa",
    accentRgb: "167,139,250",
    status: "live",
    featuredOnHome: true,
    featuredInShortcuts: true,
    shortcutName: "Sanctuary",
    seo: {
      title: "Private Online Journal & Night Diary Vault | Nocturne",
      description: "Keep your private thoughts, personal reflections, and late-night diary entries safe in a calm, dark-mode personal vault designed for nighttime privacy.",
      keywords: "private online journal, dark mode diary, private night journal, personal thought vault, safe place to write feelings, sanctuary, nocturne",
      changefreq: "daily",
      priority: 0.8,
    },
  },
  {
    id: "practice",
    slug: "/practice",
    pillar: "reflect",
    title: "Book-to-Practice",
    tagline: "Guided exercises from books",
    description: "Turn ideas from timeless books into short, practical Money & Wellbeing exercises.",
    emoji: "🧩",
    accent: "#34d399",
    accentRgb: "52,211,153",
    status: "live",
    featuredOnHome: true,
    featuredInShortcuts: true,
    shortcutName: "Practice",
    seo: {
      title: "Guided Book Exercises – Money & Wellbeing Practice | Nocturne",
      description: "Turn lessons from great books into short, practical daily exercises for mental wellbeing, emotional clarity, and better money habits.",
      keywords: "book exercises, apply what you read, guided wellbeing exercises, money mindset reflection, self improvement practice, book to practice, nocturne",
      changefreq: "weekly",
      priority: 0.9,
    },
  },
  {
    id: "nightly-reflection",
    slug: "/nightly-reflection",
    pillar: "reflect",
    title: "Nightly Reflection",
    tagline: "End-of-day prompts",
    description: "Close out the day with gentle, structured reflection prompts before sleep.",
    emoji: "🌠",
    accent: "#c084fc",
    accentRgb: "192,132,252",
    status: "live",
    seo: {
      title: "Nightly Journal Prompts – End-of-Day Reflection Before Sleep | Nocturne",
      description: "Clear a racing mind before bed with calm, guided evening reflection prompts built to help you unwind and sleep easier.",
      keywords: "evening journal prompts, bedtime journaling, end of day reflection, clear mind before sleep, nightly reflection, nocturne",
      changefreq: "weekly",
      priority: 0.8,
    },
  },
  {
    id: "digital-journals",
    slug: "/digital-journals",
    pillar: "reflect",
    title: "Digital Journals",
    tagline: "Long-form quiet writing",
    description: "Write freely in a distraction-free dark journal designed for late-night clarity.",
    emoji: "📓",
    accent: "#fbbf24",
    accentRgb: "251,191,36",
    status: "live",
    seo: {
      title: "Distraction-Free Dark Mode Journal for Late-Night Writing | Nocturne",
      description: "Write long-form thoughts, feelings, and essays in a minimalist dark-mode online journal made for late-night clarity.",
      keywords: "dark mode journal, online diary free, distraction free writing, late night journal, digital journals, nocturne",
      changefreq: "weekly",
      priority: 0.7,
    },
  },
  {
    id: "mind-maze",
    slug: "/mind-maze",
    pillar: "reflect",
    title: "Mind Maze",
    tagline: "Philosophy & puzzles",
    description: "Late-night philosophical questions, riddles, and collaborative curiosity threads.",
    emoji: "🧠",
    accent: "#fbbf24",
    accentRgb: "251,191,36",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "Deep Questions to Think About at Night – Philosophy & Riddles | Nocturne",
      description: "Can't sleep? Explore deep philosophical questions, late-night riddles, and mind-bending prompts with curious people awake after dark.",
      keywords: "deep questions at night, late night philosophy, thought provoking questions, riddles and puzzles, overthinking at night, mind maze, nocturne",
      changefreq: "weekly",
      priority: 0.8,
    },
  },

  // ── Sound & Unwind ─────────────────────────────────────────────────────────
  {
    id: "music-mood",
    slug: "/music-mood",
    pillar: "unwind",
    title: "Soothing Night",
    appName: "Soothing Night",
    tagline: "Ambient music & sounds",
    description: "Curated lofi, sleep soundscapes, rain ambience, and focus audio for the night.",
    emoji: "🎵",
    accent: "#818cf8",
    accentRgb: "129,140,248",
    status: "live",
    featuredOnHome: true,
    featuredInShortcuts: true,
    shortcutName: "Music",
    seo: {
      title: "Ambient Sleep Music, Rain Sounds & Late-Night Lofi | Nocturne",
      description: "Stream calming ambient sleep music, lofi beats, gentle rain sounds, and deep focus soundscapes designed to help you relax and fall asleep.",
      keywords: "ambient sleep music, rain sounds for sleep, relaxing music at night, lofi beats sleep, calm focus music, soothing night, nocturne",
      changefreq: "weekly",
      priority: 0.9,
      schemaType: "WebApplication",
    },
  },
  {
    id: "nightcap-studio",
    slug: "/nightcap-studio",
    pillar: "unwind",
    title: "Nightcap Studio",
    tagline: "AI affirmation · binaural beats",
    description: "Blend calming binaural frequencies with personalized affirmations for restful sleep.",
    emoji: "🎛️",
    accent: "#c084fc",
    accentRgb: "192,132,252",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "Binaural Beats for Sleep & Bedtime Affirmations | Nocturne",
      description: "Mix calming binaural beats with gentle bedtime affirmations to quiet overthinking and drift into restful sleep.",
      keywords: "binaural beats for sleep, bedtime affirmations, sleep audio mixer, calm anxiety before bed, nightcap studio, nocturne",
      changefreq: "weekly",
      priority: 0.8,
    },
  },
  {
    id: "mindful-spaces",
    slug: "/mindful-spaces",
    pillar: "unwind",
    title: "Mindful Spaces",
    tagline: "Breathing & calm rooms",
    description: "Step into quiet guided environments to slow down anxious midnight thoughts.",
    emoji: "🌿",
    accent: "#34d399",
    accentRgb: "52,211,153",
    status: "live",
    seo: {
      title: "Night Anxiety Relief – Calm Breathing & Quiet Spaces | Nocturne",
      description: "Slow down anxious late-night thoughts with simple guided breathing exercises and quiet, distraction-free calm rooms.",
      keywords: "night anxiety relief, breathing exercise before sleep, calm down at night, cant sleep anxiety, mindful spaces, nocturne",
      changefreq: "weekly",
      priority: 0.7,
    },
  },

  // ── Read ───────────────────────────────────────────────────────────────────
  {
    id: "library",
    slug: "/library",
    pillar: "read",
    title: "Library",
    tagline: "70,000+ free books",
    description: "Discover and read timeless public-domain books inside a calm night-mode reader.",
    emoji: "📚",
    accent: "#6ee7b7",
    accentRgb: "110,231,183",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "70,000+ Free Classic Books – Dark Mode Online Library | Nocturne",
      description: "Discover and read over 70,000 free classic ebooks online in a comfortable dark-mode reader designed for easy late-night reading.",
      keywords: "free classic books online, free ebooks dark mode, read books at night, public domain library, nocturne library",
      changefreq: "weekly",
      priority: 0.8,
    },
  },
  {
    id: "read-card",
    slug: "/read-card",
    pillar: "read",
    title: "Story Vault",
    tagline: "Immersive reading space",
    description: "Scan, upload, or collect meaningful passages into a serene late-night reading card.",
    emoji: "📖",
    accent: "#f59e0b",
    accentRgb: "245,158,11",
    status: "live",
    featuredOnHome: true,
    seo: {
      title: "Save & Read Book Passages in Dark Mode – Story Vault | Nocturne",
      description: "Paste text, upload PDFs, or save favorite book passages to read comfortably inside a calm, distraction-free night reader.",
      keywords: "read pdf in dark mode, save book passages, late night reading app, distraction free reader, story vault, nocturne",
      changefreq: "weekly",
      priority: 0.7,
    },
  },
  {
    id: "read-alone",
    slug: "/read-alone",
    pillar: "read",
    title: "Read Alone",
    tagline: "Quiet solo reading",
    description: "Open a serene, minimalist reading nook built strictly for quiet solo reading.",
    emoji: "🕯️",
    accent: "#fbbf24",
    accentRgb: "251,191,36",
    status: "live",
    seo: {
      title: "Quiet Solo Reading Nook – Distraction-Free Reader | Nocturne",
      description: "Unwind with uninterrupted, minimalist dark-mode reading designed specifically for quiet nights alone.",
      keywords: "quiet reading app, minimalist ebook reader, read alone at night, bedtime reading, nocturne",
      changefreq: "weekly",
      priority: 0.7,
    },
  },
  {
    id: "read-tonight",
    slug: "/read-tonight",
    pillar: "read",
    title: "Read Tonight",
    tagline: "Curated evening picks",
    description: "Short, atmospheric recommendations curated for winding down before sleep.",
    emoji: "🌙",
    accent: "#f59e0b",
    accentRgb: "245,158,11",
    status: "live",
    seo: {
      title: "What to Read Before Bed – Late-Night Book Picks | Nocturne",
      description: "Find calm, atmospheric books and short reads curated to help you unwind before sleep tonight.",
      keywords: "what to read before bed, bedtime reading recommendations, calming books to read at night, read tonight, nocturne",
      changefreq: "weekly",
      priority: 0.7,
    },
  },
];

export const STATIC_SEO_ROUTES: StaticSeoRoute[] = [
  {
    path: "/explore",
    title: "Explore Nocturne — All Late-Night Services & Doors",
    description: "Choose your door into Nocturne: anonymous whispers, 1:1 mood matching, guided Book-to-Practice exercises, ambient sleep music, private journaling, and 70,000+ free books.",
    keywords: "explore nocturne, nocturne services, night social platform features, anonymous chat, sleep music, free books",
    changefreq: "weekly",
    priority: 0.9,
  },
  {
    path: "/about",
    title: "About Nocturne — The Night-Time Social Platform",
    description: "Learn why we built Nocturne: a calm, anonymous digital sanctuary for night owls, thinkers, and quiet souls after dark.",
    keywords: "about nocturne, night social platform mission, anonymous community",
    changefreq: "monthly",
    priority: 0.6,
  },
  {
    path: "/guidelines",
    title: "Community Guidelines | Nocturne",
    description: "Our shared principles for keeping Nocturne safe, anonymous, kind, and calm for everyone awake after dark.",
    keywords: "nocturne guidelines, community rules, anonymous safety",
    changefreq: "monthly",
    priority: 0.5,
  },
  {
    path: "/help",
    title: "Help Center | Nocturne",
    description: "Answers to common questions about privacy, anonymous posting, audio rooms, and navigating Nocturne.",
    keywords: "nocturne help, faq, support",
    changefreq: "monthly",
    priority: 0.5,
  },
  {
    path: "/privacy",
    title: "Privacy Policy | Nocturne",
    description: "How Nocturne protects your anonymity, personal preferences, and private sanctuary data.",
    keywords: "nocturne privacy policy, data protection, anonymity",
    changefreq: "monthly",
    priority: 0.4,
  },
  {
    path: "/terms",
    title: "Terms of Service | Nocturne",
    description: "Terms governing use of Nocturne's anonymous late-night platform and services.",
    keywords: "nocturne terms of service, legal",
    changefreq: "monthly",
    priority: 0.4,
  },
  {
    path: "/contact",
    title: "Contact Nocturne",
    description: "Reach the Nocturne team for feedback, safety reports, or partnership inquiries.",
    keywords: "contact nocturne, support email, feedback",
    changefreq: "monthly",
    priority: 0.5,
  },
];

export const LIVE_SERVICES = SERVICES_CATALOG.filter((s) => s.status === "live");

export function getServicesByPillar(pillar: ServicePillarId, includeBeta = false): ServiceDefinition[] {
  return SERVICES_CATALOG.filter(
    (s) => s.pillar === pillar && (includeBeta ? s.status !== "coming_soon" : s.status === "live")
  );
}
