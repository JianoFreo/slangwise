import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, Command, LogOut, MoreHorizontal, Search } from "lucide-react";
import { Logo } from "./Mascot";
import { cx, Toaster } from "./ui";
import { currentUser, logout } from "../lib/session";

export interface NavItem<T extends string> { page: T; label: string; icon: ReactNode; mobile?: boolean }

function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

/** Role shell: sidebar on desktop, bottom tab bar on mobile, Ctrl/Cmd+K quick switcher. ?page= routing is done by the caller. */
export default function RoleShell<T extends string>({
  nav, page, onNavigate, children, badge,
}: { nav: NavItem<T>[]; page: T; onNavigate: (p: T) => void; children: ReactNode; badge?: ReactNode }) {
  const user = currentUser();
  const name = user?.display_name ?? user?.username ?? "You";
  const primary = nav.filter((n) => n.mobile !== false);
  const mobileNav = primary.slice(0, primary.length > 5 ? 4 : 5);
  const overflow = nav.filter((n) => !mobileNav.includes(n));
  const [palette, setPalette] = useState(false);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const navigate = (p: T) => { onNavigate(p); setMore(false); setPalette(false); };

  return (
    <div className="min-h-screen md:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/80 bg-white/70 backdrop-blur md:flex">
        <div className="flex h-16 items-center px-5">
          <Link to="/" aria-label="Slangwise home" className="rounded-lg"><Logo small /></Link>
        </div>
        <button
          onClick={() => setPalette(true)}
          className="mx-3 mb-3 flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-500 shadow-soft transition hover:border-stone-300 hover:text-ink"
        >
          <Search className="size-4" aria-hidden />
          <span className="flex-1 text-left">Jump to...</span>
          <kbd className="flex items-center gap-0.5 rounded-md border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] font-medium text-stone-500"><Command className="size-3" aria-hidden />K</kbd>
        </button>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Main">
          {nav.map((n) => {
            const on = page === n.page;
            return (
              <button
                key={n.page} onClick={() => navigate(n.page)} aria-current={on ? "page" : undefined}
                className={cx("group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition [&_svg]:size-[18px]",
                  on ? "bg-brand-50 text-brand-700" : "text-stone-600 hover:bg-stone-100 hover:text-ink")}
              >
                <span aria-hidden className={cx("transition-transform group-hover:scale-110", on ? "text-brand-600" : "text-stone-400 group-hover:text-stone-600")}>{n.icon}</span>
                {n.label}
                {on && <span aria-hidden className="absolute right-3 size-1.5 rounded-full bg-brand-500" />}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-stone-200/80 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-xs font-semibold text-white">{initials(name)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="truncate text-xs text-stone-500 capitalize">{sessionStorage.getItem("role") ?? ""}</p>
            </div>
            <button onClick={logout} aria-label="Log out" title="Log out" className="grid size-9 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-rose-600">
              <LogOut className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-paper/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 md:h-16 md:px-8">
          <Link to="/" aria-label="Slangwise home" className="md:hidden"><Logo small /></Link>
          <div className="ml-auto flex items-center gap-2">
            {badge}
            <button onClick={() => setPalette(true)} aria-label="Search" className="grid size-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 md:hidden">
              <Search className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main key={page} className="mx-auto max-w-6xl animate-fade-up px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-12">{children}</main>

      {/* Mobile tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden" aria-label="Main mobile">
        <div className="flex">
          {mobileNav.map((n) => {
            const on = page === n.page;
            return (
              <button
                key={n.page} onClick={() => navigate(n.page)} aria-current={on ? "page" : undefined}
                className={cx("flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95",
                  on ? "text-brand-700" : "text-stone-500")}
              >
                <span aria-hidden className={cx("grid h-7 w-12 place-items-center rounded-full transition [&_svg]:size-5", on && "bg-brand-100")}>{n.icon}</span>
                {n.label}
              </button>
            );
          })}
          {overflow.length > 0 && (
            <button onClick={() => setMore(true)} aria-expanded={more} className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-stone-500">
              <span aria-hidden className={cx("grid h-7 w-12 place-items-center rounded-full [&_svg]:size-5", overflow.some((n) => n.page === page) && "bg-brand-100 text-brand-700")}><MoreHorizontal /></span>
              More
            </button>
          )}
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-40 animate-fade-in bg-stone-950/30 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 animate-slide-up rounded-t-3xl bg-white p-4 pb-8 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-stone-200" aria-hidden />
            <div className="grid grid-cols-3 gap-2">
              {overflow.map((n) => (
                <button key={n.page} onClick={() => navigate(n.page)} className={cx("flex flex-col items-center gap-2 rounded-2xl p-3 text-xs font-medium transition active:scale-95 [&_svg]:size-5", page === n.page ? "bg-brand-50 text-brand-700" : "bg-stone-50 text-stone-700")}>
                  {n.icon}{n.label}
                </button>
              ))}
              <button onClick={logout} className="flex flex-col items-center gap-2 rounded-2xl bg-rose-50 p-3 text-xs font-medium text-rose-700 [&_svg]:size-5"><LogOut aria-hidden />Log out</button>
            </div>
          </div>
        </div>
      )}

      {palette && <Palette nav={nav} onPick={navigate} onClose={() => setPalette(false)} />}
      <Toaster />
    </div>
  );
}

function Palette<T extends string>({ nav, onPick, onClose }: { nav: NavItem<T>[]; onPick: (p: T) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const hits = nav.filter((n) => n.label.toLowerCase().includes(q.toLowerCase()));
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setI(0); }, [q]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(hits.length - 1, x + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
    else if (e.key === "Enter" && hits[i]) onPick(hits[i].page);
    else if (e.key === "Escape") onClose();
  };
  return (
    <div className="fixed inset-0 z-[60] flex animate-fade-in items-start justify-center bg-stone-950/40 p-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Jump to page" className="w-full max-w-md animate-pop overflow-hidden rounded-2xl bg-white shadow-pop">
        <div className="flex items-center gap-3 border-b border-stone-100 px-4">
          <Search className="size-5 text-stone-400" aria-hidden />
          <input
            ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            placeholder="Go to page..." aria-label="Go to page"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-stone-400"
          />
          <kbd className="rounded-md border border-stone-200 px-1.5 py-0.5 text-[11px] text-stone-500">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-stone-500">No page matches "{q}"</li>}
          {hits.map((n, k) => (
            <li
              key={n.page} role="option" aria-selected={k === i}
              onPointerEnter={() => setI(k)} onClick={() => onPick(n.page)}
              className={cx("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium [&_svg]:size-[18px]", k === i ? "bg-brand-50 text-brand-700" : "text-stone-700")}
            >
              <span aria-hidden className={k === i ? "text-brand-600" : "text-stone-400"}>{n.icon}</span>
              <span className="flex-1">{n.label}</span>
              {k === i && <ArrowRight className="size-4" aria-hidden />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
