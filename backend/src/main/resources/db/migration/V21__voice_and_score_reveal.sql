ALTER TABLE assignments ADD COLUMN IF NOT EXISTS prompt_audio_name VARCHAR(255);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS prompt_audio_key VARCHAR(500);

ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS audio_name VARCHAR(255);
ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS audio_key VARCHAR(500);

ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS prompt_audio_name VARCHAR(255);
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS prompt_audio_key VARCHAR(500);
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS score_reveal VARCHAR(30) NOT NULL DEFAULT 'IMMEDIATE';
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS score_reveal_minutes INT;

ALTER TABLE assessment_questions DROP CONSTRAINT IF EXISTS chk_question_type;
ALTER TABLE assessment_questions ADD CONSTRAINT chk_question_type
    CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'PARAGRAPH', 'FILE', 'SPEAK'));
