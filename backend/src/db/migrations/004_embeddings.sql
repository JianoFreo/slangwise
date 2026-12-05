-- Semantic search over approved dataset entries (pgvector; Neon supports it).
-- If pgvector is unavailable the app keeps working with trigram retrieval only.
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS vector;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pgvector not available: semantic search disabled';
END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
    -- bge-m3 (multilingual) vectors: 1024 dims; embedded text = text | standard form | meaning
    EXECUTE 'ALTER TABLE dataset_entries ADD COLUMN IF NOT EXISTS embedding vector(1024)';
    EXECUTE 'ALTER TABLE dataset_entries ADD COLUMN IF NOT EXISTS embedding_model TEXT';
    EXECUTE 'CREATE INDEX IF NOT EXISTS dataset_entries_embedding ON dataset_entries USING hnsw (embedding vector_cosine_ops)';
    -- any change to the embedded fields clears the vector so it gets re-embedded
    EXECUTE $f$
      CREATE OR REPLACE FUNCTION clear_stale_embedding() RETURNS trigger AS $t$
      BEGIN
        IF NEW.text IS DISTINCT FROM OLD.text OR NEW.standard_form IS DISTINCT FROM OLD.standard_form
           OR NEW.meaning_en IS DISTINCT FROM OLD.meaning_en THEN
          NEW.embedding := NULL;
          NEW.embedding_model := NULL;
        END IF;
        RETURN NEW;
      END $t$ LANGUAGE plpgsql
    $f$;
    EXECUTE 'CREATE OR REPLACE TRIGGER dataset_entries_clear_embedding BEFORE UPDATE ON dataset_entries
             FOR EACH ROW EXECUTE FUNCTION clear_stale_embedding()';
  END IF;
END $$;
