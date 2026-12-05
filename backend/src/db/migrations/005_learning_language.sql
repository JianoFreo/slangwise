-- The language a learner is learning (asked first in onboarding).
ALTER TABLE users ADD COLUMN IF NOT EXISTS learning_language TEXT REFERENCES languages(language_code);
