import { useEffect } from "react";

/**
 * Lightweight hook to keep document.title descriptive on inner views
 * (e.g. `useDocumentTitle("About – Whispers | Nocturne")`).
 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    if (!title) return;
    document.title = title;
  }, [title]);
}
