import { useState } from "react";
import { setSfxEnabled, sfxEnabled } from "../../../lib/sfx";
import { Link } from "react-router";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import { updateStoredUser } from "../../../lib/session";
import type { Language, LearningGoal } from "../../../interface";
import { Award, BookCheck, ChevronRight, Flame, GraduationCap, Lock, MessageCircle, Sparkles, Volume2, VolumeX } from "lucide-react";
import { Card, CountUp, Empty, Field, Loading, ProgressBar, Select, cx, toast } from "../../../components/ui";
import { Avatar } from "../../../components/CourseCover";
import { useLearner } from "../Learner";

const LEVELS = ["Turista", "Balikbayan", "Kapitbahay", "Barkada", "Pinoy na Pinoy"];

const GOALS: { value: LearningGoal; label: string }[] = [
  { value: "family", label: "Talking with family" }, { value: "partner", label: "Talking with my partner" },
  { value: "travel", label: "Travel" }, { value: "work", label: "Work" },
  { value: "roots", label: "Reconnecting with my roots" }, { value: "fun", label: "Just for fun" },
];

/** What the learner studies and why: courses, chats and AI coaching all adapt to these. */
function LearningPreferences({ value, goal, onSaved }: { value: string | null; goal: LearningGoal | null; onSaved: () => void }) {
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const [saving, setSaving] = useState(false);
  const open = (langs.data?.languages ?? []).filter((l) => l.status !== "coming_soon");
  async function save(patch: { learning_language?: string; learning_goal?: LearningGoal }, message: string) {
    setSaving(true);
    try {
      const { data } = await api.patch("/api/learner/profile", patch);
      updateStoredUser(data.user);
      onSaved();
      toast.success(message);
    } catch (e) { toast.error(errMsg(e)); }
    finally { setSaving(false); }
  }
  return (
    <Card className="grid gap-4 p-6 sm:grid-cols-2">
      <Field label="Language you're learning" hint="Courses, chats and voting show this language first.">
        <Select value={value ?? ""} disabled={saving || langs.loading} onChange={(e) => {
          const code = e.target.value;
          if (code && code !== value) save({ learning_language: code }, `Now learning ${open.find((l) => l.language_code === code)?.name ?? code}`);
        }}>
          {!value && <option value="">Choose a language</option>}
          {open.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}{l.region ? ` (${l.region})` : ""}</option>)}
        </Select>
      </Field>
      <Field label="Why you're learning" hint="Feedback and examples are tuned to this.">
        <Select value={goal ?? ""} disabled={saving} onChange={(e) => {
          const g = e.target.value as LearningGoal;
          if (g && g !== goal) save({ learning_goal: g }, "Learning goal updated");
        }}>
          {!goal && <option value="">Choose a goal</option>}
          {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </Select>
      </Field>
      <SoundToggle />
    </Card>
  );
}

/** Sound effects on/off, saved in this browser. */
function SoundToggle() {
  const [on, setOn] = useState(sfxEnabled);
  return (
    <div className="flex items-center justify-between gap-4 border-t border-stone-100 pt-4 sm:col-span-2">
      <div className="flex items-center gap-3">
        {on ? <Volume2 className="size-5 text-brand-600" aria-hidden /> : <VolumeX className="size-5 text-stone-400" aria-hidden />}
        <div>
          <p id="sfx-label" className="text-sm font-semibold">Sound effects</p>
          <p className="text-xs text-stone-500">Dings for right answers, chat pings and a fanfare when you finish a lesson.</p>
        </div>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-labelledby="sfx-label"
        onClick={() => { setSfxEnabled(!on); setOn(!on); }}
        className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:ring-4 focus-visible:ring-brand-500/30 focus-visible:outline-none", on ? "bg-brand-600" : "bg-stone-300")}>
        <span className={cx("absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform", on && "translate-x-5")} />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const { profile, refreshProfile } = useLearner();
  if (!profile) return <Loading />;
  const { user, level, streak, badges, certificates, stats } = profile;
  const name = user.display_name ?? user.username;
  const li = LEVELS.indexOf(level.name);
  const earned = badges.filter((b) => b.earned).length;
  const STATS = [
    { icon: <Sparkles />, tint: "text-amber-500", value: user.xp, label: "Total XP" },
    { icon: <Flame />, tint: "text-orange-500", value: streak.current, label: streak.longest > streak.current ? `Day streak · best ${streak.longest}` : "Day streak" },
    { icon: <BookCheck />, tint: "text-emerald-600", value: stats.lessons_completed, label: "Lessons done" },
    { icon: <MessageCircle />, tint: "text-brand-600", value: stats.avg_tunog_tao || 0, label: "Avg. human score" },
  ];
  return (
    <div className="space-y-8">
      <div className="flex animate-fade-up items-center gap-4">
        <Avatar name={name} size={64} />
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{name}</h1>
          <p className="text-stone-500">@{user.username}</p>
        </div>
      </div>

      <LearningPreferences value={user.learning_language ?? null} goal={user.learning_goal ?? null} onSaved={refreshProfile} />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-stone-500">Current level</p>
              <p className="mt-1 font-display text-3xl font-bold">{level.name}</p>
            </div>
            <p className="text-sm text-stone-500">{level.next_level ? `${level.xp_to_next} XP to ${level.next_level}` : "Max level"}</p>
          </div>
          <ProgressBar value={level.progress} tone="brand" className="mt-4" />
          <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Levels">
            {LEVELS.map((l, i) => (
              <li key={l} aria-current={i === li ? "step" : undefined} className="flex flex-col items-center gap-2 text-center">
                <span className={cx("h-1.5 w-full rounded-full", i <= li ? "bg-brand-500" : "bg-stone-200")} />
                <span className={cx("text-[11px] leading-tight", i === li ? "font-semibold text-ink" : "text-stone-400")}>{l}</span>
              </li>
            ))}
          </ol>
        </Card>
        <div className="stagger grid grid-cols-2 gap-3">
          {STATS.map((s) => (
            <Card key={s.label} className="p-4">
              <span aria-hidden className={cx("[&_svg]:size-5", s.tint)}>{s.icon}</span>
              <p className="mt-2 font-display text-2xl font-bold"><CountUp value={s.value} /></p>
              <p className="text-xs text-stone-500">{s.label}</p>
            </Card>
          ))}
        </div>
      </div>

      <section>
        <h2 className="mb-3 font-display text-xl font-bold">Certificates</h2>
        {certificates.length === 0 ? <Empty title="No certificates yet" icon={<GraduationCap />}>Finish a course to earn one.</Empty> : (
          <div className="stagger grid gap-3 sm:grid-cols-2">
            {certificates.map((c) => (
              <Link key={c.certificate_id} to={`/cert/${c.certificate_id}`} className="group flex items-center gap-4 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><GraduationCap className="size-6" aria-hidden /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.title}</p><p className="truncate text-sm text-stone-500">{c.course_title} · score {c.final_score}</p></div>
                <ChevronRight className="size-5 text-stone-300 transition group-hover:translate-x-0.5" aria-hidden />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold">Badges</h2>
          <p className="text-sm text-stone-500 tabular-nums">{earned} of {badges.length}</p>
        </div>
        <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {badges.map((b) => (
            <div key={b.badge_code} title={b.description}
              className={cx("group rounded-2xl border p-4 transition duration-200", b.earned ? "border-amber-200 bg-white shadow-soft hover:-translate-y-0.5 hover:shadow-lift" : "border-dashed border-stone-200 bg-stone-50/60")}>
              <span className={cx("grid size-10 place-items-center rounded-full transition-transform group-hover:rotate-12", b.earned ? "bg-amber-400 text-white" : "bg-stone-200 text-stone-400")}>
                {b.earned ? <Award className="size-5" aria-hidden /> : <Lock className="size-4" aria-hidden />}
              </span>
              <p className={cx("mt-3 text-sm font-semibold", !b.earned && "text-stone-500")}>{b.name}</p>
              <p className="mt-0.5 text-xs text-stone-500">{b.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
