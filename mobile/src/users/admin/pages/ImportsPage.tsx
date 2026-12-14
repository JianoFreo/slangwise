import { useState } from "react";
import { View } from "react-native";
import { FileUp } from "lucide-react-native";
import type { Language } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { pickTextFile, shareTextFile } from "@/lib/files";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import { Button, Card, Empty, ErrorNote, Field, Loading, PageTitle, Pill, Row, Screen, Select, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";

interface RowError { row: number; message: string }
interface Preview { row_count: number; valid_count: number; errors: RowError[]; sample: Record<string, unknown>[] }
interface ImportReport {
  import_id: string; filename: string; format: string; row_count: number; accepted_count: number; rejected_count: number;
  errors: RowError[]; imported_by_name: string | null; created_at: string; approved_since: number;
}
const MAX_BYTES = 1_500_000;
const TEMPLATE = "language_code,text,standard_form,meaning_en,register,spelling_style,category,context,tags,slang_status\r\n" +
  "tl-taglish,Sana all,Sana lahat,I wish everyone had that,genz,casual_chat,slang,Reply when someone flexes,gc|meme,current\r\n";

/** Import (preview, then confirm) and export. Same JSON API as the web ImportsPage. */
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

  async function pick() {
    setPreview(null); setDone(null); setError(null);
    try {
      const f = await pickTextFile(MAX_BYTES);
      if (!f) return;
      if (f.size > MAX_BYTES) { setFile(null); return setError("File is too big (max 1.5 MB). Split it into smaller files."); }
      const format = /\.csv$/i.test(f.name) ? "csv" : /\.(json|jsonl)$/i.test(f.name) ? "json" : null;
      if (!format) { setFile(null); return setError("Use a .csv, .json or .jsonl file."); }
      setFile({ filename: f.name, format, content: f.text });
    } catch (e) { setError(errMsg(e, "Could not read that file.")); }
  }
  const body = () => ({ ...file!, ...(defaultLang ? { default_language_code: defaultLang } : {}) });
  async function runPreview() {
    setBusy("preview"); setError(null);
    try { setPreview((await api.post<Preview>("/api/admin/imports/preview", body())).data); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  }
  async function confirmImport() {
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
      const r = await api.get<string>("/api/admin/export", { params: { format, ...(exportLang ? { language_code: exportLang } : {}) }, responseType: "text", transformResponse: (x) => x });
      await shareTextFile(r.data, `slangwise-${exportLang || "all"}-${new Date().toISOString().slice(0, 10)}.${format}`, format === "csv" ? "text/csv" : "application/x-ndjson");
    } catch (e) { setError(errMsg(e)); } finally { setExporting(null); }
  }

  const languages = langs.data?.languages ?? [];
  const langOptions = languages.map((l) => ({ value: l.language_code, label: l.name }));
  return (
    <Screen>
      <BackButton label="More" />
      <PageTitle title="Import & export" subtitle="Imported rows always land in the review queue first. Exports contain approved data only." />
      <ErrorNote message={error} />
      {done && <Card style={{ borderColor: color.emerald500, backgroundColor: color.emerald50 }}><T weight="semibold" tone={color.ink}>{done}</T></Card>}

      <Card style={{ gap: 12 }}>
        <T variant="h3">Import</T>
        <Button variant="secondary" icon={(p) => <FileUp {...p} />} onPress={pick}>{file ? file.filename : "Choose a .csv, .json or .jsonl file"}</Button>
        <Field label="Default language (for rows without language_code)">
          <Select label="Default language" value={defaultLang} onChange={(v) => { setDefaultLang(v); setPreview(null); }}
            options={[{ value: "", label: "None (required per row)" }, ...langOptions]} />
        </Field>
        <Row wrap>
          <Button disabled={!file} loading={busy === "preview"} onPress={runPreview}>Preview</Button>
          <Button variant="ghost" onPress={() => shareTextFile(TEMPLATE, "slangwise-template.csv", "text/csv").catch((e) => setError(errMsg(e)))}>CSV template</Button>
        </Row>
        <T variant="xs">Columns: language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags (separated by |), slang_status. JSON: an array of objects or one object per line.</T>
      </Card>

      {preview && (
        <Card style={{ gap: 12 }}>
          <T variant="h3">Preview: {file?.filename}</T>
          <Row wrap gap={6}>
            <Pill tone="emerald">{`${preview.valid_count} valid`}</Pill>
            <Pill tone={preview.errors.length ? "rose" : "stone"}>{`${preview.row_count - preview.valid_count} with problems`}</Pill>
          </Row>
          {preview.errors.length > 0 && (
            <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: color.rose100, maxHeight: 260, overflow: "hidden" }}>
              {preview.errors.slice(0, 50).map((e, i) => (
                <Row key={i} style={[{ padding: 8, alignItems: "flex-start" }, i > 0 && { borderTopWidth: 1, borderTopColor: color.rose100 }]}>
                  <T variant="xs" weight="semibold" style={{ width: 44, fontFamily: "monospace" }}>{`#${e.row}`}</T>
                  <T variant="small" tone={color.ink} style={{ flex: 1 }}>{e.message}</T>
                </Row>
              ))}
              {preview.errors.length > 50 && <T variant="xs" style={{ padding: 8 }}>...and {preview.errors.length - 50} more</T>}
            </View>
          )}
          {preview.sample.length > 0 && (
            <View style={{ gap: 6 }}>
              <T variant="xs" weight="semibold" style={{ textTransform: "uppercase" }}>First valid rows</T>
              {preview.sample.map((r, i) => (
                <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: color.stone100, paddingTop: i ? 6 : 0 }}>
                  <T variant="small" weight="semibold" tone={color.ink}>{String(r.text)}</T>
                  <T variant="xs">{String(r.language_code)} · {String(r.category)}{r.meaning_en ? ` · ${String(r.meaning_en)}` : ""}</T>
                </View>
              ))}
            </View>
          )}
          <Button disabled={!preview.valid_count} loading={busy === "confirm"} onPress={confirmImport}>{`Import ${preview.valid_count} rows to review queue`}</Button>
        </Card>
      )}

      <Card style={{ gap: 12 }}>
        <T variant="h3">Export approved data</T>
        <Field label="Language">
          <Select label="Export language" value={exportLang} onChange={setExportLang} options={[{ value: "", label: "All languages" }, ...langOptions]} />
        </Field>
        <Row wrap>
          <Button variant="secondary" loading={exporting === "csv"} onPress={() => exportData("csv")}>Export CSV</Button>
          <Button variant="secondary" loading={exporting === "jsonl"} onPress={() => exportData("jsonl")}>Export JSONL</Button>
        </Row>
      </Card>

      <View style={{ gap: 10 }}>
        <T variant="h3">Import history</T>
        <ErrorNote message={history.error} onRetry={history.reload} />
        {history.loading ? <Loading rows={2} /> : !history.data?.imports.length ? <Empty title="No imports yet." /> : history.data.imports.map((i) => (
          <Card key={i.import_id} style={{ gap: 6, padding: 14 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T variant="small" weight="semibold" tone={color.ink} numberOfLines={1} style={{ flex: 1 }}>{i.filename}</T>
              <T variant="xs" style={{ fontFamily: "monospace" }}>{i.import_id}</T>
            </Row>
            <T variant="xs">{new Date(i.created_at).toLocaleString()}{i.imported_by_name ? ` · ${i.imported_by_name}` : ""}</T>
            <Row wrap gap={6}>
              <Pill>{`${i.row_count} rows`}</Pill><Pill tone="emerald">{`${i.accepted_count} accepted`}</Pill>
              <Pill tone="rose">{`${i.rejected_count} rejected`}</Pill><Pill tone="brand">{`${i.approved_since} approved since`}</Pill>
            </Row>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
