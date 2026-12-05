-- Link imported rows to their import report (additive).
ALTER TABLE dataset_entries
ADD COLUMN IF NOT EXISTS import_id TEXT REFERENCES dataset_imports (import_id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS dataset_entries_import ON dataset_entries (import_id)
WHERE
    import_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS dataset_entries_lang_lower_text ON dataset_entries (language_code, lower(text));