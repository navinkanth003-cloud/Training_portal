ALTER TABLE assessment_questions DROP CONSTRAINT IF EXISTS chk_question_type;
ALTER TABLE assessment_questions ADD CONSTRAINT chk_question_type
    CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'PARAGRAPH', 'FILE'));

ALTER TABLE assessment_answers ADD COLUMN file_name VARCHAR(255);
ALTER TABLE assessment_answers ADD COLUMN storage_key VARCHAR(500);
