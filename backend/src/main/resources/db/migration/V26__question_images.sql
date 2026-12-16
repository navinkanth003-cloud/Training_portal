ALTER TABLE assessment_questions DROP CONSTRAINT IF EXISTS chk_question_type;
ALTER TABLE assessment_questions ADD CONSTRAINT chk_question_type
    CHECK (question_type IN ('MCQ', 'MULTI', 'TRUE_FALSE', 'SHORT_ANSWER', 'PARAGRAPH', 'FILE', 'SPEAK', 'IMAGE'));
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS image_name VARCHAR(255);
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS image_key VARCHAR(500);

ALTER TABLE assignments ADD COLUMN IF NOT EXISTS prompt_image_name VARCHAR(255);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS prompt_image_key VARCHAR(500);
