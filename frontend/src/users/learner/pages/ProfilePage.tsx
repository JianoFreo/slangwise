import { Link } from "react-router";
import { Card, Loading, PageTitle, ProgressBar, cx, Empty } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import { useLearner } from "../Learner";

const LEVELS = ["Turista", "Balikbayan", "Kapitbahay", "Barkada", "Pinoy na Pinoy"];

export default function ProfilePage() {
  const { profile } = useLearner();
  if (!profile) return <Loading />;
  const { user, level, badges, certificates, stats } = profile;
  return (
    <div className="space-y-6">
      <PageTitle title={user.display_name ?? user.username} subtitle={`@${user.username}`} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <div className="flex items-center gap-4">
            <Mascot size={72} mood="happy" />
            <div className="flex-1">
              <p className="text-sm font-bold text-stone-500">Level</p>
              <p className="font-display text-3xl font-extrabold">{level.name}</p>
              <ProgressBar value={level.progress} tone="sun" className="mt-2" />
              <p className="mt-1 text-xs font-bold text-stone-500">{level.next_level ? `${level.xp_to_next} XP to ${level.next_level}` : "Max level!"}</p>
            </div>
          </div>
          <ol className="mt-4 flex flex-wrap gap-1.5" aria-label="Levels">
            {LEVELS.map((l) => <li key={l} className={cx("rounded-full px-2.5 py-1 text-xs font-extrabold", l === level.name ? "bg-jeep-500 text-white" : "bg-stone-100 text-stone-500")}>{l}</li>)}
          </ol>
        </Card>
        <Card className="grid grid-cols-2 gap-3 text-center">
          <div><p className="font-display text-3xl font-extrabold text-amber-600">⭐{user.xp}</p><p className="text-xs font-bold text-stone-500">XP</p></div>
          <div><p className="font-display text-3xl font-extrabold text-orange-600">🔥{user.streak_days}</p><p className="text-xs font-bold text-stone-500">Tuloy-tuloy</p></div>
          <div><p className="font-display text-2xl font-extrabold">{stats.lessons_completed}</p><p className="text-xs font-bold text-stone-500">Lessons</p></div>
          <div><p className="font-display text-2xl font-extrabold">{stats.avg_tunog_tao || "—"}</p><p className="text-xs font-bold text-stone-500">Avg Tunog Tao</p></div>
        </Card>
      </div>

      <section>
        <h2 className="mb-3 font-display text-2xl font-extrabold">Certificates</h2>
        {certificates.length === 0 ? <Empty title="Wala pa">Finish a course to get certified.</Empty> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {certificates.map((c) => (
              <Link key={c.certificate_id} to={`/cert/${c.certificate_id}`} className="flex items-center gap-3 rounded-3xl border-2 border-banig-500 bg-emerald-50 p-4 hover:shadow-md">
                <span className="text-4xl" aria-hidden>{c.cover_emoji}</span>
                <div><p className="font-extrabold">{c.title}</p><p className="text-sm text-stone-600">{c.course_title} · score {c.final_score}</p></div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl font-extrabold">Badges</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {badges.map((b) => (
            <div key={b.badge_code} className={cx("rounded-3xl border-2 p-3 text-center", b.earned ? "border-sun-400 bg-sun-50" : "border-stone-200 bg-white opacity-50 grayscale")}>
              <p className="text-4xl" aria-hidden>{b.emoji}</p>
              <p className="font-extrabold">{b.name}</p>
              <p className="text-xs text-stone-600">{b.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
