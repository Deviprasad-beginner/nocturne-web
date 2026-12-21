import { findMatchingPracticeBook } from "@shared/practice";

export type PracticeHandoffSource = "story-vault" | "book-hub" | "library";

export interface PracticeHandoffPayload {
  source: PracticeHandoffSource;
  title: string;
  author?: string;
  principle?: string;
  prompt?: string;
}

const HANDOFF_STORAGE_KEY = "nocturne_practice_handoff_v1";

export function setPracticeHandoff(payload: PracticeHandoffPayload): void {
  try {
    sessionStorage.setItem(HANDOFF_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage unavailability gracefully
  }
}

export function consumePracticeHandoff(): PracticeHandoffPayload | null {
  try {
    const raw = sessionStorage.getItem(HANDOFF_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(HANDOFF_STORAGE_KEY);
    const parsed = JSON.parse(raw) as Partial<PracticeHandoffPayload>;
    if (!parsed || typeof parsed.title !== "string" || !parsed.title.trim()) {
      return null;
    }
    return {
      source:
        parsed.source === "story-vault" ||
        parsed.source === "book-hub" ||
        parsed.source === "library"
          ? parsed.source
          : "story-vault",
      title: parsed.title.trim().slice(0, 160),
      author: typeof parsed.author === "string" ? parsed.author.trim().slice(0, 120) : "",
      principle:
        typeof parsed.principle === "string" ? parsed.principle.trim().slice(0, 800) : "",
      prompt: typeof parsed.prompt === "string" ? parsed.prompt.trim().slice(0, 600) : "",
    };
  } catch {
    return null;
  }
}

export function buildPracticeUrl(opts: {
  bookId?: string;
  title?: string;
  author?: string;
  mode?: "custom";
}): string {
  if (opts.bookId) {
    return `/practice?book=${encodeURIComponent(opts.bookId)}`;
  }

  const matched = findMatchingPracticeBook(opts.title, opts.author);
  if (matched && opts.mode !== "custom") {
    return `/practice?book=${encodeURIComponent(matched.id)}`;
  }

  const params = new URLSearchParams();
  params.set("mode", "custom");
  if (opts.title?.trim()) params.set("title", opts.title.trim().slice(0, 160));
  if (opts.author?.trim()) params.set("author", opts.author.trim().slice(0, 120));
  return `/practice?${params.toString()}`;
}

export function buildLibrarySearchUrl(
  query: string,
  catalog: "classics" | "modern" = "classics"
): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (catalog === "modern") params.set("source", "modern");
  return `/library?${params.toString()}`;
}

export function handoffSourceLabel(source: PracticeHandoffSource): string {
  if (source === "story-vault") return "Story Vault";
  if (source === "book-hub") return "Book Hub";
  return "Library";
}
