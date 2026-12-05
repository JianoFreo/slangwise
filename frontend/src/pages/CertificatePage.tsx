import { useParams, Link } from "react-router";
import { useApi } from "../lib/useApi";
import type { Certificate } from "../interface";
import { Button, Loading } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";
import { useState } from "react";

export default function CertificatePage() {
  const { id } = useParams();
  const { data, error, loading } = useApi<{ certificate: Certificate }>(`/api/public/cert/${id}`, [id]);
  const [copied, setCopied] = useState(false);
  const c = data?.certificate;
  const url = window.location.href;
  async function share() {
    if (navigator.share && c) { try { await navigator.share({ title: c.title, text: `${c.display_name} is ${c.title} on Slangwise!`, url }); return; } catch { /* fall back to copy */ } }
    await navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-sun-100 via-paper to-sky-50">
      <div className="jeep-stripe" />
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Link to="/" className="mb-6 inline-block"><Logo small /></Link>
        {loading && <Loading />}
        {!loading && (error || !c) && (
          <div className="rounded-3xl bg-white p-8 text-center"><Mascot size={80} mood="sad" className="mx-auto" /><p className="mt-3 font-display text-2xl font-extrabold">Certificate not found</p><p className="text-stone-600">Check the link and try again.</p></div>
        )}
        {c && (
          <>
            <article className="relative overflow-hidden rounded-[2rem] border-8 border-double border-sun-400 bg-white p-8 text-center shadow-xl" aria-label="Certificate">
              <div className="jeep-stripe absolute inset-x-0 top-0" />
              <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-stone-400">Slangwise Certificate</p>
              <div className="my-4 text-6xl" aria-hidden>{c.cover_emoji}</div>
              <p className="text-stone-500">This certifies that</p>
              <p className="font-display text-4xl font-extrabold">{c.display_name}</p>
              <p className="mt-2 text-stone-500">is officially</p>
              <p className="font-display text-3xl font-extrabold text-jeep-600">{c.title}</p>
              <p className="mt-3 text-stone-600">for completing <span className="font-bold">“{c.course_title}”</span> ({c.language_name})</p>
              <div className="mt-6 flex items-center justify-center gap-6">
                <div><p className="font-display text-4xl font-extrabold text-banig-600">{c.final_score}</p><p className="text-xs font-bold uppercase text-stone-400">Tunog Tao score</p></div>
                <Mascot size={72} mood="happy" />
                <div><p className="font-bold">{new Date(c.issued_at).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })}</p><p className="text-xs font-bold uppercase text-stone-400">Issued</p></div>
              </div>
              <p className="mt-6 font-mono text-xs text-stone-400">{c.certificate_id}</p>
            </article>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={share}>{copied ? "Link copied!" : "📣 Share"}</Button>
              <Link to="/signup"><Button variant="secondary">Learn Filipino with Slangwise</Button></Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
