import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  PRACTICE_CATALOG,
  findCatalogBook,
  type PracticeBook,
  type PracticeDomain,
  type PracticeExercise,
  type PracticeInterpretation,
  type PracticeStepAnswer,
  type SavedPracticeSession,
} from "@shared/practice";
import {
  buildLibrarySearchUrl,
  consumePracticeHandoff,
  handoffSourceLabel,
  type PracticeHandoffSource,
} from "@/lib/practice-bridge";
import type { WhisperMood } from "@shared/schema";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Feather,
  Heart,
  History,
  Layers,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type FilterTab = "all" | "money" | "wellbeing" | "custom";
type Stage = "explore" | "understand" | "express" | "saved";
type ViewMode = "library" | "history";
type ExploreLayout = "guided" | "all";

const STORAGE_KEY = "nocturne_practice_sessions_v1";
const DRAFT_KEY = "nocturne_practice_draft_v1";

const MOODS: { key: WhisperMood; label: string }[] = [
  { key: "inspired", label: "Inspired" },
  { key: "grateful", label: "Grateful" },
  { key: "restless", label: "Restless" },
  { key: "anxious", label: "Anxious" },
  { key: "nostalgic", label: "Nostalgic" },
  { key: "lonely", label: "Lonely" },
];

function isValidSavedSession(value: unknown): value is SavedPracticeSession {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<SavedPracticeSession>;
  return (
    typeof s.id === "string" &&
    typeof s.createdAt === "string" &&
    typeof s.bookTitle === "string" &&
    typeof s.exerciseTitle === "string" &&
    typeof s.expressNote === "string" &&
    Array.isArray(s.answers) &&
    !!s.interpretation &&
    typeof s.interpretation.interpretation === "string"
  );
}

function loadSavedSessions(): SavedPracticeSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidSavedSession) : [];
  } catch {
    return [];
  }
}

function persistSavedSessions(sessions: SavedPracticeSession[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

interface ActiveSessionConfig {
  bookId?: string;
  exerciseId?: string;
  domain: PracticeDomain | "custom";
  bookTitle: string;
  bookAuthor: string;
  bookPrinciple: string;
  bookContext?: string;
  whatToAimFor?: string;
  coreIdea?: string;
  exerciseTitle: string;
  exerciseTypeLabel: string;
  exerciseIntention: string;
  steps: {
    id: string;
    label: string;
    prompt: string;
    placeholder: string;
    helperText?: string;
  }[];
}

interface PracticeDraft {
  config: ActiveSessionConfig;
  stepAnswers: Record<string, string>;
  expressNote: string;
  mood: WhisperMood;
  updatedAt: string;
}

function loadDraft(): PracticeDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PracticeDraft>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.config ||
      typeof parsed.config.bookTitle !== "string" ||
      !Array.isArray(parsed.config.steps) ||
      parsed.config.steps.length === 0
    ) {
      return null;
    }
    const answers =
      parsed.stepAnswers && typeof parsed.stepAnswers === "object" ? parsed.stepAnswers : {};
    const hasContent =
      Object.values(answers).some((v) => typeof v === "string" && v.trim().length > 0) ||
      (typeof parsed.expressNote === "string" && parsed.expressNote.trim().length > 0);
    if (!hasContent) return null;
    return {
      config: parsed.config,
      stepAnswers: answers,
      expressNote: typeof parsed.expressNote === "string" ? parsed.expressNote : "",
      mood: typeof parsed.mood === "string" ? (parsed.mood as WhisperMood) : "inspired",
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function persistDraft(draft: PracticeDraft | null) {
  try {
    if (!draft) {
      localStorage.removeItem(DRAFT_KEY);
    } else {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function buildConfigFromCatalog(
  book: PracticeBook,
  exercise: PracticeExercise
): ActiveSessionConfig {
  return {
    bookId: book.id,
    exerciseId: exercise.id,
    domain: book.domain,
    bookTitle: book.title,
    bookAuthor: book.author,
    bookPrinciple: book.corePrinciple,
    bookContext: exercise.bookContext,
    whatToAimFor: exercise.whatToAimFor,
    coreIdea: exercise.coreIdea,
    exerciseTitle: exercise.title,
    exerciseTypeLabel: exercise.typeLabel,
    exerciseIntention: exercise.intention,
    steps: exercise.steps.map((s) => ({
      id: s.id,
      label: s.label,
      prompt: s.prompt,
      placeholder: s.placeholder,
      helperText: s.helperText,
    })),
  };
}

function domainQuoteBorderClasses(domain: PracticeDomain | "custom") {
  if (domain === "money") return "border-l-emerald-400/60";
  if (domain === "wellbeing") return "border-l-indigo-400/60";
  return "border-l-amber-400/60";
}

function domainBadgeClasses(domain: PracticeDomain | "custom") {
  if (domain === "money") {
    return "bg-emerald-500/10 border-emerald-500/25 text-emerald-300";
  }
  if (domain === "wellbeing") {
    return "bg-indigo-500/10 border-indigo-500/25 text-indigo-300";
  }
  return "bg-amber-500/10 border-amber-500/25 text-amber-300";
}

function domainLabel(domain: PracticeDomain | "custom") {
  if (domain === "money") return "Money";
  if (domain === "wellbeing") return "Wellbeing";
  return "Custom";
}

function buildSanctuaryContent(
  bookTitle: string,
  exerciseTitle: string,
  realization: string,
  maxLen = 300
): string {
  const cleanBook = bookTitle.trim();
  const cleanExercise = exerciseTitle.trim();
  const cleanRealization = realization.trim();

  const maxHeaderLen = 80;
  let header = cleanExercise ? `${cleanBook} — ${cleanExercise}` : cleanBook;
  if (header.length > maxHeaderLen) {
    header =
      cleanBook.length <= maxHeaderLen
        ? cleanBook
        : `${cleanBook.slice(0, maxHeaderLen - 3).trimEnd()}...`;
  }

  const prefix = `[${header}] `;
  const available = maxLen - prefix.length;
  if (cleanRealization.length <= available) {
    return `${prefix}${cleanRealization}`;
  }
  if (available <= 3) {
    return cleanRealization.slice(0, maxLen);
  }
  return `${prefix}${cleanRealization.slice(0, available - 3).trimEnd()}...`;
}

export default function PracticePage() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<ViewMode>("library");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [sessions, setSessions] = useState<SavedPracticeSession[]>([]);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<PracticeDraft | null>(null);

  // Active 3-stage practice state
  const [activeConfig, setActiveConfig] = useState<ActiveSessionConfig | null>(null);
  const [stage, setStage] = useState<Stage>("explore");
  const [exploreLayout, setExploreLayout] = useState<ExploreLayout>("guided");
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepAnswers, setStepAnswers] = useState<Record<string, string>>({});
  const [interpretation, setInterpretation] = useState<PracticeInterpretation | null>(null);
  const [selectedFollowUp, setSelectedFollowUp] = useState<string>("");
  const [expressNote, setExpressNote] = useState("");
  const [mood, setMood] = useState<WhisperMood>("inspired");
  const [lastSavedSession, setLastSavedSession] = useState<SavedPracticeSession | null>(null);
  const [lastSanctuaryWarning, setLastSanctuaryWarning] = useState<string | null>(null);

  // Custom "Bring Your Own" form state
  const [customTitle, setCustomTitle] = useState("");
  const [customAuthor, setCustomAuthor] = useState("");
  const [customPrinciple, setCustomPrinciple] = useState("");
  const [customExerciseTitle, setCustomExerciseTitle] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [handoffSource, setHandoffSource] = useState<PracticeHandoffSource | null>(null);

  useEffect(() => {
    setSessions(loadSavedSessions());
    setSavedDraft(loadDraft());

    // Handle deep links & handoffs from Library, Book Hub, or Story Vault
    const params = new URLSearchParams(window.location.search);
    const bookId = params.get("book");
    const hasHandoff = params.get("handoff") === "1";
    const mode = params.get("mode");
    const qTitle = params.get("title") || "";
    const qAuthor = params.get("author") || "";

    if (bookId) {
      const matchedBook = findCatalogBook(bookId);
      if (matchedBook && matchedBook.exercises[0]) {
        startCatalogPractice(matchedBook, matchedBook.exercises[0]);
      }
      return;
    }

    if (hasHandoff) {
      const payload = consumePracticeHandoff();
      if (payload) {
        setFilter("custom");
        setViewMode("library");
        setCustomTitle(payload.title);
        setCustomAuthor(payload.author || "");
        if (payload.principle) setCustomPrinciple(payload.principle);
        if (payload.prompt) setCustomPrompt(payload.prompt);
        setHandoffSource(payload.source);
        return;
      }
    }

    if (mode === "custom") {
      setFilter("custom");
      setViewMode("library");
      if (qTitle) setCustomTitle(qTitle);
      if (qAuthor) setCustomAuthor(qAuthor);
    }
  }, []);

  // Auto-save active draft while writing
  useEffect(() => {
    if (!activeConfig || stage === "saved") return;
    const hasAnyText =
      Object.values(stepAnswers).some((v) => v.trim().length > 0) ||
      expressNote.trim().length > 0;
    if (!hasAnyText) return;

    const draft: PracticeDraft = {
      config: activeConfig,
      stepAnswers,
      expressNote,
      mood,
      updatedAt: new Date().toISOString(),
    };
    persistDraft(draft);
    setSavedDraft(draft);
  }, [activeConfig, stepAnswers, expressNote, mood, stage]);

  const practiceCountsByTitle = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of sessions) {
      counts[s.exerciseTitle] = (counts[s.exerciseTitle] || 0) + 1;
    }
    return counts;
  }, [sessions]);

  const hasDraftText = useMemo(
    () =>
      Object.values(stepAnswers).some((v) => v.trim().length > 0) ||
      expressNote.trim().length > 0,
    [stepAnswers, expressNote]
  );

  const stats = useMemo(() => {
    const money = sessions.filter((s) => s.domain === "money").length;
    const wellbeing = sessions.filter((s) => s.domain === "wellbeing").length;
    const sanctuary = sessions.filter((s) => s.savedToSanctuary).length;
    return { total: sessions.length, money, wellbeing, sanctuary };
  }, [sessions]);

  const filteredBooks = useMemo(() => {
    if (filter === "money" || filter === "wellbeing") {
      return PRACTICE_CATALOG.filter((b) => b.domain === filter);
    }
    if (filter === "custom") return [];
    return PRACTICE_CATALOG;
  }, [filter]);

  const startCatalogPractice = (book: PracticeBook, exercise: PracticeExercise) => {
    const config = buildConfigFromCatalog(book, exercise);
    setActiveConfig(config);
    setActiveStepIdx(0);
    setStepAnswers({});
    setInterpretation(null);
    setSelectedFollowUp("");
    setExpressNote("");
    setMood(book.domain === "money" ? "inspired" : "grateful");
    setLastSavedSession(null);
    setLastSanctuaryWarning(null);
    setStage("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resumeSavedDraft = () => {
    if (!savedDraft) return;
    setActiveConfig(savedDraft.config);
    setActiveStepIdx(0);
    setStepAnswers(savedDraft.stepAnswers);
    setExpressNote(savedDraft.expressNote);
    setMood(savedDraft.mood);
    setInterpretation(null);
    setSelectedFollowUp("");
    setLastSavedSession(null);
    setLastSanctuaryWarning(null);
    setStage("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const discardSavedDraft = () => {
    persistDraft(null);
    setSavedDraft(null);
    toast({
      title: "Draft discarded",
      description: "Cleared your unfinished exercise draft.",
    });
  };

  const copySessionInsight = async (id: string, session: SavedPracticeSession) => {
    const text = [
      `${session.bookTitle}${session.bookAuthor ? ` · ${session.bookAuthor}` : ""}`,
      `Exercise: ${session.exerciseTitle}`,
      "",
      `Realization:\n${session.expressNote}`,
      "",
      `Book-Lens Insight:\n${session.interpretation.interpretation}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast({
        title: "Copied to clipboard",
        description: "Your practice realization is ready to paste anywhere.",
      });
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast({
        variant: "destructive",
        title: "Could not copy",
        description: "Please select the text and copy manually.",
      });
    }
  };

  const startCustomPractice = () => {
    if (!customTitle.trim() || !customPrinciple.trim() || !customPrompt.trim()) {
      toast({
        variant: "destructive",
        title: "Add a little book context",
        description: "Please include the book title, its core idea, and the prompt you want to practice.",
      });
      return;
    }

    const config: ActiveSessionConfig = {
      domain: "custom",
      bookTitle: customTitle.trim(),
      bookAuthor: customAuthor.trim(),
      bookPrinciple: customPrinciple.trim(),
      bookContext: `You are applying a core principle from ${customTitle.trim()}: "${customPrinciple.trim()}" Directly ground your answer in a real moment from your week rather than abstract theory.`,
      whatToAimFor: "Specific, honest details give the AI book lens far sharper material to work with.",
      exerciseTitle: customExerciseTitle.trim() || "Personal Book Exercise",
      exerciseTypeLabel: "Custom Practice",
      exerciseIntention: "Apply this book's core idea directly to the user's real life.",
      steps: [
        {
          id: "custom-response",
          label: "Your Practice Response",
          prompt: customPrompt.trim(),
          helperText: "From your book: apply the principle above to one concrete situation.",
          placeholder: "Write honestly about how this shows up in your life...",
        },
        {
          id: "custom-shift",
          label: "What You Notice",
          prompt: "Where does this idea feel challenging, relieving, or surprisingly familiar?",
          helperText: "Self-check: notice resistance or recognition without judging it.",
          placeholder: "Notice any resistance, relief, or quiet recognition...",
        },
      ],
    };

    setActiveConfig(config);
    setActiveStepIdx(0);
    setStepAnswers({});
    setInterpretation(null);
    setSelectedFollowUp("");
    setExpressNote("");
    setMood("inspired");
    setLastSavedSession(null);
    setLastSanctuaryWarning(null);
    setStage("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const exitActivePractice = () => {
    setActiveConfig(null);
    setInterpretation(null);
    setStage("explore");
    setLastSavedSession(null);
    setLastSanctuaryWarning(null);
  };

  const answeredSteps = useMemo<PracticeStepAnswer[]>(() => {
    if (!activeConfig) return [];
    return activeConfig.steps
      .map((s) => ({
        stepId: s.id,
        label: s.label,
        prompt: s.prompt,
        answer: (stepAnswers[s.id] || "").trim(),
      }))
      .filter((s) => s.answer.length > 0);
  }, [activeConfig, stepAnswers]);

  const interpretMutation = useMutation({
    mutationFn: async () => {
      if (!activeConfig) throw new Error("No active exercise");
      if (answeredSteps.length === 0) {
        throw new Error("Write a brief answer to at least one step before continuing.");
      }

      const res = await fetch("/api/v1/practice/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: activeConfig.bookId,
          exerciseId: activeConfig.exerciseId,
          domain: activeConfig.domain,
          bookTitle: activeConfig.bookTitle,
          bookAuthor: activeConfig.bookAuthor,
          bookPrinciple: activeConfig.bookPrinciple,
          bookContext: activeConfig.bookContext,
          exerciseTitle: activeConfig.exerciseTitle,
          exerciseIntention: activeConfig.exerciseIntention,
          answers: answeredSteps,
        }),
      });

      const payload = await res.json();
      if (!res.ok || !payload.success) {
        const fieldDetails = payload?.details
          ? Object.values(payload.details as Record<string, string[] | undefined>)
              .flat()
              .find((msg): msg is string => typeof msg === "string" && msg.length > 0)
          : undefined;
        throw new Error(
          fieldDetails || payload.error || "Could not interpret your practice right now."
        );
      }
      return payload.data as PracticeInterpretation;
    },
    onSuccess: (data) => {
      setInterpretation(data);
      setSelectedFollowUp(data.followUpQuestions[0] || "");
      setStage("understand");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Interpretation Unavailable",
        description: err.message || "Please try again in a moment.",
      });
    },
  });

  const savePracticeMutation = useMutation({
    mutationFn: async () => {
      if (!activeConfig || !interpretation) {
        throw new Error("Complete the Understand stage before saving.");
      }
      const realization = expressNote.trim();
      if (!realization) {
        throw new Error("Write a short realization or takeaway to preserve.");
      }

      let savedToSanctuary = false;
      let sanctuaryWarning: string | null = null;
      if (isAuthenticated) {
        try {
          const sanctuaryContent = buildSanctuaryContent(
            activeConfig.bookTitle,
            activeConfig.exerciseTitle,
            realization,
            300
          );
          const res = await fetch("/api/whispers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: sanctuaryContent,
              mood,
              visibility: "private",
            }),
          });
          if (res.ok) {
            savedToSanctuary = true;
            queryClient.invalidateQueries({ queryKey: ["/api/whispers/sanctuary"] });
          } else {
            let reason = "Could not sync to Sanctuary right now.";
            try {
              const errData = await res.json();
              reason = errData?.message || errData?.error || reason;
            } catch {
              // Keep default reason
            }
            sanctuaryWarning = reason;
          }
        } catch {
          sanctuaryWarning = "Network error while syncing to Sanctuary.";
        }
      }

      const newSession: SavedPracticeSession = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `practice-${Date.now()}`,
        createdAt: new Date().toISOString(),
        domain: activeConfig.domain,
        bookTitle: activeConfig.bookTitle,
        bookAuthor: activeConfig.bookAuthor,
        bookPrinciple: activeConfig.bookPrinciple,
        exerciseTitle: activeConfig.exerciseTitle,
        exerciseTypeLabel: activeConfig.exerciseTypeLabel,
        answers: answeredSteps,
        interpretation,
        selectedFollowUp: selectedFollowUp || undefined,
        expressNote: realization,
        mood,
        savedToSanctuary,
      };

      const next = [newSession, ...sessions].slice(0, 50);
      setSessions(next);
      persistSavedSessions(next);
      persistDraft(null);
      setSavedDraft(null);
      return { saved: newSession, sanctuaryWarning };
    },
    onSuccess: ({ saved, sanctuaryWarning }) => {
      setLastSavedSession(saved);
      setLastSanctuaryWarning(sanctuaryWarning);
      setStage("saved");
      if (saved.savedToSanctuary) {
        toast({
          title: "Saved to Sanctuary & History",
          description: "Your realization is safely inscribed in your private Sanctuary.",
        });
      } else if (sanctuaryWarning) {
        toast({
          title: "Saved Locally (Sanctuary Sync Paused)",
          description: `${sanctuaryWarning} Your full session is safe in Practice History.`,
        });
      } else {
        toast({
          title: "Saved to Practice History",
          description: "Sign in anytime to also sync realizations into your private Sanctuary.",
        });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Could Not Save Practice",
        description: err.message || "Please try again.",
      });
    },
  });

  const deleteSession = (id: string) => {
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    persistSavedSessions(next);
    if (expandedSessionId === id) setExpandedSessionId(null);
    toast({
      title: "Removed from history",
      description: "Your local practice record has been cleared.",
    });
  };

  const renderStageStepper = () => {
    const items: { key: Stage; num: string; label: string; desc: string }[] = [
      { key: "explore", num: "1", label: "Explore", desc: "Practice the prompt" },
      { key: "understand", num: "2", label: "Understand", desc: "Book-lens insight" },
      { key: "express", num: "3", label: "Express", desc: "Keep the discovery" },
    ];
    const order: Record<Stage, number> = {
      explore: 0,
      understand: 1,
      express: 2,
      saved: 3,
    };
    const currentIdx = order[stage];

    return (
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
        {items.map((item, idx) => {
          const isCurrent = stage === item.key;
          const isDone = currentIdx > idx;
          const canJump =
            item.key === "explore" ||
            (item.key === "understand" && interpretation !== null) ||
            (item.key === "express" && interpretation !== null);

          return (
            <button
              key={item.key}
              type="button"
              disabled={!canJump || stage === "saved"}
              onClick={() => canJump && setStage(item.key)}
              className={`text-left p-3 rounded-xl border transition-all ${
                isCurrent
                  ? "bg-indigo-500/15 border-indigo-500/40 text-white"
                  : isDone
                  ? "bg-emerald-500/10 border-emerald-500/25 text-zinc-200"
                  : "bg-white/[0.02] border-white/[0.06] text-zinc-500"
              } ${canJump && stage !== "saved" ? "cursor-pointer hover:border-white/20" : "cursor-default"}`}
            >
              <div className="flex items-center gap-2 mb-0.5">
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center ${
                    isCurrent
                      ? "bg-indigo-500 text-white"
                      : isDone
                      ? "bg-emerald-500/25 text-emerald-300"
                      : "bg-white/10 text-zinc-400"
                  }`}
                >
                  {isDone ? "✓" : item.num}
                </span>
                <span className="text-xs sm:text-sm font-medium">{item.label}</span>
              </div>
              <p className="text-[11px] text-zinc-400 hidden sm:block pl-7">{item.desc}</p>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-zinc-100 pb-24 pt-6 px-4 sm:px-6">
      <SEO
        title="Practice | Nocturne Book-to-Practice Engine"
        description="Turn self-help books on money and wellbeing into quiet, guided exercises with book-aware AI interpretation and private Sanctuary reflections."
      />

      <div className="max-w-5xl mx-auto">
        {/* Top Hero */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Layers className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs uppercase tracking-widest text-indigo-400 font-semibold">
                Book-to-Practice Engine
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Practice, not just reading
            </h1>
            <p className="text-sm text-zinc-400 mt-1 max-w-2xl">
              Short, guided exercises drawn from money and wellbeing books. Move through{" "}
              <span className="text-zinc-200 font-medium">Explore</span>,{" "}
              <span className="text-zinc-200 font-medium">Understand</span>, and{" "}
              <span className="text-zinc-200 font-medium">Express</span>—then save what matters privately.
            </p>
          </div>

          {!activeConfig && (
            <div className="inline-flex p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] self-start">
              <button
                type="button"
                onClick={() => setViewMode("library")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === "library"
                    ? "bg-white/[0.1] text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Library
              </button>
              <button
                type="button"
                onClick={() => setViewMode("history")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === "history"
                    ? "bg-white/[0.1] text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Saved ({stats.total})
              </button>
            </div>
          )}
        </div>

        {/* Active Practice Flow */}
        {activeConfig ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={exitActivePractice}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Practice Library
              </button>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${domainBadgeClasses(
                  activeConfig.domain
                )}`}
              >
                {domainLabel(activeConfig.domain)} · {activeConfig.exerciseTypeLabel}
              </span>
            </div>

            {/* Book Context Banner */}
            <div className="p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.08] mb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                  {activeConfig.bookTitle}
                  {activeConfig.bookAuthor ? ` · ${activeConfig.bookAuthor}` : ""}
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    href={buildLibrarySearchUrl(
                      activeConfig.bookTitle,
                      activeConfig.bookId === "meditations" ||
                        activeConfig.bookId === "think-and-grow-rich"
                        ? "classics"
                        : "modern"
                    )}
                    className="text-[11px] text-zinc-400 hover:text-indigo-300 transition-colors"
                  >
                    {activeConfig.bookId === "meditations" ||
                    activeConfig.bookId === "think-and-grow-rich"
                      ? "Read Classic ↗"
                      : "Book Hub ↗"}
                  </Link>
                  <Link
                    href="/read-card"
                    className="text-[11px] text-zinc-400 hover:text-purple-300 transition-colors"
                  >
                    Story Vault ↗
                  </Link>
                </div>
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">
                {activeConfig.exerciseTitle}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                <span className="text-zinc-300 font-medium">Core lens:</span>{" "}
                {activeConfig.bookPrinciple}
              </p>
            </div>

            {renderStageStepper()}

            <AnimatePresence mode="wait">
              {/* STAGE 1: EXPLORE */}
              {stage === "explore" && (
                <motion.div
                  key="explore"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  {/* From the Book — Context Before Questions */}
                  <div className="p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.08] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                        <BookOpen className="w-3.5 h-3.5" />
                        From the Book · Why We Ask This
                      </span>
                      <div className="inline-flex items-center gap-2">
                        {hasDraftText && (
                          <span
                            className="text-[11px] text-emerald-400/90 flex items-center gap-1"
                            aria-live="polite"
                          >
                            <Check className="w-3 h-3" />
                            Draft saved
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExploreLayout((prev) =>
                              prev === "guided" ? "all" : "guided"
                            )
                          }
                          className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-zinc-300 transition-colors"
                        >
                          {exploreLayout === "guided"
                            ? "Show all steps"
                            : "Focus one step"}
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-zinc-200 leading-relaxed">
                      {activeConfig.bookContext || activeConfig.bookPrinciple}
                    </p>

                    {activeConfig.coreIdea && (
                      <div
                        className={`pl-3 py-1 border-l-2 ${domainQuoteBorderClasses(
                          activeConfig.domain
                        )}`}
                      >
                        <p className="text-xs text-zinc-400 italic">
                          “{activeConfig.coreIdea}”
                        </p>
                      </div>
                    )}

                    {activeConfig.whatToAimFor && (
                      <p className="text-xs text-zinc-400 pt-1 border-t border-white/[0.05]">
                        <span className="text-zinc-200 font-medium">Tip:</span>{" "}
                        {activeConfig.whatToAimFor}
                      </p>
                    )}
                  </div>

                  {/* Step Inputs: Guided (1 at a time) or All Stacked */}
                  {exploreLayout === "guided" ? (
                    (() => {
                      const totalSteps = activeConfig.steps.length;
                      const safeIdx = Math.min(activeStepIdx, totalSteps - 1);
                      const step = activeConfig.steps[safeIdx];
                      const value = stepAnswers[step.id] || "";
                      const isLastStep = safeIdx === totalSteps - 1;
                      const progressPct = Math.round(((safeIdx + 1) / totalSteps) * 100);

                      const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          if (!isLastStep) {
                            setActiveStepIdx(safeIdx + 1);
                          } else if (answeredSteps.length > 0 && !interpretMutation.isPending) {
                            interpretMutation.mutate();
                          }
                        }
                      };

                      return (
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-zinc-400">
                              <span>
                                Step {safeIdx + 1} of {totalSteps}
                              </span>
                              <span>{answeredSteps.length} answered</span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className="h-full bg-indigo-500 transition-all duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>

                          <div
                            key={step.id}
                            className="p-5 sm:p-6 rounded-2xl bg-[#0d0d12] border border-indigo-500/25 shadow-xl"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-semibold text-indigo-300">
                                Step {safeIdx + 1} · {step.label}
                              </span>
                              <span className="text-[11px] text-zinc-500">
                                {value.length}/2000
                              </span>
                            </div>
                            <p className="text-sm sm:text-[15px] text-zinc-100 mb-1.5 leading-relaxed">
                              {step.prompt}
                            </p>
                            {step.helperText && (
                              <p className="text-xs text-zinc-400 mb-3.5 leading-relaxed">
                                {step.helperText}
                              </p>
                            )}
                            <Textarea
                              value={value}
                              onChange={(e) =>
                                setStepAnswers((prev) => ({
                                  ...prev,
                                  [step.id]: e.target.value,
                                }))
                              }
                              onKeyDown={handleKeyDown}
                              placeholder={step.placeholder}
                              maxLength={2000}
                              rows={4}
                              autoFocus
                              className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-indigo-500 resize-none text-sm"
                            />
                            <p className="text-[11px] text-zinc-500 mt-2">
                              Tip: Press <kbd className="px-1 py-0.5 rounded bg-white/[0.06] text-zinc-400">Ctrl</kbd>+<kbd className="px-1 py-0.5 rounded bg-white/[0.06] text-zinc-400">Enter</kbd> to{" "}
                              {isLastStep ? "interpret through the book lens" : "move to the next step"}.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <Button
                              variant="outline"
                              onClick={() => setActiveStepIdx(Math.max(0, safeIdx - 1))}
                              disabled={safeIdx === 0}
                              className="bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.08]"
                            >
                              <ArrowLeft className="w-4 h-4 mr-1.5" />
                              Previous
                            </Button>

                            {!isLastStep ? (
                              <Button
                                onClick={() => setActiveStepIdx(safeIdx + 1)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                              >
                                Next Step
                                <ArrowRight className="w-4 h-4 ml-1.5" />
                              </Button>
                            ) : (
                              <Button
                                onClick={() => interpretMutation.mutate()}
                                disabled={answeredSteps.length === 0 || interpretMutation.isPending}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                              >
                                {interpretMutation.isPending ? (
                                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                ) : (
                                  <Sparkles className="w-4 h-4 mr-2" />
                                )}
                                Understand Through Book Lens
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <>
                      {activeConfig.steps.map((step, idx) => {
                        const value = stepAnswers[step.id] || "";
                        return (
                          <div
                            key={step.id}
                            className="p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.07]"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-semibold text-indigo-300">
                                Step {idx + 1} · {step.label}
                              </span>
                              <span className="text-[11px] text-zinc-500">
                                {value.length}/2000
                              </span>
                            </div>
                            <p className="text-sm text-zinc-200 mb-1.5 leading-relaxed">
                              {step.prompt}
                            </p>
                            {step.helperText && (
                              <p className="text-xs text-zinc-400 mb-3 leading-relaxed">
                                {step.helperText}
                              </p>
                            )}
                            <Textarea
                              value={value}
                              onChange={(e) =>
                                setStepAnswers((prev) => ({
                                  ...prev,
                                  [step.id]: e.target.value,
                                }))
                              }
                              placeholder={step.placeholder}
                              maxLength={2000}
                              rows={3}
                              className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-indigo-500 resize-none text-sm"
                            />
                          </div>
                        );
                      })}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                        <p className="text-xs text-zinc-500" aria-live="polite">
                          {interpretMutation.isPending
                            ? "Reading your reflection through the book’s lens..."
                            : "Answer at least one step honestly. Short, concrete lines work better than polished essays."}
                        </p>
                        <Button
                          onClick={() => interpretMutation.mutate()}
                          disabled={answeredSteps.length === 0 || interpretMutation.isPending}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shrink-0"
                        >
                          {interpretMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          ) : (
                            <Sparkles className="w-4 h-4 mr-2" />
                          )}
                          Understand Through Book Lens
                        </Button>
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {/* STAGE 2: UNDERSTAND */}
              {stage === "understand" && interpretation && (
                <motion.div
                  key="understand"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  <div className="p-5 sm:p-6 rounded-2xl bg-[#0d0d12] border border-indigo-500/25 shadow-2xl">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Interpretation
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-400">
                        {interpretation.source === "gemini"
                          ? "AI Book Lens"
                          : "Local Book Lens"}
                      </span>
                    </div>
                    <p className="text-sm sm:text-[15px] text-zinc-100 leading-relaxed mb-4">
                      {interpretation.interpretation}
                    </p>
                    <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {interpretation.bookLens}
                      </p>
                    </div>
                  </div>

                  {/* Patterns */}
                  <div className="p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.07]">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-emerald-400" />
                      Patterns Noticed
                    </h3>
                    <ul className="space-y-2">
                      {interpretation.patterns.map((pattern, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-zinc-200 flex items-start gap-2.5"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                          <span>{pattern}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Follow-up Questions */}
                  <div className="p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.07]">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1 flex items-center gap-1.5">
                      <Feather className="w-3.5 h-3.5 text-purple-400" />
                      Choose a Follow-Up Question to Sit With
                    </h3>
                    <p className="text-xs text-zinc-500 mb-3">
                      Pick the question that tugs at you most—it will guide your Express reflection.
                    </p>
                    <div className="space-y-2">
                      {interpretation.followUpQuestions.map((q, idx) => {
                        const isSelected = selectedFollowUp === q;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedFollowUp(q)}
                            className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all ${
                              isSelected
                                ? "bg-purple-500/15 border-purple-500/40 text-white"
                                : "bg-white/[0.02] border-white/[0.06] text-zinc-300 hover:border-white/15"
                            }`}
                          >
                            {q}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setStage("explore")}
                      className="bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.08]"
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5" />
                      Edit Answers
                    </Button>
                    <Button
                      onClick={() => {
                        setStage("express");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-medium"
                    >
                      Continue to Express
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* STAGE 3: EXPRESS */}
              {stage === "express" && interpretation && (
                <motion.div
                  key="express"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  <div className="p-5 sm:p-6 rounded-2xl bg-[#0d0d12] border border-purple-500/25 shadow-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                        <Feather className="w-3.5 h-3.5" />
                        Express Your Realization
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {expressNote.length}/1200
                      </span>
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed mb-4">
                      {selectedFollowUp || interpretation.reflectionPrompt}
                    </p>

                    <Textarea
                      value={expressNote}
                      onChange={(e) => setExpressNote(e.target.value)}
                      placeholder="Write the insight, shift, or small commitment you want to keep from this session..."
                      maxLength={1200}
                      rows={4}
                      className="bg-black/50 border-white/10 text-white placeholder:text-zinc-600 focus-visible:ring-purple-500 resize-none text-sm mb-2"
                    />
                    {isAuthenticated && expressNote.length > 210 && (
                      <p className="text-[11px] text-amber-300/80 mb-3">
                        Your full note stays in Practice History; Sanctuary syncs a trimmed summary (up to 300 chars total).
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/5">
                      <div className="flex flex-wrap gap-1.5">
                        {MOODS.map((m) => (
                          <button
                            key={m.key}
                            type="button"
                            onClick={() => setMood(m.key)}
                            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                              mood === m.key
                                ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                                : "bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white"
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                      <span className="text-[11px] text-zinc-500 flex items-center gap-1 shrink-0">
                        <Lock className="w-3 h-3" />
                        {isAuthenticated
                          ? "Saves privately to Sanctuary + History"
                          : "Saves locally to Practice History"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Button
                      variant="outline"
                      onClick={() => setStage("understand")}
                      className="bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.08]"
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5" />
                      Back
                    </Button>
                    <Button
                      onClick={() => savePracticeMutation.mutate()}
                      disabled={!expressNote.trim() || savePracticeMutation.isPending}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-medium"
                    >
                      {savePracticeMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <Lock className="w-4 h-4 mr-2" />
                      )}
                      Save Reflection
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* COMPLETED */}
              {stage === "saved" && lastSavedSession && (
                <motion.div
                  key="saved"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-6 sm:p-8 rounded-2xl bg-[#0d0d12] border border-emerald-500/25 text-center shadow-2xl"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-1.5">
                    Practice Preserved
                  </h3>
                  <p className="text-sm text-zinc-400 max-w-md mx-auto mb-5">
                    {lastSavedSession.savedToSanctuary
                      ? "Your realization from this session is now kept privately inside your Sanctuary and your Practice History."
                      : lastSanctuaryWarning
                      ? `Your full session is saved in local Practice History. Sanctuary sync didn't complete: ${lastSanctuaryWarning}`
                      : "Your full practice session is saved in your local Practice History. Sign in anytime to also inscribe reflections into Sanctuary."}
                  </p>

                  <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] text-left max-w-lg mx-auto mb-6">
                    <p className="text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      {lastSavedSession.bookTitle} · {lastSavedSession.exerciseTitle}
                    </p>
                    <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                      {lastSavedSession.expressNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button
                      onClick={exitActivePractice}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      <RotateCcw className="w-4 h-4 mr-1.5" />
                      Practice Another
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => copySessionInsight(lastSavedSession.id, lastSavedSession)}
                      className="bg-white/[0.03] border-white/10 hover:bg-white/[0.08] text-zinc-200"
                    >
                      {copiedId === lastSavedSession.id ? (
                        <Check className="w-4 h-4 mr-1.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 mr-1.5" />
                      )}
                      {copiedId === lastSavedSession.id ? "Copied" : "Copy Insight"}
                    </Button>
                    <Link href="/sanctuary">
                      <Button
                        variant="outline"
                        className="bg-white/[0.03] border-white/10 hover:bg-white/[0.08] text-zinc-200"
                      >
                        <Lock className="w-4 h-4 mr-1.5" />
                        Open Sanctuary
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : viewMode === "history" ? (
          /* SAVED PRACTICE HISTORY */
          <div className="space-y-4">
            {sessions.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#0d0d12]/60 border border-white/[0.06] text-center">
                <History className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                <p className="text-zinc-200 font-medium">No saved practices yet.</p>
                <p className="text-xs text-zinc-500 mt-1 mb-5">
                  Complete any Money or Wellbeing exercise to watch your realizations build over time.
                </p>
                <Button
                  onClick={() => setViewMode("library")}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Browse Exercises
                </Button>
              </div>
            ) : (
              sessions.map((session) => {
                const isExpanded = expandedSessionId === session.id;
                let timeAgo = "Just now";
                try {
                  timeAgo = formatDistanceToNow(new Date(session.createdAt), {
                    addSuffix: true,
                  });
                } catch {}

                return (
                  <div
                    key={session.id}
                    className="p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.07]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${domainBadgeClasses(
                              session.domain
                            )}`}
                          >
                            {domainLabel(session.domain)}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            {session.bookTitle}
                          </span>
                          {session.savedToSanctuary && (
                            <span className="text-[11px] text-purple-300 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              In Sanctuary
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-white">
                          {session.exerciseTitle}
                        </h3>
                        <p className="text-sm text-zinc-300 mt-1.5 whitespace-pre-wrap">
                          {session.expressNote}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-zinc-500">{timeAgo}</span>
                        <button
                          type="button"
                          onClick={() => copySessionInsight(session.id, session)}
                          className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white transition-colors"
                          aria-label="Copy insight"
                        >
                          {copiedId === session.id ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSessionId(isExpanded ? null : session.id)
                          }
                          className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white transition-colors"
                          aria-label={isExpanded ? "Collapse session" : "Expand session"}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSession(session.id)}
                          className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-rose-500/15 text-zinc-500 hover:text-rose-400 transition-colors"
                          aria-label="Delete session"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                        <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.05]">
                          <p className="text-[11px] uppercase tracking-wider text-indigo-300 mb-1">
                            Book-Lens Interpretation
                          </p>
                          <p className="text-xs text-zinc-300 leading-relaxed">
                            {session.interpretation.interpretation}
                          </p>
                        </div>
                        {Array.isArray(session.interpretation.patterns) &&
                          session.interpretation.patterns.length > 0 && (
                            <div className="text-xs">
                              <p className="text-zinc-500 font-medium mb-1">Patterns Noticed</p>
                              <ul className="space-y-1 text-zinc-300 list-disc list-inside">
                                {session.interpretation.patterns.map((p, idx) => (
                                  <li key={idx}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        {session.selectedFollowUp && (
                          <div className="text-xs">
                            <p className="text-zinc-500 font-medium mb-0.5">
                              Follow-Up Question Explored
                            </p>
                            <p className="text-zinc-300 italic">{session.selectedFollowUp}</p>
                          </div>
                        )}
                        {session.answers.map((ans) => (
                          <div key={ans.stepId} className="text-xs">
                            <p className="text-zinc-500 font-medium mb-0.5">{ans.label}</p>
                            <p className="text-zinc-300">{ans.answer}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* PRACTICE LIBRARY */
          <>
            {/* Resume Unfinished Draft Banner */}
            {savedDraft && (
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-300">
                    Unfinished practice draft
                  </p>
                  <p className="text-sm text-zinc-200 mt-0.5">
                    {savedDraft.config.exerciseTitle}{" "}
                    <span className="text-zinc-400">· {savedDraft.config.bookTitle}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={discardSavedDraft}
                    className="bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.08] h-8 text-xs"
                  >
                    Discard
                  </Button>
                  <Button
                    size="sm"
                    onClick={resumeSavedDraft}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white h-8 text-xs"
                  >
                    Resume Draft
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* Personal Progress Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-4 rounded-2xl bg-[#0d0d12] border border-white/[0.06]">
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                  Completed
                </p>
                <p className="text-xl font-bold text-white mt-0.5">{stats.total}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#0d0d12] border border-white/[0.06]">
                <p className="text-[11px] uppercase tracking-wider text-emerald-400/80">
                  Money
                </p>
                <p className="text-xl font-bold text-white mt-0.5">{stats.money}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#0d0d12] border border-white/[0.06]">
                <p className="text-[11px] uppercase tracking-wider text-indigo-400/80">
                  Wellbeing
                </p>
                <p className="text-xl font-bold text-white mt-0.5">{stats.wellbeing}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#0d0d12] border border-white/[0.06]">
                <p className="text-[11px] uppercase tracking-wider text-purple-400/80">
                  In Sanctuary
                </p>
                <p className="text-xl font-bold text-white mt-0.5">{stats.sanctuary}</p>
              </div>
            </div>

            {/* Domain Filter Chips */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {(
                [
                  { key: "all", label: "All Books", icon: BookOpen },
                  { key: "money", label: "Money", icon: Wallet },
                  { key: "wellbeing", label: "Wellbeing", icon: Heart },
                  { key: "custom", label: "Bring Your Own", icon: Plus },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      active
                        ? "bg-white/[0.1] border-white/20 text-white"
                        : "bg-white/[0.02] border-white/[0.06] text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Bring Your Own Composer */}
            {filter === "custom" ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-2xl p-6 rounded-2xl bg-[#0d0d12] border border-amber-500/20 shadow-2xl space-y-4"
              >
                <div>
                  {handoffSource && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 mb-2">
                      <BookOpen className="w-3 h-3" />
                      Brought from {handoffSourceLabel(handoffSource)}
                    </span>
                  )}
                  <h2 className="text-lg font-semibold text-white">
                    Bring Your Own Book or Exercise
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Paste a concept or prompt from any book you're reading. Nocturne will guide your reflection through that book's lens.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="custom-book-title" className="text-xs text-zinc-400 mb-1 block">
                      Book Title *
                    </label>
                    <Input
                      id="custom-book-title"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      maxLength={160}
                      placeholder="e.g., The Almanack of Naval Ravikant"
                      className="bg-black/50 border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="custom-book-author" className="text-xs text-zinc-400 mb-1 block">
                      Author (optional)
                    </label>
                    <Input
                      id="custom-book-author"
                      value={customAuthor}
                      onChange={(e) => setCustomAuthor(e.target.value)}
                      maxLength={120}
                      placeholder="e.g., Eric Jorgenson"
                      className="bg-black/50 border-white/10 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="custom-exercise-title" className="text-xs text-zinc-400 mb-1 block">
                    Exercise Name (optional)
                  </label>
                  <Input
                    id="custom-exercise-title"
                    value={customExerciseTitle}
                    onChange={(e) => setCustomExerciseTitle(e.target.value)}
                    maxLength={160}
                    placeholder="e.g., Specific Knowledge Check"
                    className="bg-black/50 border-white/10 text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="custom-book-principle" className="text-xs text-zinc-400">
                      Core Idea / Philosophy from the Book *
                    </label>
                    <span className="text-[11px] text-zinc-500">{customPrinciple.length}/800</span>
                  </div>
                  <Textarea
                    id="custom-book-principle"
                    value={customPrinciple}
                    onChange={(e) => setCustomPrinciple(e.target.value)}
                    maxLength={800}
                    placeholder="What is the main principle this book wants you to remember?"
                    rows={2}
                    className="bg-black/50 border-white/10 text-white resize-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="custom-exercise-prompt" className="text-xs text-zinc-400">
                      Exercise Prompt to Practice *
                    </label>
                    <span className="text-[11px] text-zinc-500">{customPrompt.length}/600</span>
                  </div>
                  <Textarea
                    id="custom-exercise-prompt"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    maxLength={600}
                    placeholder="What question or exercise do you want to work through right now?"
                    rows={3}
                    className="bg-black/50 border-white/10 text-white resize-none"
                  />
                </div>

                <Button
                  onClick={startCustomPractice}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
                >
                  Start Custom Practice
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </motion.div>
            ) : (
              /* Bite-Sized Book-to-Practice Cards */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBooks.map((book) =>
                  book.exercises.map((exercise) => {
                    const practicedCount = practiceCountsByTitle[exercise.title] || 0;
                    const bookMeta = `${book.title} · ${book.author}`;
                    return (
                      <motion.article
                        key={exercise.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col p-5 rounded-2xl bg-[#0d0d12] border border-white/[0.07] hover:border-white/20 transition-all group"
                      >
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${domainBadgeClasses(
                                book.domain
                              )}`}
                            >
                              {domainLabel(book.domain)}
                            </span>
                            {practicedCount > 0 && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-zinc-300">
                                Practiced {practicedCount}×
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-500 flex items-center gap-1 shrink-0">
                            <Clock className="w-3 h-3" />
                            {exercise.durationMinutes} min
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-white mb-1 group-hover:text-indigo-200 transition-colors">
                          {exercise.title}
                        </h3>
                        <p
                          className="text-xs text-zinc-500 mb-3 line-clamp-1"
                          title={bookMeta}
                        >
                          {bookMeta}
                        </p>

                        <p className="text-sm text-zinc-300 leading-relaxed mb-3 flex-1">
                          {exercise.summary}
                        </p>

                        <div
                          className={`p-2.5 pl-3 rounded-xl bg-black/40 border border-white/[0.05] border-l-2 ${domainQuoteBorderClasses(
                            book.domain
                          )} mb-4`}
                        >
                          <p className="text-[11px] text-zinc-400 italic leading-relaxed">
                            “{exercise.coreIdea}”
                          </p>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-zinc-500">
                            {exercise.typeLabel} · {exercise.steps.length} steps
                          </span>
                          <Button
                            size="sm"
                            onClick={() => startCatalogPractice(book, exercise)}
                            className="bg-white/[0.06] hover:bg-indigo-600 text-zinc-100 border border-white/10 hover:border-indigo-500 transition-all h-8 text-xs"
                          >
                            Practice
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      </motion.article>
                    );
                  })
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
