import { useEffect, useRef, useState } from "react";
import { Api, parseApiError } from "@/lib/api";
import type { SearchResult } from "@/lib/books";

/** Cancel stale searches and share the active request between typing and submit. */
export function useBookSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<{ term: string; controller: AbortController } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => {
    clearTimeout(timer.current);
    active.current?.controller.abort();
    active.current = null;
  }, []);

  async function run(term: string) {
    if (!term || active.current?.term === term) return;
    const controller = new AbortController();
    active.current = { term, controller };
    setLoading(true);
    setError("");
    try {
      const response = await Api.searchByName(term, controller.signal);
      if (!controller.signal.aborted) setResults(response);
    } catch (e) {
      if (!controller.signal.aborted) setError(parseApiError(e, "Search failed.").message);
    } finally {
      if (!controller.signal.aborted) {
        active.current = null;
        setLoading(false);
      }
    }
  }

  function changeQuery(value: string) {
    setQuery(value);
    const term = value.trim();
    if (term === query.trim()) return;
    clearTimeout(timer.current);
    active.current?.controller.abort();
    active.current = null;
    setResults(null);
    setError("");
    setLoading(false);
    if (term.length >= 2) timer.current = setTimeout(() => void run(term), 350);
  }

  function submit() {
    clearTimeout(timer.current);
    void run(query.trim());
  }

  return { query, setQuery: changeQuery, results, loading, error, submit };
}
