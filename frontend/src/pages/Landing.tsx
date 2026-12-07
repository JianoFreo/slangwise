import { useEffect, useState, type PointerEvent } from "react";
import { Link, Navigate } from "react-router";
import { ArrowRight, BookOpen, Check, MessagesSquare, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { Button, cx } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";
import { appPath, homeFor } from "../lib/session";
import type { Role } from "../interface";

const PHRASES = [
  {
    en: "I'm not going anymore, I'm really tired.",
    styles: {
      Textbook: "Hindi na ako pupunta, ako ay pagod na.",
      Casual: "Di na ako pupunta, pagod na talaga ako.",
      Texting: "d na q ppnta, pgod n tlga aq",
      "Gen Z": "skip muna ako bes, drained na me fr",
    },
  },
  {
    en: "Nice to meet you!",
    styles: {
      Textbook: "Ako ay nagagalak na makilala ka.",
      Casual: "Uy, nice to meet you!",
      Texting: "uy nice 2 meet u!!",
      "Gen Z": "omg hiii nice to meet u",
    },
  },
  {
    en: "Let's eat later.",
    styles: {
      Textbook: "Kumain tayo mamaya.",
      Casual: "Kain tayo mamaya.",
      Texting: "kain tau mmya",
      "Gen Z": "lafang later? g?",
    },
  },
] as const;
type Style = keyof (typeof PHRASES)[number]["styles"];
const STYLES: Style[] = ["Textbook", "Casual", "Texting", "Gen Z"];

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Types text out letter by letter; restarts whenever the text changes. */
function Typed({ text, className }: { text: string; className?: string }) {
  const [n, setN] = useState(() => (reduceMotion() ? text.length : 0));
  useEffect(() => {
    if (reduceMotion()) { setN(text.length); return; }
    setN(0);
    const t = window.setInterval(() => setN((x) => (x >= text.length ? (window.clearInterval(t), x) : x + 1)), 28);
    return () => window.clearInterval(t);
  }, [text]);
  return (
    <p aria-live="polite" aria-label={text} className={className}>
      <span aria-hidden className={n < text.length ? "caret" : undefined}>{text.slice(0, n)}</span>
    </p>
  );
}

/** Adds .in to every [data-reveal] element once it scrolls into view. */
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** Feeds the cursor position to .spotlight cards. */
function spot(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
}

function Demo() {
  const [p, setP] = useState(0);
  const [s, setS] = useState<Style>("Casual");
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => setS((cur) => STYLES[(STYLES.indexOf(cur) + 1) % STYLES.length]), 2200);
    return () => window.clearInterval(t);
  }, [auto]);
  const phrase = PHRASES[p];
  const pick = (x: Style) => { setAuto(false); setS(x); };
  return (
    <div className="relative">
      <div aria-hidden className="blob absolute -inset-6 -z-10 rounded-[2.5rem] bg-linear-to-br from-brand-200/60 via-brand-100/30 to-transparent blur-2xl" />
      <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-lift sm:p-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold tracking-wide text-stone-400 uppercase">Try it</p>
          <div className="flex gap-1">
            {PHRASES.map((_, i) => (
              <button key={i} onClick={() => { setP(i); setAuto(false); }} aria-label={`Example ${i + 1}`} aria-pressed={p === i}
                className={cx("h-1.5 rounded-full transition-all", p === i ? "w-6 bg-brand-600" : "w-1.5 bg-stone-300 hover:bg-stone-400")} />
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm text-stone-500">English</p>
        <p className="font-medium">{phrase.en}</p>

        <div role="radiogroup" aria-label="Style" className="mt-5 flex flex-wrap gap-1.5">
          {STYLES.map((x) => (
            <button key={x} role="radio" aria-checked={s === x} onClick={() => pick(x)}
              className={cx("rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition active:scale-95",
                s === x ? "bg-ink text-white ring-ink" : "bg-white text-stone-600 ring-stone-200 hover:ring-stone-300")}>
              {x}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-2xl bg-stone-50 p-4">
          <p className="text-sm text-stone-500">Filipino, {s.toLowerCase()}</p>
          <Typed text={phrase.styles[s]} className={cx("mt-1 min-h-[2lh] font-display text-2xl font-bold leading-snug transition-colors", s === "Textbook" ? "text-stone-400 line-through decoration-stone-300" : "text-ink")} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Mascot size={40} mood={s === "Textbook" ? "chill" : "happy"} className="animate-float" />
          <p className="text-sm text-stone-500">{s === "Textbook" ? "Correct, but nobody talks like this." : "This is how people actually say it."}</p>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const role = sessionStorage.getItem("role") as Role | null;
  const [scrolled, setScrolled] = useState(false);
  useReveal();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (role && sessionStorage.getItem("token")) return <Navigate to={homeFor(role)} replace />;
  return (
    <div className="relative isolate min-h-screen overflow-x-hidden">
      <header className={cx("sticky top-0 z-20 border-b bg-paper/80 backdrop-blur-md transition-[border-color,box-shadow] duration-300", scrolled ? "border-stone-200/80 shadow-soft" : "border-transparent")}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Logo small />
          <nav className="flex items-center gap-1">
            <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
            <Link to="/signup"><Button size="sm">Get started</Button></Link>
          </nav>
        </div>
      </header>

      <main>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] overflow-hidden">
          <div className="blob absolute -top-24 -left-20 size-[420px] rounded-full bg-brand-200/40 blur-3xl" />
          <div className="blob-slow absolute top-10 right-[-120px] size-[380px] rounded-full bg-amber-100/60 blur-3xl" />
          <div className="absolute inset-0 bg-dots [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        </div>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-20 md:grid-cols-[1.1fr_1fr] md:px-8 md:pt-20">
          <div>
            <span className="inline-flex animate-fade-up items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-stone-600 ring-1 ring-stone-200">
              <Sparkles className="size-3.5 text-brand-600" aria-hidden />AI tutor, reviewed by native speakers
            </span>
            <h1 className="mt-5 max-w-[14ch] font-display text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl lg:text-7xl">
              {["Speak", "Filipino", "like", "a"].map((w, i) => (
                <span key={w}><span className="word"><span style={{ ["--i" as string]: i }}>{w}</span></span>{" "}</span>
              ))}
              <span className="word"><span style={{ ["--i" as string]: 4 }}><span className="text-shimmer">local</span>.</span></span>
            </h1>
            <p className="mt-5 max-w-md animate-fade-up text-lg text-stone-600 [animation-delay:450ms]">
              Learn the language people actually use: in chats, at work and with family. Short lessons, real conversations, honest feedback.
            </p>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:550ms]">
              <Link to="/signup"><Button size="lg" className="group shine">Start free<ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden /></Button></Link>
              <Link to="/login"><Button size="lg" variant="secondary">I have an account</Button></Link>
            </div>
            <ul className="mt-8 flex animate-fade-up flex-wrap gap-x-6 gap-y-2 text-sm text-stone-500 [animation-delay:650ms]">
              {["Free to start", "5 minutes a day", "Certificate on completion"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-emerald-600" aria-hidden />{t}</li>
              ))}
            </ul>
          </div>
          <div className="animate-pop [animation-delay:300ms] [animation-fill-mode:both]"><Demo /></div>
        </section>

        <section className="border-t border-stone-200/70 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 md:px-8">
            <h2 data-reveal className="max-w-[20ch] font-display text-3xl font-bold sm:text-4xl">Everything you need to sound natural.</h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3 md:grid-rows-2">
              <div data-reveal onPointerMove={spot} className="spotlight group relative overflow-hidden rounded-3xl bg-ink p-7 text-white md:col-span-2 md:row-span-2" style={{ ["--d" as string]: "80ms" }}>
                <BookOpen className="size-7 text-brand-300" aria-hidden />
                <h3 className="mt-6 font-display text-2xl font-bold sm:text-3xl">Courses built around real situations</h3>
                <p className="mt-3 max-w-md text-white/70">Ordering food, meeting the family, small talk at work. Every course ends with a live conversation you have to win, then a certificate you can share.</p>
                <div className="mt-8 grid max-w-md gap-2">
                  {[["Ordering food", 1], ["Meeting the family", 0.6], ["Small talk at work", 0.25]].map(([t, v]) => (
                    <div key={t as string} className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10 transition group-hover:bg-white/10">
                      <div className="flex justify-between text-sm"><span>{t}</span><span className="text-white/50 tabular-nums">{Math.round((v as number) * 100)}%</span></div>
                      <div className="mt-2 h-1.5 rounded-full bg-white/10"><div className="bar h-full rounded-full bg-brand-400" style={{ ["--w" as string]: `${(v as number) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
              {[
                [<SlidersHorizontal key="s" />, "Translator Studio", "Turn any sentence formal, casual or texting-style, and check whether your own message sounds machine-written."],
                [<MessagesSquare key="m" />, "Practice chats", "Talk with AI characters and get line-by-line notes on what sounded natural."],
              ].map(([icon, t, d], i) => (
                <div key={t as string} data-reveal onPointerMove={spot} style={{ ["--d" as string]: `${200 + i * 120}ms`, ["--spot" as string]: "rgb(124 102 245 / 0.12)" }}
                  className="spotlight group/card rounded-3xl border border-stone-200 bg-white p-6 transition-[transform,box-shadow,opacity,filter] duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700 transition-transform duration-300 group-hover/card:scale-110 group-hover/card:-rotate-6 [&_svg]:size-5">{icon}</span>
                  <h3 className="mt-4 font-display text-lg font-bold">{t}</h3>
                  <p className="mt-1.5 text-sm text-stone-600">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 md:px-8">
          <div data-reveal className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-brand-600 p-8 text-white sm:flex-row sm:items-center sm:p-10">
            <div aria-hidden className="blob absolute -right-16 -bottom-24 size-72 rounded-full bg-white/10 blur-2xl" />
            <div>
              <h2 className="font-display text-3xl font-bold">Your first lesson takes 5 minutes.</h2>
              <p className="mt-2 flex items-center gap-1.5 text-white/80"><ShieldCheck className="size-4" aria-hidden />Every phrase is checked by native speakers.</p>
            </div>
            <Link to="/signup"><Button size="lg" variant="secondary" className="group shine">Create free account<ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden /></Button></Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-stone-200/70 py-8 text-center text-sm text-stone-500">Slangwise · <a className="hover:text-ink hover:underline" href={appPath("/privacy.html")}>Privacy Policy</a></footer>
    </div>
  );
}
