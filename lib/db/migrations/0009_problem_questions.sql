-- Problem (scenario/essay) questions with a marking scheme, and graded answers.
-- The marking scheme is JSON in one fixed format:
--   { version, total, sections: [{ key, label, marks, points: [{ point, marks, authorities? }] }] }
-- with sections issues / rules / application / conclusion / presentation.

CREATE TABLE IF NOT EXISTS problem_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  chapter_number INTEGER NOT NULL DEFAULT 0,
  chapter_title TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  scenario TEXT NOT NULL,
  question TEXT NOT NULL,
  marks INTEGER NOT NULL DEFAULT 20,
  marking_scheme TEXT NOT NULL,
  model_answer TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS problem_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  problem_id INTEGER NOT NULL REFERENCES problem_questions (id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  total_marks INTEGER NOT NULL DEFAULT 0,
  percentage INTEGER NOT NULL DEFAULT 0,
  feedback TEXT NOT NULL DEFAULT '{}',
  graded_by TEXT NOT NULL DEFAULT 'ai',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS problem_questions_course_idx ON problem_questions (course_id, chapter_number);
CREATE INDEX IF NOT EXISTS problem_answers_user_idx ON problem_answers (user_id, problem_id);
