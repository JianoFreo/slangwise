import { Link, Navigate } from "react-router";
import { Button } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";
import { homeFor } from "../lib/session";
import type { Role } from "../interface";

const EXAMPLES = [
  { textbook: "Ako ay nagagalak na makilala ka.", totoo: "Uy, nice to meet you!" },
  { textbook: "Hindi na ako pupunta, ako ay pagod na.", totoo: "d na q ppnta, pgod n tlga aq" },
  { textbook: "Mamaya na lamang.", totoo: "Mamaya na lang. (= probably never 😅)" },
];

export default function Landing() {
  const role = sessionStorage.getItem("role") as Role | null;
  if (role && sessionStorage.getItem("token")) return <Navigate to={homeFor(role)} replace />;
  return (
    <div className="min-h-screen">
      <div className="jeep-stripe" />
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Logo />
        <Link to="/login" className="font-bold text-stone-700 hover:underline">Login</Link>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <section className="grid items-center gap-8 py-8 md:grid-cols-2">
          <div>
            <h1 className="font-display text-5xl font-extrabold leading-[1.05] md:text-6xl">
              Filipino the way we <span className="text-jeep-500">actually</span> talk.
            </h1>
            <p className="mt-4 text-lg text-stone-700">
              Learn Taglish, casual Tagalog and Bisaya from real situations: jeepney rides, sari-sari stores, the barkada GC.
              No more “Ako ay nagagalak.”
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/signup"><Button size="lg">Start learning, free</Button></Link>
              <Link to="/login"><Button size="lg" variant="secondary">I have an account</Button></Link>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4">
            <Mascot size={150} mood="happy" className="animate-wiggle" />
            <div className="w-full space-y-3">
              {EXAMPLES.map((e) => (
                <div key={e.textbook} className="grid grid-cols-2 overflow-hidden rounded-2xl border-2 border-stone-200 bg-white text-sm">
                  <div className="bg-stone-50 p-3"><p className="text-xs font-extrabold uppercase text-stone-400">Textbook</p><p className="text-stone-500 line-through decoration-jeep-500/60">{e.textbook}</p></div>
                  <div className="p-3"><p className="text-xs font-extrabold uppercase text-banig-600">Totoo</p><p className="font-bold">{e.totoo}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="grid gap-4 md:grid-cols-3">
          {[
            ["🛺", "Real-situation courses", "Survive Manila in 7 days, chat with Tita Baby, beat the boss and get certified."],
            ["🎛️", "Translator Studio", "Dial the register and the spelling: from Lolo CAPS to Gen Z. Plus the “Tunog AI ba?” detector."],
            ["🗳️", "Built by real speakers", "Every phrase is reviewed by native speakers. Disagree? Hit “Hindi ganyan magsalita.”"],
          ].map(([icon, t, d]) => (
            <div key={t} className="rounded-3xl border-2 border-stone-200 bg-white p-5">
              <div className="text-3xl" aria-hidden>{icon}</div>
              <h2 className="mt-2 font-display text-xl font-extrabold">{t}</h2>
              <p className="text-stone-600">{d}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
