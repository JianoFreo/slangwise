import { useParams, Link } from "react-router";
import { useApi } from "../lib/useApi";
import type { Certificate } from "../interface";
import { Button, Loading } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";
import { useState } from "react";
import { Check, GraduationCap, Share2 } from "lucide-react";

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
    <div className="min-h-screen bg-dots">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Link to="/" className="mb-8 inline-block"><Logo small /></Link>
        {loading && <Loading />}
        {!loading && (error || !c) && (
          <div className="rounded-2xl bg-white p-8 text-center shadow-soft"><Mascot size={80} mood="sad" className="mx-auto" /><p className="mt-3 font-display text-2xl font-bold">Certificate not found</p><p className="text-stone-500">Check the link and try again.</p></div>
        )}
        {c && (
          <>
            <article className="relative animate-pop overflow-hidden rounded-3xl bg-white p-8 text-center shadow-pop ring-1 ring-stone-200 sm:p-12" aria-label="Certificate">
              <div aria-hidden className="absolute inset-3 rounded-2xl border border-stone-200" />
              <div aria-hidden className="absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-brand-200/50 blur-3xl" />
              <div className="relative">
                <p className="text-[11px] font-semibold tracking-[0.3em] text-stone-400 uppercase">Certificate of completion</p>
                <span className="mx-auto mt-6 grid size-16 place-items-center rounded-2xl bg-brand-600 text-white shadow-lift"><GraduationCap className="size-8" aria-hidden /></span>
                <p className="mt-6 text-stone-500">This certifies that</p>
                <p className="mt-1 font-display text-4xl font-bold sm:text-5xl">{c.display_name}</p>
                <p className="mt-4 text-stone-500">has earned the title</p>
                <p className="mt-1 font-display text-2xl font-bold text-brand-700 sm:text-3xl">{c.title}</p>
                <p className="mt-4 text-stone-600">for completing <span className="font-semibold">{c.course_title}</span> ({c.language_name})</p>
                <div className="mx-auto mt-8 grid max-w-sm grid-cols-2 divide-x divide-stone-200 border-t border-stone-200 pt-6">
                  <div><p className="font-display text-3xl font-bold text-emerald-600">{c.final_score}</p><p className="text-xs text-stone-500">Final score</p></div>
                  <div><p className="font-display text-lg font-bold">{new Date(c.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p><p className="text-xs text-stone-500">Issued</p></div>
                </div>
                <p className="mt-8 font-mono text-[11px] text-stone-400">{c.certificate_id}</p>
              </div>
            </article>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={share}>{copied ? <Check aria-hidden /> : <Share2 aria-hidden />}{copied ? "Link copied" : "Share"}</Button>
              <Link to="/signup"><Button variant="secondary">Learn with Slangwise</Button></Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
