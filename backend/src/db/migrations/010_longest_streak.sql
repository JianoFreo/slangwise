-- Best streak a learner has ever reached, shown on Home and Profile next to the current streak.
ALTER TABLE users ADD COLUMN IF NOT EXISTS longest_streak INT NOT NULL DEFAULT 0;
UPDATE users SET longest_streak = streak_days WHERE longest_streak < streak_days;
