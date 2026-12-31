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
      title: "Night Thoughts & Midnight Diaries | Nocturne",
      description: "Explore raw midnight thoughts and shared night diaries from night owls around the world on Nocturne.",
      keywords: "night thoughts, midnight diaries, insomniac thoughts, late night journaling, nocturne",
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
      title: "Resonance — 1:1 Mood-Matched Late-Night Chat | Nocturne",
      description: "Connect one-on-one with someone sharing your exact late-night mood in a calm, anonymous conversation chamber on Nocturne.",
      keywords: "1:1 anonymous chat, mood matching chat, late night chat, resonance, talk to a stranger at night, nocturne",
      changefreq: "daily",
      priority: 0.9,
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
      title: "Midnight Café — Ambient Virtual Hangout | Nocturne",
      description: "Relax inside a quiet virtual midnight café with ambient sounds and slow late-night table conversations on Nocturne.",
      keywords: "midnight cafe, virtual cafe hangout, ambient study room, late night cafe, nocturne",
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
      title: "Starlit Speaker — Anonymous Voice Practice & Rooms | Nocturne",
      description: "Speak your thoughts aloud with timed prompts, live waveform feedback, and anonymous voice sessions on Nocturne.",
      keywords: "anonymous voice rooms, speaking practice, late night audio room, storytelling prompts, nocturne",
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
      title: "Moon Messenger — Anonymous Midnight Chat Pairing | Nocturne",
      description: "Pair anonymously with a fellow night owl for a real-time late-night conversation through Moon Messenger on Nocturne.",
      keywords: "moon messenger, anonymous pairing chat, random late night chat, midnight messenger, nocturne",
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
      title: "Sanctuary — Private Nighttime Vault & Journal | Nocturne",
      description: "Keep your private diaries, reflections, and midnight thoughts safe in your personal Nocturne Sanctuary.",
      keywords: "private journal app, nighttime sanctuary, personal vault, anonymous diary, nocturne",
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
      title: "Book-to-Practice — Guided Reflection & Wellbeing Exercises | Nocturne",
      description: "Apply lessons from great books with short guided exercises covering money clarity, mindfulness, and personal wellbeing.",
      keywords: "book to practice, guided reflection exercises, wellbeing practice, money mindset exercises, nocturne",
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
      title: "Nightly Reflection — Guided End-of-Day Journal Prompts | Nocturne",
      description: "Wind down with calm nightly reflection prompts designed to clear your head before sleep on Nocturne.",
      keywords: "nightly reflection, evening journal prompts, end of day reflection, bedtime journaling, nocturne",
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
      title: "Digital Journals — Distraction-Free Dark Mode Journaling | Nocturne",
      description: "Write long-form reflections in a calm, dark-mode digital journal built specifically for night-time thinkers.",
      keywords: "digital journal, dark mode journal, late night writing app, online diary, nocturne",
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
      title: "Mind Maze — Late-Night Philosophy & Puzzles | Nocturne",
      description: "Explore deep philosophical prompts, brain teasers, and midnight debates with curious minds on Nocturne.",
      keywords: "mind maze, late night philosophy, riddles, deep questions, puzzles, nocturne",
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
      title: "Soothing Night — Ambient Sleep & Focus Music | Nocturne",
      description: "Listen to calming ambient soundscapes, lofi beats, nature rain, and sleep music curated for late-night focus and rest.",
      keywords: "ambient sleep music, lofi night music, soothing sounds, rain sounds for sleep, late night playlists, nocturne",
      changefreq: "weekly",
      priority: 0.9,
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
      title: "Nightcap Studio — Binaural Beats & Night Affirmations | Nocturne",
      description: "Create soothing bedtime audio sessions combining binaural beats and personalized affirmations in Nightcap Studio.",
      keywords: "binaural beats, night affirmations, sleep audio studio, bedtime meditation, nocturne",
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
      title: "Mindful Spaces — Quiet Breathing & Calm Rooms | Nocturne",
      description: "Reset your mind after dark with calm breathing spaces and grounding exercises on Nocturne.",
      keywords: "mindful spaces, night anxiety relief, breathing exercise, calm room, nocturne",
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
      title: "Nocturne Library — 70,000+ Free Books for Night Reading",
      description: "Browse and read over 70,000 free classic books in a distraction-free dark-mode reader designed for late-night reading.",
      keywords: "free ebooks, classic books online, dark mode reader, night reading library, nocturne library",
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
      title: "Story Vault — Immersive Late-Night Reading Cards | Nocturne",
      description: "Capture book pages and turn meaningful passages into serene, distraction-free reading cards on Nocturne.",
      keywords: "story vault, book passage scanner, reading cards, immersive reading, nocturne",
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
      title: "Read Alone — Minimalist Night Reading Nook | Nocturne",
      description: "Enjoy uninterrupted, distraction-free reading after dark in Nocturne's Read Alone sanctuary.",
      keywords: "read alone, quiet reading app, minimalist ebook reader, night reading, nocturne",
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
      title: "Read Tonight — Curated Late-Night Reading Picks | Nocturne",
      description: "Discover calm, atmospheric stories and books curated for reading tonight on Nocturne.",
      keywords: "read tonight, bedtime reading picks, late night books, nocturne",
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
