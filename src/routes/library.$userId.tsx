import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SummaryModal } from "@/components/BookModal";
import { Bookshelf } from "@/components/Bookshelf";
import { Brand } from "@/components/Brand";
import { Spinner } from "@/components/ui-basic";
import { usePublicLibrary } from "@/hooks/useLibrary";
import type { ShelfBook } from "@/lib/books";

export const Route = createFileRoute("/library/$userId")({
  ssr: false,
  head: () => ({ meta: [
    { title: "A shared library — Bookshelf" },
    { name: "description", content: "Browse a shared book collection." },
    { property: "og:title", content: "A shared library — Bookshelf" },
    { property: "og:description", content: "Browse a shared book collection." },
  ] }),
  component: PublicLibrary,
});

function PublicLibrary() {
  const { userId } = Route.useParams();
  const { library, status } = usePublicLibrary(userId);
  const [open, setOpen] = useState<ShelfBook | null>(null);
  return (
    <div className="page">
      <header className="topbar">
        <Link to="/" className="brand-link"><Brand /></Link>
        <span className="muted small">Read-only shared library</span>
      </header>
      <main className="page__main">
        {status === "loading" && <div className="state"><Spinner /> Loading the library…</div>}
        {status === "error" && (
          <div className="state notfound">
            <h1>Library not found</h1>
            <p>This link may be wrong, or the library no longer exists.</p>
            <Link to="/" className="btn btn--primary">Go to your library</Link>
          </div>
        )}
        {status === "ready" && library && (
          <Bookshelf key={userId} library={library} onOpen={setOpen} emptySlot={<p>This shelf is empty.</p>} />
        )}
      </main>
      {open && <SummaryModal shelf={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
