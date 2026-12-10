import { memo, useState, type ReactNode } from "react";
import { BookOpen } from "lucide-react";
import type { ShelfBook, ShelfLibrary } from "@/lib/books";
import { Spine } from "./Spine";

const BOOKS_PER_BATCH = 60;

export function Bookshelf({
  library, onOpen, captionSlot, actions, searchSlot, emptySlot, lastAddedBookId,
}: {
  library: ShelfLibrary;
  onOpen: (book: ShelfBook) => void;
  captionSlot?: ReactNode;
  actions?: ReactNode;
  searchSlot?: ReactNode;
  emptySlot: ReactNode;
  lastAddedBookId?: string;
}) {
  return (
    <>
      <header className="library-head">
        <div className="library-head__title">
          <h1>{library.libraryName}</h1>
          <dl className="library-head__stats">
            <div>
              <dt>Total books</dt>
              <dd>{library.totalBooks}</dd>
            </div>
            <div>
              <dt>Books read</dt>
              <dd>{library.booksRead}</dd>
            </div>
          </dl>
        </div>
        {actions && <div className="library-head__actions">{actions}</div>}
        {(captionSlot || library.caption) && (
          <div className="library-head__caption">
            {captionSlot ?? <p className="caption-text">{library.caption}</p>}
          </div>
        )}
      </header>
      {searchSlot}
      <section className="shelves" aria-labelledby="shelves-heading">
        <h2 id="shelves-heading">On the shelf</h2>
        {library.books.length ? <SpineList books={library.books} onOpen={onOpen} lastAddedBookId={lastAddedBookId} /> : (
          <div className="shelves__empty">
            <BookOpen size={26} aria-hidden />
            {emptySlot}
          </div>
        )}
      </section>
    </>
  );
}

const SpineList = memo(function SpineList({
  books, onOpen, lastAddedBookId,
}: {
  books: ShelfBook[];
  onOpen: (book: ShelfBook) => void;
  lastAddedBookId?: string;
}) {
  const [visible, setVisible] = useState(BOOKS_PER_BATCH);
  return (
    <>
      <ul className="shelves__books" aria-label="Books on the shelf" role="list">
        {books.slice(0, visible).map((book) => (
          <li key={book.id}><Spine book={book} onOpen={onOpen} isNew={book.id === lastAddedBookId} /></li>
        ))}
      </ul>
      {visible < books.length && (
        <button className="btn shelves__more" onClick={() => setVisible((count) => count + BOOKS_PER_BATCH)}>
          Show more books ({books.length - visible})
        </button>
      )}
    </>
  );
});
