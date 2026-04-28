-- =====================================================
-- ENSSM LMS - Full Database Schema (Updated)
-- Run this in your Supabase SQL Editor
-- =====================================================

-- Drop if re-running
DROP TABLE IF EXISTS answers CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS quizzes CASCADE;
DROP TABLE IF EXISTS lessons CASCADE;
DROP TABLE IF EXISTS courses CASCADE;
DROP TABLE IF EXISTS specialties CASCADE;

-- Specialties table
CREATE TABLE specialties (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT '📚',
  color TEXT DEFAULT '#2563eb',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Courses table
CREATE TABLE courses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  specialty_id UUID REFERENCES specialties(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lessons table
CREATE TABLE lessons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('pdf', 'pptx', 'other')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quizzes table
CREATE TABLE quizzes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Questions table
CREATE TABLE questions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Answers table
CREATE TABLE answers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses     ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons     ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE answers     ENABLE ROW LEVEL SECURITY;

CREATE POLICY "all_specialties" ON specialties FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "all_courses"     ON courses     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "all_lessons"     ON lessons     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "all_quizzes"     ON quizzes     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "all_questions"   ON questions   FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "all_answers"     ON answers     FOR ALL USING (true) WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE answers;

-- Storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('lessons', 'lessons', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "public_read_lessons"  ON storage.objects FOR SELECT USING (bucket_id = 'lessons');
CREATE POLICY "upload_lessons"       ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'lessons');
CREATE POLICY "delete_lessons"       ON storage.objects FOR DELETE USING (bucket_id = 'lessons');

-- =====================================================
-- Default Specialties (from ENSSM sketch)
-- =====================================================
INSERT INTO specialties (name, description, icon, color) VALUES
  ('Mathématiques',   'Algèbre, Analyse, Probabilités et Statistiques',      '📐', '#2563eb'),
  ('Physique',        'Mécanique, Électromagnétisme, Thermodynamique',        '⚡', '#7c3aed'),
  ('Informatique',    'Algorithmique, Intelligence Artificielle, Réseaux',    '💻', '#0ea5e9'),
  ('Langues',         'Français, Anglais, Arabe et communication',            '🌐', '#d97706'),
  ('Philosophie',     'Logique, Éthique, Épistémologie',                      '🤔', '#059669'),
  ('Sport',           'Éducation physique et sportive',                       '⚽', '#dc2626'),
  ('Arts',            'Dessin technique, Arts plastiques et créatifs',        '🎨', '#db2777');
