import type { ReactNode } from "react";
import { Brand } from "./Brand";

export function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <main className="auth">
      <div className="auth__card">
        <div className="auth__brand"><Brand /></div>
        <h1 className="auth__title">{title}</h1>
        {subtitle && <p className="auth__sub">{subtitle}</p>}
        {children}
        {footer && <div className="auth__footer">{footer}</div>}
      </div>
    </main>
  );
}
