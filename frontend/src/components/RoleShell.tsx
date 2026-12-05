import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "./Mascot";
import { cx } from "./ui";
import { currentUser, logout } from "../lib/session";

export interface NavItem<T extends string> { page: T; label: string; icon: string; mobile?: boolean }

/** Role shell: top bar on desktop, bottom tab bar on mobile, ?page= routing done by the caller. */
export default function RoleShell<T extends string>({
  nav, page, onNavigate, children, badge,
}: { nav: NavItem<T>[]; page: T; onNavigate: (p: T) => void; children: ReactNode; badge?: ReactNode }) {
  const user = currentUser();
  const mobileNav = nav.filter((n) => n.mobile !== false).slice(0, 5);
  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-30 border-b-2 border-stone-200 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5">
          <Link to="/" aria-label="Slangwise home"><Logo small /></Link>
          <nav className="hidden flex-1 gap-1 overflow-x-auto md:flex" aria-label="Main">
            {nav.map((n) => (
              <button
                key={n.page} onClick={() => onNavigate(n.page)} aria-current={page === n.page ? "page" : undefined}
                className={cx("whitespace-nowrap rounded-xl px-3 py-2 text-sm font-extrabold transition",
                  page === n.page ? "bg-sun-200 text-ink" : "text-stone-600 hover:bg-stone-900/5")}
              >
                <span aria-hidden className="mr-1">{n.icon}</span>{n.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {badge}
            <span className="hidden text-sm font-bold text-stone-600 sm:inline">{user?.display_name ?? user?.username}</span>
            <button onClick={logout} className="rounded-xl px-3 py-2 text-sm font-bold text-stone-600 hover:bg-stone-900/5">Logout</button>
          </div>
        </div>
        <div className="jeep-stripe" />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t-2 border-stone-200 bg-white md:hidden" aria-label="Main mobile">
        {mobileNav.map((n) => (
          <button
            key={n.page} onClick={() => onNavigate(n.page)} aria-current={page === n.page ? "page" : undefined}
            className={cx("flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold",
              page === n.page ? "text-jeep-600" : "text-stone-500")}
          >
            <span className="text-xl" aria-hidden>{n.icon}</span>{n.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
