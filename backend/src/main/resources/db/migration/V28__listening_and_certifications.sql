ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS audio_name VARCHAR(255);
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS audio_key VARCHAR(500);
ALTER TABLE assessment_questions DROP CONSTRAINT IF EXISTS chk_question_type;
ALTER TABLE assessment_questions ADD CONSTRAINT chk_question_type
    CHECK (question_type IN ('MCQ', 'MULTI', 'TRUE_FALSE', 'SHORT_ANSWER', 'PARAGRAPH', 'FILE', 'SPEAK', 'IMAGE', 'LISTEN'));

CREATE TABLE IF NOT EXISTS teacher_certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES teachers(id),
    title VARCHAR(200) NOT NULL,
    issuer VARCHAR(200),
    issued_on DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_teacher_certifications_teacher ON teacher_certifications(teacher_id);
