ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS exam_mode VARCHAR(20) NOT NULL DEFAULT 'PRACTICE';
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS available_from TIMESTAMP;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS available_until TIMESTAMP;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS pass_marks NUMERIC(10,2);
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS max_attempts INT NOT NULL DEFAULT 1;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS shuffle_options BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS navigation VARCHAR(20) NOT NULL DEFAULT 'FREE';
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS focus_policy VARCHAR(20) NOT NULL DEFAULT 'OFF';
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS focus_limit INT;
ALTER TABLE assessment_templates ADD COLUMN IF NOT EXISTS release_answers BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE assessment_questions DROP CONSTRAINT IF EXISTS chk_question_type;
ALTER TABLE assessment_questions ADD CONSTRAINT chk_question_type
    CHECK (question_type IN ('MCQ', 'MULTI', 'TRUE_FALSE', 'SHORT_ANSWER', 'PARAGRAPH', 'FILE', 'SPEAK'));
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS explanation TEXT;
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS scoring VARCHAR(30) NOT NULL DEFAULT 'ALL_OR_NOTHING';

ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS deadline_at TIMESTAMP;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS auto_submit_reason VARCHAR(40);
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS focus_count INT NOT NULL DEFAULT 0;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS flagged BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS question_order TEXT;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS marked_review TEXT;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS attempt_number INT NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS assessment_focus_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
    event_type VARCHAR(20) NOT NULL,
    detail TEXT,
    happened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_focus_attempt ON assessment_focus_events(attempt_id);
