import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { Language } from "../../../interface";
import { Button, Card, ErrorNote, Field, Loading, PageTitle, Pill, Select } from "../../../components/ui";

interface RowError { row: number; message: string }
interface Preview { row_count: number; valid_count: number; errors: RowError[]; sample: Record<string, unknown>[] }
interface ImportReport {
  import_id: string; filename: string; format: string; row_count: number; accepted_count: number; rejected_count: number;
  errors: RowError[]; imported_by_name: string | null; created_at: string; approved_since: number;
}
const MAX_BYTES = 1_500_000;
const TEMPLATE = "language_code,text,standard_form,meaning_en,register,spelling_style,category,context,tags,slang_status\r\n" +
  "tl-taglish,Sana all,Sana lahat,I wish everyone had that,genz,casual_chat,slang,Reply when someone flexes,gc|meme,current\r\n";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ImportsPage() {
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const history = useApi<{ imports: ImportReport[] }>("/api/admin/imports");
  const [file, setFile] = useState<{ filename: string; format: "csv" | "json"; content: string } | null>(null);
  const [defaultLang, setDefaultLang] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState<"preview" | "confirm" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [exportLang, setExportLang] = useState("");
  const [exporting, setExporting] = useState<string | null>(null);

  async function pick(f: File | undefined) {
    setPreview(null); setDone(null); setError(null);
    if (!f) return setFile(null);
    if (f.size > MAX_BYTES) return setError("File is too big (max 1.5 MB). Split it into smaller files.");
    const format = /\.csv$/i.test(f.name) ? "csv" : /\.(json|jsonl)$/i.test(f.name) ? "json" : null;
    if (!format) return setError("Use a .csv, .json or .jsonl file.");
    setFile({ filename: f.name, format, content: await f.text() });
  }
  const body = () => ({ ...file!, ...(defaultLang ? { default_language_code: defaultLang } : {}) });
  async function runPreview() {
    setBusy("preview"); setError(null);
    try { setPreview((await api.post<Preview>("/api/admin/imports/preview", body())).data); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  }
  async function confirm() {
    setBusy("confirm"); setError(null);
    try {
      const { data } = await api.post<{ import: ImportReport & { inserted: number } }>("/api/admin/imports", body());
      setDone(`${data.import.import_id}: ${data.import.inserted} rows added to the review queue, ${data.import.rejected_count} skipped.`);
      setPreview(null); setFile(null); history.reload();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  }
  async function exportData(format: "csv" | "jsonl") {
    setExporting(format); setError(null);
    try {
      const q = new URLSearchParams({ format, ...(exportLang ? { language_code: exportLang } : {}) });
      const r = await api.get(`/api/admin/export?${q}`, { responseType: "blob" });
      download(r.data as Blob, `slangwise-${exportLang || "all"}-${new Date().toISOString().slice(0, 10)}.${format}`);
    } catch (e) { setError(errMsg(e)); } finally { setExporting(null); }
  }

  const languages = langs.data?.languages ?? [];
  return (
    <div className="space-y-4">
      <PageTitle title="Import & export" subtitle="Imported rows always land in the review queue first. Exports contain approved data only." />
      <ErrorNote message={error} />
      {done && <Card className="border-emerald-500 bg-emerald-50 font-semibold">{done}</Card>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold">Import</h2>
          <input type="file" accept=".csv,.json,.jsonl" aria-label="Choose file" onChange={(e) => pick(e.target.files?.[0])}
            className="block w-full text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-amber-400 file:px-4 file:py-2 file:font-semibold" />
          <Field label="Default language (for rows without language_code)">
            <Select value={defaultLang} onChange={(e) => { setDefaultLang(e.target.value); setPreview(null); }}>
              <option value="">None (required per row)</option>{languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!file} loading={busy === "preview"} onClick={runPreview}>Preview</Button>
            <Button variant="ghost" onClick={() => download(new Blob([TEMPLATE], { type: "text/csv" }), "slangwise-template.csv")}>CSV template</Button>
          </div>
          <p className="text-xs text-stone-500">Columns: language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags (separated by |), slang_status. JSON: an array of objects or one object per line.</p>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold">Export approved data</h2>
          <Field label="Language">
            <Select value={exportLang} onChange={(e) => setExportLang(e.target.value)}>
              <option value="">All languages</option>{languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}
            </Select>
          </Field>
          <div className="flex gap-2">
            <Button variant="secondary" loading={exporting === "csv"} onClick={() => exportData("csv")}>Download CSV</Button>
            <Button variant="secondary" loading={exporting === "jsonl"} onClick={() => exportData("jsonl")}>Download JSONL</Button>
          </div>
        </Card>
      </div>

      {preview && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold">Preview: {file?.filename}</h2>
            <Pill tone="emerald">{preview.valid_count} valid</Pill>
            <Pill tone={preview.errors.length ? "rose" : "stone"}>{preview.row_count - preview.valid_count} with problems</Pill>
          </div>
          {preview.errors.length > 0 && (
            <div className="max-h-64 overflow-y-auto rounded-2xl border border-rose-100">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-rose-50 text-left text-xs font-medium text-stone-500"><tr><th className="p-2">Row</th><th className="p-2">Problem</th></tr></thead>
                <tbody>{preview.errors.map((e, i) => <tr key={i} className="border-t border-rose-100"><td className="p-2 font-mono">{e.row}</td><td className="p-2">{e.message}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          {preview.sample.length > 0 && (
            <div className="overflow-x-auto">
              <p className="mb-1 text-xs font-semibold uppercase text-stone-500">First valid rows</p>
              <table className="w-full text-sm">
                <thead className="text-left text-xs font-medium text-stone-500"><tr><th className="p-1">Lang</th><th className="p-1">Text</th><th className="p-1">Meaning</th><th className="p-1">Category</th></tr></thead>
                <tbody>{preview.sample.map((r, i) => <tr key={i} className="border-t border-stone-100"><td className="p-1 font-mono text-xs">{String(r.language_code)}</td><td className="p-1 font-semibold">{String(r.text)}</td><td className="p-1">{String(r.meaning_en ?? "")}</td><td className="p-1">{String(r.category)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <Button disabled={!preview.valid_count} loading={busy === "confirm"} onClick={confirm}>Import {preview.valid_count} rows to review queue</Button>
        </Card>
      )}

      <section>
        <h2 className="mb-2 font-display text-xl font-semibold">Import history</h2>
        {history.loading ? <Loading /> : (
          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500"><tr><th className="p-2">Import</th><th className="p-2">File</th><th className="p-2">Rows</th><th className="p-2">Accepted</th><th className="p-2">Rejected</th><th className="p-2">Approved since</th><th className="p-2">By</th></tr></thead>
              <tbody>
                {(history.data?.imports ?? []).map((i) => (
                  <tr key={i.import_id} className="border-t border-stone-100">
                    <td className="p-2 font-mono text-xs">{i.import_id}<br /><span className="text-stone-400">{new Date(i.created_at).toLocaleString()}</span></td>
                    <td className="p-2">{i.filename}</td><td className="p-2">{i.row_count}</td>
                    <td className="p-2 font-semibold text-emerald-600">{i.accepted_count}</td><td className="p-2 text-brand-700">{i.rejected_count}</td>
                    <td className="p-2">{i.approved_since}</td><td className="p-2">{i.imported_by_name}</td>
                  </tr>
                ))}
                {!history.data?.imports.length && <tr><td colSpan={7} className="p-4 text-center text-stone-500">No imports yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
