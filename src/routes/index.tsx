import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Link2, Pencil } from "lucide-react";
import { Brand } from "@/components/Brand";
import { BookModal } from "@/components/BookModal";
import { Bookshelf } from "@/components/Bookshelf";
import { SearchPanel } from "@/components/SearchPanel";
import { Spinner } from "@/components/ui-basic";
import { UserMenu } from "@/components/UserMenu";
import { useLibrary } from "@/hooks/useLibrary";
import { Api, getToken, parseApiError } from "@/lib/api";
import type { ShelfBook } from "@/lib/books";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: () => { if (!getToken()) throw redirect({ to: "/login" }); },
  head: () => ({ meta: [
    { title: "My Library — Bookshelf" },
    { name: "description", content: "Find, organize and share your personal collection." },
    { property: "og:title", content: "My Library — Bookshelf" },
    { property: "og:description", content: "Find, organize and share your personal collection." },
  ] }),
  component: MyLibrary,
});

function CaptionEditor({ caption, onSaved }: { caption: string; onSaved: (c: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(caption);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await Api.editLibraryCaption(draft);
      onSaved(draft);
      setEditing(false);
      toast("Caption updated.", "success");
    } catch (e) {
      toast(parseApiError(e, "Could not update the caption.").message, "error");
    } finally { setBusy(false); }
  };
  if (!editing)
    return (
      <div className="caption-row">
        {caption && <p className="caption-text">{caption}</p>}
        <button className="btn btn--ghost btn--sm" onClick={() => { setDraft(caption); setEditing(true); }}><Pencil size={14} aria-hidden /> {caption ? "Edit caption" : "Add caption"}</button>
      </div>
    );
  return (
    <form className="caption-row" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label htmlFor="lib-caption" className="sr-only">Library caption</label>
      <input id="lib-caption" className="caption-input" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus disabled={busy}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)} />
      <button className="btn btn--primary btn--sm" disabled={busy}>{busy ? <Spinner /> : "Save"}</button>
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(false)} disabled={busy}>Cancel</button>
    </form>
  );
}

function MyLibrary() {
  const lib = useLibrary();
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState<ShelfBook | null>(null);
  const [sharing, setSharing] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { Api.me().then((u) => setEmail(u.email)).catch(() => {}); }, []);

  const share = async () => {
    setSharing(true);
    try {
      const libraryUrl = new URL(await Api.getLibraryUrl());
      const libraryPath = libraryUrl.pathname.match(/\/library\/[^/]+\/?$/)?.[0];
      if (!libraryPath) throw new Error("Missing library path");
      const frontendBase = new URL(import.meta.env.BASE_URL, window.location.origin);
      const shareUrl = new URL(libraryPath.slice(1), frontendBase);
      try { await navigator.clipboard.writeText(shareUrl.href); toast("Library link copied.", "success"); }
      catch { window.prompt("Copy your library link:", shareUrl.href); }
    } catch (e) {
      toast(parseApiError(e, "Could not get your share link.").message, "error");
    } finally { setSharing(false); }
  };

  return (
    <div className="page">
      <header className="topbar">
        <Brand />
        <UserMenu email={email} />
      </header>
      <main className="page__main">
        {lib.status === "loading" && <div className="state"><Spinner /> Loading your library…</div>}
        {lib.status === "error" && (
          <div className="state state--error" role="alert">
            Your library could not be loaded. <button className="btn btn--sm" onClick={lib.reload}>Try again</button>
          </div>
        )}
        {lib.status === "ready" && lib.library && (
          <Bookshelf
            library={lib.library}
            lastAddedBookId={lib.lastAddedBookId}
            onOpen={setOpen}
            searchSlot={<SearchPanel ref={searchRef} onAdded={lib.addSaved} />}
            captionSlot={<CaptionEditor caption={lib.library.caption} onSaved={lib.setCaption} />}
            actions={<button className="btn" onClick={share} disabled={sharing}>{sharing ? <Spinner /> : <Link2 size={17} aria-hidden />} Share library</button>}
            emptySlot={
              <>
                <p>Your shelf is empty.</p>
                <button className="btn btn--primary" onClick={() => { searchRef.current?.focus(); searchRef.current?.scrollIntoView({ block: "center" }); }}>Find your first book</button>
              </>
            }
          />
        )}
      </main>
      {open && (
        <BookModal key={open.id} shelf={open} onClose={() => setOpen(null)} onSaved={lib.updateBook} onRemoved={lib.removeBook} />
      )}
    </div>
  );
}
