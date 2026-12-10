import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { Api, parseApiError } from "@/lib/api";
import { authorsText, normalizeColor, yearText, type SavedBook, type ShelfBook } from "@/lib/books";
import { toast } from "@/lib/toast";
import { Modal, Spinner } from "./ui-basic";

function Cover({ url, color, title }: { url?: string | null; color: string; title: string }) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) return <img className="cover" src={url} alt={`Cover of ${title}`} decoding="async" onError={() => setFailed(true)} />;
  return <div className="cover cover--block" style={{ background: color }} aria-label="No cover image" role="img"><BookOpen size={22} aria-hidden /></div>;
}

function Swatch({ color }: { color: string }) {
  return (
    <span className="swatch"><span className="swatch__chip" style={{ background: color }} />{color}</span>
  );
}

/** Saved books already carry detail data. Older summaries can fetch it on demand. */
export function BookModal({
  shelf, onClose, onSaved, onRemoved,
}: {
  shelf: ShelfBook;
  onClose: () => void;
  onSaved: (id: string, caption: string, from: boolean, read: boolean) => void;
  onRemoved: (id: string, wasRead: boolean) => void;
}) {
  const [book, setBook] = useState<SavedBook | null>(() => typeof shelf.read === "boolean" ? ({
    _id: shelf.id,
    title: shelf.title,
    authors: shelf.authors,
    publishYear: shelf.publishYear,
    numberOfPages: shelf.numberOfPages,
    coverColor: shelf.color,
    coverUrl: shelf.coverUrl,
    caption: shelf.caption,
    read: shelf.read,
  }) : null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [read, setRead] = useState(false);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "remove">("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (typeof shelf.read === "boolean") return;
    const controller = new AbortController();
    Api.getBook(shelf.id, controller.signal)
      .then((b) => {
        if (controller.signal.aborted) return;
        if (!b) return setError("Could not load this book.");
        setBook(b);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(parseApiError(e, "Could not load this book.").message);
      });
    return () => controller.abort();
  }, [shelf.id, shelf.read]);

  const color = normalizeColor(book?.coverColor ?? shelf.color);
  const title = book?.title || shelf.title;

  const startEdit = () => { setRead(!!book?.read); setCaption(book?.caption ?? ""); setEditing(true); };

  const save = async () => {
    if (!book) return;
    setBusy("save");
    try {
      await Api.editBook({ bookId: shelf.id, caption, read });
      onSaved(shelf.id, caption, !!book.read, read);
      setBook({ ...book, read, caption });
      setEditing(false);
      toast("Book updated.", "success");
    } catch (e) {
      toast(parseApiError(e, "Could not save changes.").message, "error");
    } finally { setBusy(""); }
  };

  const remove = async () => {
    setBusy("remove");
    try {
      await Api.removeBook(shelf.id);
      onRemoved(shelf.id, !!book?.read);
      toast(`Removed “${title}” from your shelf.`, "success");
      onClose();
    } catch (e) {
      toast(parseApiError(e, "Could not remove the book.").message, "error");
      setBusy("");
    }
  };

  return (
    <Modal label={title} onClose={onClose}>
      <div className="book-detail">
        <Cover key={book?.coverUrl ?? shelf.coverUrl} url={book?.coverUrl ?? shelf.coverUrl} color={color} title={title} />
        <div className="book-detail__info">
          <h2 className="book-detail__title">{title}</h2>
          <p className="muted">{authorsText(book?.authors ?? shelf.authors)}</p>
          {!book && !error && <p className="loading-row"><Spinner /> Loading details…</p>}
          {error && <p className="error-text" role="alert">{error}</p>}
          {book && (
            <>
              <dl className="facts">
                <dt>Published</dt><dd>{yearText(book.publishYear)}</dd>
                <dt>Pages</dt><dd>{book.numberOfPages ?? "—"}</dd>
                <dt>Status</dt><dd>{book.read ? <span className="badge badge--read">Read</span> : <span className="badge">Not read yet</span>}</dd>
                <dt>Colour</dt><dd><Swatch color={color} /></dd>
              </dl>
              {editing ? (
                <div className="edit-box">
                  <label className="check"><input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} /> Read</label>
                  <label htmlFor="book-caption" className="label">Personal caption</label>
                  <textarea id="book-caption" rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} />
                </div>
              ) : (
                <blockquote className="book-caption">{book.caption || <em className="muted">No personal caption.</em>}</blockquote>
              )}
            </>
          )}
        </div>
      </div>
      <div className="modal__actions">
        {confirming ? (
          <>
            <span className="confirm-text">Remove this book from your shelf?</span>
            <button className="btn btn--danger" onClick={remove} disabled={!!busy}>{busy === "remove" ? <Spinner /> : "Yes, remove"}</button>
            <button className="btn btn--ghost" onClick={() => setConfirming(false)} disabled={!!busy}>Keep it</button>
          </>
        ) : editing ? (
          <>
            <button className="btn btn--primary" onClick={save} disabled={!!busy}>{busy === "save" ? <Spinner /> : "Save"}</button>
            <button className="btn btn--ghost" onClick={() => setEditing(false)} disabled={!!busy}>Cancel</button>
          </>
        ) : (
          <>
            {book && <button className="btn" onClick={startEdit}>Edit</button>}
            {book && <button className="btn btn--danger-ghost" onClick={() => setConfirming(true)}>Remove</button>}
            <span className="spacer" />
            <button className="btn btn--ghost" onClick={onClose}>Close</button>
          </>
        )}
      </div>
    </Modal>
  );
}

/** Public popup: summary only (get-book is protected). */
export function SummaryModal({ shelf, onClose }: { shelf: ShelfBook; onClose: () => void }) {
  const color = normalizeColor(shelf.color);
  return (
    <Modal label={shelf.title} onClose={onClose}>
      <div className="book-detail">
        <Cover url={shelf.coverUrl} color={color} title={shelf.title} />
        <div className="book-detail__info">
          <h2 className="book-detail__title">{shelf.title}</h2>
          <p className="muted">{authorsText(shelf.authors)}</p>
          <dl className="facts">
            <dt>Published</dt><dd>{yearText(shelf.publishYear)}</dd>
            <dt>Pages</dt><dd>{shelf.numberOfPages ?? "—"}</dd>
            <dt>Status</dt><dd>{shelf.read == null ? "—" : shelf.read ? <span className="badge badge--read">Read</span> : <span className="badge">Not read yet</span>}</dd>
            <dt>Colour</dt><dd><Swatch color={color} /></dd>
          </dl>
          <blockquote className="book-caption">{shelf.caption || <em className="muted">No personal caption.</em>}</blockquote>
        </div>
      </div>
      <div className="modal__actions"><span className="spacer" /><button className="btn btn--ghost" onClick={onClose}>Close</button></div>
    </Modal>
  );
}
