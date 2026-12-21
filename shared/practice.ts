import { z } from "zod";

export type PracticeDomain = "money" | "wellbeing";
export type PracticeExerciseType =
  | "belief-reframe"
  | "manifestation-script"
  | "energy-audit"
  | "guided-reflection"
  | "identity-cue"
  | "control-map";

export interface PracticeStep {
  id: string;
  label: string;
  prompt: string;
  placeholder: string;
  helperText?: string;
}

export interface PracticeExercise {
  id: string;
  bookId: string;
  title: string;
  type: PracticeExerciseType;
  typeLabel: string;
  durationMinutes: number;
  summary: string;
  coreIdea: string;
  bookContext?: string;
  whatToAimFor?: string;
  intention: string;
  steps: PracticeStep[];
}

export interface PracticeBook {
  id: string;
  title: string;
  author: string;
  domain: PracticeDomain;
  tagline: string;
  corePrinciple: string;
  accent: string;
  exercises: PracticeExercise[];
}

export interface PracticeStepAnswer {
  stepId: string;
  label: string;
  prompt: string;
  answer: string;
}

export interface PracticeInterpretation {
  interpretation: string;
  bookLens: string;
  patterns: string[];
  followUpQuestions: string[];
  reflectionPrompt: string;
  source: "gemini" | "local-lens";
}

export interface SavedPracticeSession {
  id: string;
  createdAt: string;
  domain: PracticeDomain | "custom";
  bookTitle: string;
  bookAuthor: string;
  bookPrinciple: string;
  exerciseTitle: string;
  exerciseTypeLabel: string;
  answers: PracticeStepAnswer[];
  interpretation: PracticeInterpretation;
  selectedFollowUp?: string;
  expressNote: string;
  mood: string;
  savedToSanctuary: boolean;
}

export const practiceStepAnswerSchema = z.object({
  stepId: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  prompt: z.string().trim().min(1).max(600),
  answer: z.string().trim().min(1, "Please write a brief response.").max(2000),
});

export const interpretPracticeSchema = z.object({
  bookId: z.string().trim().max(80).optional(),
  exerciseId: z.string().trim().max(80).optional(),
  domain: z.enum(["money", "wellbeing", "custom"]),
  bookTitle: z.string().trim().min(1, "Book title is required.").max(160),
  bookAuthor: z.string().trim().max(120).optional().default(""),
  bookPrinciple: z.string().trim().min(1, "Core principle is required.").max(800),
  exerciseTitle: z.string().trim().min(1, "Exercise title is required.").max(160),
  exerciseIntention: z.string().trim().max(600).optional().default(""),
  bookContext: z.string().trim().max(1000).optional(),
  answers: z
    .array(practiceStepAnswerSchema)
    .min(1, "Please answer at least one exercise step.")
    .max(6),
});

export type InterpretPracticeInput = z.infer<typeof interpretPracticeSchema>;

export const PRACTICE_CATALOG: PracticeBook[] = [
  // ─── MONEY ─────────────────────────────────────────────────────────────────
  {
    id: "psychology-of-money",
    title: "The Psychology of Money",
    author: "Morgan Housel",
    domain: "money",
    tagline: "Wealth is what you don't see; peace comes from defining enough.",
    corePrinciple:
      "Financial decisions are driven more by personal history, fear, and ego than spreadsheets. Real wealth is autonomy and having a clear definition of 'enough' so you stop moving the goalposts.",
    accent: "emerald",
    exercises: [
      {
        id: "pom-defining-enough",
        bookId: "psychology-of-money",
        title: "Defining Your Enough",
        type: "guided-reflection",
        typeLabel: "Reflection",
        durationMinutes: 5,
        summary: "Separate real security from lifestyle comparison by naming your personal 'enough' line.",
        coreIdea: "The hardest financial skill is getting the goalpost to stop moving.",
        bookContext:
          "Morgan Housel argues that most financial regret starts when social comparison quietly moves your target. True wealth isn't visible spending—it's the freedom and margin you keep unspent, which only happens once you consciously define what 'enough' looks like for your life.",
        whatToAimFor: "Describe real calm and autonomy in concrete terms, not an arbitrary income number.",
        intention: "Help the user notice where comparison creates scarcity and define a grounded target of calm sufficiency.",
        steps: [
          {
            id: "goalpost",
            label: "The Moving Goalpost",
            prompt: "What financial milestone did you once think would make you feel safe or satisfied, and how did you feel once you got close to it (or imagined it)?",
            helperText: "From the book: spot where expectations rose faster than peace of mind.",
            placeholder: "e.g., I thought earning a steady salary would stop the worry, but then I started comparing...",
          },
          {
            id: "enough-line",
            label: "Quiet Enough",
            prompt: "If no one else could see your bank account, home, or lifestyle, what would 'enough' actually look like for a peaceful week?",
            helperText: "From the book: strip away status signals to find genuine security.",
            placeholder: "Describe the actual mornings, bills covered, margin, and freedom you need...",
          },
          {
            id: "invisible-wealth",
            label: "One Invisible Asset",
            prompt: "What form of unspent freedom (time, calm, low fixed costs, skills) do you already hold or want to protect this month?",
            helperText: "From the book: real wealth is what you keep—time, options, and calm.",
            placeholder: "e.g., Keeping my weekends free from side-hustle panic...",
          },
        ],
      },
    ],
  },
  {
    id: "your-money-or-your-life",
    title: "Your Money or Your Life",
    author: "Vicki Robin & Joe Dominguez",
    domain: "money",
    tagline: "Money is something you trade your finite life energy to receive.",
    corePrinciple:
      "Every purchase costs hours of your actual life, not just currency. Aligning spending with fulfillment turns budgeting into conscious living instead of restriction.",
    accent: "emerald",
    exercises: [
      {
        id: "ymoyl-life-energy",
        bookId: "your-money-or-your-life",
        title: "Life Energy Audit",
        type: "energy-audit",
        typeLabel: "Energy Audit",
        durationMinutes: 6,
        summary: "Evaluate a recent purchase or commitment by whether it truly repaid the life hours it cost.",
        coreIdea: "Spend based on fulfillment received per hour of life energy traded.",
        bookContext:
          "Vicki Robin and Joe Dominguez reframe money as 'life energy'—the finite hours of your actual life you trade to earn it. When you measure purchases by lasting fulfillment instead of price tags alone, spending becomes an act of self-respect rather than restriction.",
        whatToAimFor: "Pick one real, recent expense—skip judging yourself and just measure the trade honestly.",
        intention: "Surface emotional spending versus values-aligned spending without guilt or shame.",
        steps: [
          {
            id: "trade",
            label: "The Recent Trade",
            prompt: "Name one recent expense or financial commitment you have mixed feelings about. Roughly how many hours of work did it represent?",
            helperText: "From the book: convert currency back into finite hours of your life.",
            placeholder: "e.g., A subscription bundle or weekend impulse spend that took about 6 hours of work...",
          },
          {
            id: "fulfillment",
            label: "Fulfillment Check",
            prompt: "On reflection, did that spend give you lasting relief, joy, or growth—or only a brief escape? What emotion were you trying to soothe or amplify?",
            helperText: "From the book: compare lasting fulfillment against the hours traded.",
            placeholder: "Be honest about what you hoped it would change in how you felt...",
          },
          {
            id: "realign",
            label: "A Kinder Trade",
            prompt: "What is one low-cost or intentional way to get that same fulfillment over the next 7 days?",
            helperText: "From the book: keep the real need, just trade less life energy for it.",
            placeholder: "e.g., Planning an intentional dinner with a friend instead of late-night delivery...",
          },
        ],
      },
    ],
  },
  {
    id: "badass-at-making-money",
    title: "You Are a Badass at Making Money",
    author: "Jen Sincero",
    domain: "money",
    tagline: "Your relationship with money is a set of practiced stories you can rewrite.",
    corePrinciple:
      "Inherited scarcity scripts quietly dictate what we ask for, charge, or allow ourselves to keep. Naming the story clearly lets you replace it with a believable, action-backed belief.",
    accent: "amber",
    exercises: [
      {
        id: "bam-belief-reframe",
        bookId: "badass-at-making-money",
        title: "Money Script Reframe",
        type: "belief-reframe",
        typeLabel: "Belief Reframe",
        durationMinutes: 5,
        summary: "Catch an inherited money belief, test its evidence, and rewrite it into a grounded statement.",
        coreIdea: "You can't build a different financial reality on an unexamined inherited script.",
        bookContext:
          "Jen Sincero highlights that most of us run unspoken childhood scripts about money—who deserves it, whether it's safe, and what earning says about us. Bringing one blunt sentence into the open lets you question its truth and swap it for a believable new belief.",
        whatToAimFor: "Choose a blunt, realistic rewrite your brain actually believes—not forced affirmation hype.",
        intention: "Shift the user from vague self-criticism or magical thinking to a clear, believable new money script paired with one action.",
        steps: [
          {
            id: "old-script",
            label: "The Old Script",
            prompt: "Write down one blunt sentence you absorbed growing up about money, earning, or people who have wealth.",
            helperText: "From the book: surface the hidden rule you rarely say out loud.",
            placeholder: "e.g., 'Making good money means selling out' or 'I'm just bad with numbers'...",
          },
          {
            id: "cost-and-evidence",
            label: "Cost & Evidence",
            prompt: "How has holding that belief quietly cost you opportunities or peace? Name one piece of evidence that proves it isn't universally true.",
            helperText: "From the book: separate inherited habit from actual facts.",
            placeholder: "Notice where the script exaggerates or keeps you small...",
          },
          {
            id: "new-script",
            label: "Grounded New Script",
            prompt: "Rewrite the belief into one honest sentence you can actually believe today—not hype, just a truer door to walk through.",
            helperText: "From the book: replace scarcity scripts with credible, usable beliefs.",
            placeholder: "e.g., 'I am learning to build income calmly by solving real problems'...",
          },
        ],
      },
    ],
  },
  {
    id: "i-will-teach-you-to-be-rich",
    title: "I Will Teach You to Be Rich",
    author: "Ramit Sethi",
    domain: "money",
    tagline: "Spend extravagantly on the things you love, and cut costs mercilessly on the things you don't.",
    corePrinciple:
      "Guilt-free spending comes from automating the essentials and choosing a specific 'Rich Life' dial to turn up—instead of shrinking every joy equally.",
    accent: "emerald",
    exercises: [
      {
        id: "iwtytbr-rich-life",
        bookId: "i-will-teach-you-to-be-rich",
        title: "Your Rich Life Dial",
        type: "manifestation-script",
        typeLabel: "Vision Script",
        durationMinutes: 5,
        summary: "Picture your specific Rich Life in concrete detail—then pick one expense that doesn't deserve your attention.",
        coreIdea: "A Rich Life is deeply personal and specific, never generic luxury.",
        bookContext:
          "Ramit Sethi argues that personal finance fails when it asks you to shrink every joy equally. Instead, pick the exact dials you genuinely love spending on—your personal 'Rich Life'—cut ruthlessly on the noise you don't care about, and point real systems toward what matters.",
        whatToAimFor: "Paint one vivid, ordinary moment instead of abstract status symbols.",
        intention: "Move from fuzzy money anxiety or generic manifestation slogans to vivid, values-based clarity.",
        steps: [
          {
            id: "rich-moment",
            label: "A Specific Rich Moment",
            prompt: "Describe one ordinary Tuesday in your Rich Life a year from now. What feels effortless or generous because you intentionally funded it?",
            helperText: "From the book: turn up the specific dial you truly care about.",
            placeholder: "e.g., Buying great groceries without checking the price tag, having an unhurried morning...",
          },
          {
            id: "cut-noise",
            label: "Merciless Cut",
            prompt: "What is one area where people expect you to spend, or where you spend out of habit, that you genuinely don't care about?",
            helperText: "From the book: cut costs mercilessly where spending adds no joy.",
            placeholder: "e.g., Upgrading gadgets early, status clothes, delivery fees...",
          },
          {
            id: "first-move",
            label: "Smallest Real Move",
            prompt: "What is one 15-minute move you could make this week to tilt your real cashflow toward that Rich Life moment?",
            helperText: "From the book: anchor vision with one simple, repeatable system.",
            placeholder: "e.g., Automating a small transfer into a dedicated fund for that priority...",
          },
        ],
      },
    ],
  },
  {
    id: "think-and-grow-rich",
    title: "Think and Grow Rich",
    author: "Napoleon Hill",
    domain: "money",
    tagline: "Vague wishes scatter energy; a definite aim focuses thought and daily action.",
    corePrinciple:
      "Manifestation works best as clarity of aim plus committed exchange: naming exactly what you want, what you are willing to contribute, and rehearsing it until hesitation fades into habit.",
    accent: "amber",
    exercises: [
      {
        id: "tagr-definite-aim",
        bookId: "think-and-grow-rich",
        title: "Definite Aim Scripting",
        type: "manifestation-script",
        typeLabel: "Manifestation",
        durationMinutes: 6,
        summary: "Turn a hazy money or career wish into a clear present-tense intention backed by real value given.",
        coreIdea: "Desire becomes tangible only when paired with a definite plan and honest value exchange.",
        bookContext:
          "Napoleon Hill distinguishes vague wishing from a 'definite chief aim.' In the book, you state the exact outcome you're committed to, name the concrete value you're genuinely willing to give in return, and rehearse your statement daily so focus turns into consistent action.",
        whatToAimFor: "Pair a clear, specific outcome with honest effort you actually control—not vague luck.",
        intention: "Ground manifestation practice in concrete contribution, calm conviction, and a repeatable next step.",
        steps: [
          {
            id: "aim",
            label: "The Clear Aim",
            prompt: "State one specific financial or abundance outcome you are calling in over the next 6–12 months. Write it as clearly as you can.",
            helperText: "From the book: replace fuzzy wishes with one definite, measurable aim.",
            placeholder: "e.g., Building a 6-month calm cushion while growing my freelance income steadily...",
          },
          {
            id: "exchange",
            label: "Value You Will Offer",
            prompt: "In exchange for that outcome, what skill, service, consistency, or courage are you genuinely willing to practice?",
            helperText: "From the book: nothing comes for nothing—commit to the value exchanged.",
            placeholder: "e.g., Publishing honest work weekly and following up with potential clients...",
          },
          {
            id: "present-script",
            label: "Present-Tense Rehearsal",
            prompt: "Write 2–3 calm present-tense lines describing how you carry yourself once this aim is already in motion.",
            helperText: "From the book: rehearse the mindset until hesitation becomes steady action.",
            placeholder: "e.g., 'I make decisions from steadiness instead of urgency. I ask clearly for fair value...'",
          },
        ],
      },
    ],
  },

  // ─── WELLBEING ─────────────────────────────────────────────────────────────
  {
    id: "atomic-habits",
    title: "Atomic Habits",
    author: "James Clear",
    domain: "wellbeing",
    tagline: "Every action is a vote for the type of person you wish to become.",
    corePrinciple:
      "Lasting change starts with identity, not sheer willpower. Make the cue obvious, lower the friction to two minutes, and collect small votes for your future self.",
    accent: "indigo",
    exercises: [
      {
        id: "ah-identity-cue",
        bookId: "atomic-habits",
        title: "Identity-Based Habit Cue",
        type: "identity-cue",
        typeLabel: "Identity Habit",
        durationMinutes: 4,
        summary: "Shrink one wellbeing goal into a 2-minute identity vote anchored to an existing daily cue.",
        coreIdea: "True behavior change is identity change—decide the person first, then prove it in miniature.",
        bookContext:
          "James Clear flips goal-setting upside down: instead of obsessing over outcomes, decide who you want to become and cast tiny daily votes for that identity. Shrinking the habit to two minutes and stacking it onto an existing routine removes willpower friction.",
        whatToAimFor: "Make the habit almost ridiculously small so you'd still do it on an exhausted night.",
        intention: "Replace all-or-nothing perfectionism with a realistic cue and tiny repeatable action.",
        steps: [
          {
            id: "identity",
            label: "Who You Are Becoming",
            prompt: "Complete the sentence: 'I am becoming the kind of person who...' (Focus on a grounded wellbeing quality.)",
            helperText: "From the book: aim for the identity behind the goal, not just results.",
            placeholder: "e.g., '...protects my sleep and ends the day without doomscrolling.'",
          },
          {
            id: "two-minute",
            label: "The 2-Minute Vote",
            prompt: "What is the smallest possible version of this habit that takes under two minutes, even on your worst day?",
            helperText: "From the book: scale the habit down so showing up beats perfection.",
            placeholder: "e.g., Putting my phone on the charger across the room and reading two pages...",
          },
          {
            id: "anchor",
            label: "The Cue Anchor",
            prompt: "Fill in the stack: 'After I [current daily habit], I will [2-minute vote].'",
            helperText: "From the book: habit stacking borrows momentum from an existing trigger.",
            placeholder: "e.g., After I brush my teeth at night, I will plug my phone outside arm's reach...",
          },
        ],
      },
    ],
  },
  {
    id: "the-power-of-now",
    title: "The Power of Now",
    author: "Eckhart Tolle",
    domain: "wellbeing",
    tagline: "Most suffering is mind-made commentary about a past or future that isn't here.",
    corePrinciple:
      "You are the quiet awareness noticing your thoughts, not the anxious narrator itself. Returning to the body and this single moment loosens the grip of mental spirals.",
    accent: "violet",
    exercises: [
      {
        id: "pon-thought-observer",
        bookId: "the-power-of-now",
        title: "Thought Observer Check-In",
        type: "guided-reflection",
        typeLabel: "Mindfulness",
        durationMinutes: 4,
        summary: "Step back from a looping worry by separating raw facts from the mind's added story.",
        coreIdea: "The moment you watch the thinker, a quieter level of awareness activates.",
        bookContext:
          "Eckhart Tolle teaches that much of our late-night suffering comes from mistaking repetitive mental commentary for reality. Watching the thought without arguing with it—and checking in with your body right now—creates immediate breathing room.",
        whatToAimFor: "Notice the thought like a narrator on a screen—no need to fix or debate it.",
        intention: "Create gentle distance between the user and an intrusive mental loop without forcing positivity.",
        steps: [
          {
            id: "loop",
            label: "The Looping Story",
            prompt: "What thought or scenario has your mind been replaying today? Write it out just as it sounds in your head.",
            helperText: "From the book: capture the mind's raw commentary word for word.",
            placeholder: "e.g., 'What if I fall behind and never catch up?'...",
          },
          {
            id: "present-fact",
            label: "Right Here, Right Now",
            prompt: "Setting aside past memories and future predictions, is there an actual physical threat happening in this exact room right now? What does your body notice?",
            helperText: "From the book: return to physical presence beyond past or future.",
            placeholder: "Notice your breath, shoulders, chair, ambient sound...",
          },
          {
            id: "label",
            label: "One Gentle Label",
            prompt: "If you named that thought as weather passing through (e.g., 'just the worry radio playing'), what softens?",
            helperText: "From the book: step into the seat of the quiet observer.",
            placeholder: "Write one calm observation from the observer's seat...",
          },
        ],
      },
    ],
  },
  {
    id: "meditations",
    title: "Meditations",
    author: "Marcus Aurelius",
    domain: "wellbeing",
    tagline: "You have power over your mind—not outside events. Realize this, and you will find strength.",
    corePrinciple:
      "Inner calm grows when we clearly separate what belongs to our choices and character from external noise, outcomes, and other people's reactions.",
    accent: "indigo",
    exercises: [
      {
        id: "med-control-map",
        bookId: "meditations",
        title: "Dichotomy of Control",
        type: "control-map",
        typeLabel: "Stoic Practice",
        durationMinutes: 5,
        summary: "Sort a stressful situation into what is outside your control and where your real agency sits.",
        coreIdea: "Spend energy only on the piece of the situation that belongs to your own conduct.",
        bookContext:
          "Writing privately to himself as Roman emperor, Marcus Aurelius kept returning to one Stoic divider: external events and other people's reactions aren't yours to command, while your own judgment, posture, and next action always are.",
        whatToAimFor: "Be ruthlessly honest about what isn't yours to force—even when you wish it were.",
        intention: "Reduce helplessness and rumination by sharpening practical, dignified agency.",
        steps: [
          {
            id: "situation",
            label: "What's Weighing on You",
            prompt: "Briefly describe a situation that's draining your mental bandwidth right now.",
            helperText: "From the book: name the event plainly before judging it.",
            placeholder: "e.g., Waiting on a decision, a tense dynamic with someone close...",
          },
          {
            id: "not-mine",
            label: "Outside My Control",
            prompt: "List the parts you genuinely cannot force: other people's moods, timing, past choices, final verdicts.",
            helperText: "From the book: release energy spent fighting external outcomes.",
            placeholder: "Name what you are trying to hold that isn't yours to carry...",
          },
          {
            id: "mine",
            label: "Strictly Within My Control",
            prompt: "What single response, tone, boundary, or next step IS completely up to you over the next 24 hours?",
            helperText: "From the book: return all focus to your own character and action.",
            placeholder: "e.g., Sending one clear message and then letting go of refreshing my inbox...",
          },
        ],
      },
    ],
  },
  {
    id: "feeling-good",
    title: "Feeling Good",
    author: "David D. Burns",
    domain: "wellbeing",
    tagline: "Your feelings follow the thoughts you believe—and many automatic thoughts are distorted.",
    corePrinciple:
      "When we're low, the mind leans on cognitive distortions like all-or-nothing thinking, mind reading, or catastrophizing. Testing thoughts calmly restores emotional perspective.",
    accent: "violet",
    exercises: [
      {
        id: "fg-distortion-check",
        bookId: "feeling-good",
        title: "Automatic Thought Untangle",
        type: "belief-reframe",
        typeLabel: "CBT Reframe",
        durationMinutes: 6,
        summary: "Write down a painful automatic thought, spot the distortion, and craft a realistic alternative.",
        coreIdea: "Emotions are real, but the bleak conclusions behind them deserve a fair cross-examination.",
        bookContext:
          "David Burns popularized the CBT 'Three-Column Technique': put a painful automatic thought on paper, check it for common cognitive distortions (like all-or-nothing thinking or catastrophizing), and write a fair, reality-tested replacement.",
        whatToAimFor: "Aim for a *believable and fair* thought, not artificially cheerful positivity.",
        intention: "Replace harsh self-judgment with a balanced, compassionate, reality-tested thought.",
        steps: [
          {
            id: "automatic",
            label: "The Automatic Thought",
            prompt: "What harsh or heavy thought popped up about yourself or your future today?",
            helperText: "From the book: write the painful thought verbatim so you can examine it.",
            placeholder: "e.g., 'I wasted this whole week, nothing ever changes for me.'",
          },
          {
            id: "distortion",
            label: "Spot the Distortion",
            prompt: "Does this thought sound like all-or-nothing thinking, catastrophizing, mind-reading, or labeling yourself from one moment? What facts contradict it?",
            helperText: "From the book: cross-examine the thought for exaggeration or blind spots.",
            placeholder: "Look for nuance you skipped when you felt overwhelmed...",
          },
          {
            id: "balanced",
            label: "Realistic Reframe",
            prompt: "Write a fair, steady thought you would offer to a close friend in the exact same spot.",
            helperText: "From the book: replace distortion with balanced, factual kindness.",
            placeholder: "e.g., 'I had a slower week than I hoped, and I still showed up for...'",
          },
        ],
      },
    ],
  },
  {
    id: "gifts-of-imperfection",
    title: "The Gifts of Imperfection",
    author: "Brené Brown",
    domain: "wellbeing",
    tagline: "Wholehearted living begins when you trade 'what will people think?' for 'I am enough.'",
    corePrinciple:
      "Perfectionism is a shield against shame and judgment, not healthy striving. Practicing self-compassion and naming what you need builds resilience and warmth.",
    accent: "rose",
    exercises: [
      {
        id: "goi-enoughness",
        bookId: "gifts-of-imperfection",
        title: "Self-Compassion & Enoughness",
        type: "guided-reflection",
        typeLabel: "Compassion",
        durationMinutes: 5,
        summary: "Set down a perfectionist standard for tonight and acknowledge what already took courage.",
        coreIdea: "Owning your story and loving yourself through it is the bravest work of wellbeing.",
        bookContext:
          "Brené Brown's research draws a sharp line between healthy striving ('how can I improve?') and perfectionism ('what will they think?'). When you name the human need hiding underneath perfectionism, shame loses its grip and rest feels earned.",
        whatToAimFor: "Speak softly about where you felt pressured—this isn't a performance review.",
        intention: "Interrupt shame spirals and foster quiet, honest self-kindness.",
        steps: [
          {
            id: "inner-critic",
            label: "Where Perfectionism Showed Up",
            prompt: "Where did you feel pressure today to perform, hide a flaw, or prove you were doing enough?",
            helperText: "From the book: notice the armor perfectionism asks you to wear.",
            placeholder: "e.g., Trying to look effortless at work while feeling exhausted inside...",
          },
          {
            id: "kind-voice",
            label: "What You Actually Needed",
            prompt: "Beneath that pressure, what basic human need was quietly asking for care (rest, reassurance, honesty, slowness)?",
            helperText: "From the book: uncover the tender need behind the striving.",
            placeholder: "Name the tender need underneath the striving...",
          },
          {
            id: "enough-tonight",
            label: "Permission to Stop",
            prompt: "Finish the line: 'Tonight, I am letting myself be enough by...'",
            helperText: "From the book: practice worthiness now, not after you fix everything.",
            placeholder: "e.g., '...closing the laptop without apologizing for what waits until tomorrow.'",
          },
        ],
      },
    ],
  },
  {
    id: "mans-search-for-meaning",
    title: "Man's Search for Meaning",
    author: "Viktor Frankl",
    domain: "wellbeing",
    tagline: "Between stimulus and response there is a space; in that space lies our freedom.",
    corePrinciple:
      "When circumstances cannot be immediately changed, meaning emerges through the attitude we choose, the work we care about, or the love we keep alive.",
    accent: "indigo",
    exercises: [
      {
        id: "msfm-agency-space",
        bookId: "mans-search-for-meaning",
        title: "The Space Between",
        type: "guided-reflection",
        typeLabel: "Meaning",
        durationMinutes: 5,
        summary: "Locate the quiet space between what happened and how you choose to answer it.",
        coreIdea: "Life asks a question of us; we answer through our stance and our next honest act.",
        bookContext:
          "Psychiatrist Viktor Frankl observed that even when external freedom is stripped away, humans keep a final inner freedom: choosing the attitude and values with which we meet a hard season. Meaning isn't invented out of thin air—it's answered through small, dignified choices.",
        whatToAimFor: "Don't sugarcoat the hard reality; just locate one value worth carrying through it.",
        intention: "Help the user discover personal dignity and meaning inside a difficult season.",
        steps: [
          {
            id: "stimulus",
            label: "The Hard Reality",
            prompt: "Name one constraint or disappointment in your life right now that you can't instantly fix.",
            helperText: "From the book: name what life is asking of you honestly.",
            placeholder: "Describe it plainly without dressing it up...",
          },
          {
            id: "meaning-lens",
            label: "What Matters Most Inside It",
            prompt: "Even inside this constraint, what value (honesty, patience, craft, care for someone) still matters deeply to you?",
            helperText: "From the book: find the enduring value inside the constraint.",
            placeholder: "e.g., Staying gentle with my family even when work feels uncertain...",
          },
          {
            id: "stance",
            label: "Your Chosen Answer",
            prompt: "What small act or posture feels like a dignified way to answer this moment tomorrow?",
            helperText: "From the book: turn meaning into one concrete stance you choose.",
            placeholder: "Write one quiet commitment to yourself...",
          },
        ],
      },
    ],
  },
];

export function findCatalogBook(bookId?: string): PracticeBook | undefined {
  if (!bookId) return undefined;
  return PRACTICE_CATALOG.find((b) => b.id === bookId);
}

export function findCatalogExercise(
  bookId?: string,
  exerciseId?: string
): PracticeExercise | undefined {
  const book = findCatalogBook(bookId);
  if (!book) return undefined;
  if (!exerciseId) return book.exercises[0];
  return book.exercises.find((e) => e.id === exerciseId);
}

function normalizeBookKey(value?: string): string {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|a|an|of|and)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Matches a book title/author from Library, Book Hub, or Story Vault
 * against the curated Practice catalog using normalized matching.
 */
export function findMatchingPracticeBook(
  title?: string,
  author?: string
): PracticeBook | undefined {
  const normTitle = normalizeBookKey(title);
  const normAuthor = normalizeBookKey(author);
  if (!normTitle && !normAuthor) return undefined;

  // 1. Exact or strong title match
  for (const book of PRACTICE_CATALOG) {
    const bTitle = normalizeBookKey(book.title);
    if (
      normTitle &&
      (normTitle === bTitle ||
        (bTitle.length >= 6 && normTitle.includes(bTitle)) ||
        (normTitle.length >= 6 && bTitle.includes(normTitle)))
    ) {
      return book;
    }
  }

  // 2. Fallback: exact author surname/full-name match for single-author classics like Marcus Aurelius
  if (normAuthor && normAuthor.length >= 6) {
    for (const book of PRACTICE_CATALOG) {
      const bAuthor = normalizeBookKey(book.author);
      if (bAuthor === normAuthor || bAuthor.includes(normAuthor)) {
        return book;
      }
    }
  }

  return undefined;
}
