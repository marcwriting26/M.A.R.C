import type { ReactNode } from "react";
import { BookOpen, LogOut, Mail, type LucideIcon } from "lucide-react";

export function Brand() {
  return <div className="brand">MARC</div>;
}
export function Support() {
  return (
    <a className="support-link" href="mailto:marcwriting26@gmail.com">
      <Mail size={18} aria-hidden="true" />
      Contact support
    </a>
  );
}
export type NavItem = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
};
export function PortalLayout({
  children,
  owner = false,
  name,
  items,
  signOut,
}: {
  children: ReactNode;
  owner?: boolean;
  name: string;
  items: NavItem[];
  signOut: () => void;
}) {
  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Brand />
          <p className="eyebrow">
            {owner ? "COURSE OWNER" : "WRITING ACADEMY"}
          </p>
        </div>
        <nav aria-label={owner ? "Owner navigation" : "Student navigation"}>
          {items.map(({ label, icon: Icon, onClick, active, disabled }) => (
            <button
              key={label}
              className={active ? "active" : ""}
              aria-current={active ? "page" : undefined}
              disabled={disabled}
              onClick={onClick}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-support">
          <p>
            A little support,
            <br />a long way forward.
          </p>
          <Support />
        </div>
      </aside>
      <main className="workspace" id="main-content" tabIndex={-1}>
        <header className="workspace-header">
          <span className="desktop-label">
            {owner ? "Owner workspace" : "Your learning space"}
          </span>
          <div className="mobile-brand">
            <Brand />
          </div>
          <div className="account-actions">
            <span className="account-name">{name}</span>
            <button className="text-button" onClick={signOut}>
              <LogOut size={18} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
export function EmptyState({
  title,
  children,
  icon: Icon = BookOpen,
}: {
  title: string;
  children: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <section className="panel empty-state">
      <span className="empty-icon">
        <Icon size={28} aria-hidden="true" />
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  );
}
