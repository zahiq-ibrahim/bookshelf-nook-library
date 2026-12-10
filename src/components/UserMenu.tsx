import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { clearToken } from "@/lib/api";

export function UserMenu({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        trigger.current?.focus();
      } else if (ref.current?.contains(e.target as Node)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const logout = () => { clearToken(); navigate({ to: "/login", replace: true }); };
  return (
    <div className="usermenu" ref={ref}>
      <button ref={trigger} className="usermenu__btn" aria-label="Account" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="usermenu__avatar" aria-hidden>{(email || "?")[0].toUpperCase()}</span>
        <span className="usermenu__email">{email ?? "Account"}</span>
        <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <div className="usermenu__pop">
          <p className="usermenu__who">Signed in as<br /><strong>{email ?? "…"}</strong></p>
          <button className="usermenu__item" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  );
}
