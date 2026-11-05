-- V7: Create assignments and assessments
CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID REFERENCES curriculum_modules(id),
    batch_id UUID REFERENCES batches(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    instructions TEXT,
    due_at TIMESTAMP,
    allow_resubmission BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_by_user UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_assignments_module ON assignments(module_id);
CREATE INDEX idx_assignments_batch ON assignments(batch_id);

CREATE TABLE assignment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(id),
    student_id UUID NOT NULL REFERENCES students(id),
    content TEXT,
    file_name VARCHAR(255),
    storage_key VARCHAR(500),
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED',
    marks NUMERIC(10,2),
    teacher_comments TEXT,
    evaluated_by UUID REFERENCES users(id),
    evaluated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT uq_assignment_student UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_as_assignment ON assignment_submissions(assignment_id);
CREATE INDEX idx_as_student ON assignment_submissions(student_id);

CREATE TABLE assessment_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID REFERENCES programmes(id),
    title VARCHAR(255) NOT NULL,
    assessment_type VARCHAR(30) NOT NULL,
    max_marks NUMERIC(10,2),
    time_limit_minutes INT,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_by_user UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT chk_assessment_type CHECK (assessment_type IN ('PRE_TRAINING', 'MODULE', 'ASSIGNMENT', 'POST_TRAINING'))
);

CREATE INDEX idx_at_programme ON assessment_templates(programme_id);

CREATE TABLE assessment_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES assessment_templates(id) ON DELETE CASCADE,
    criterion_name VARCHAR(255) NOT NULL,
    max_marks NUMERIC(10,2),
    description TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_acr_template ON assessment_criteria(template_id);

CREATE TABLE assessment_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES assessment_templates(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(30) NOT NULL,
    options JSONB,
    correct_answer TEXT,
    marks NUMERIC(10,2),
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT chk_question_type CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'PARAGRAPH'))
);

CREATE INDEX idx_aq_template ON assessment_questions(template_id);

CREATE TABLE assessment_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES assessment_templates(id),
    student_id UUID NOT NULL REFERENCES students(id),
    session_id UUID REFERENCES training_sessions(id),
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    total_score NUMERIC(10,2),
    status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    evaluated_by UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_aa_template ON assessment_attempts(template_id);
CREATE INDEX idx_aa_student ON assessment_attempts(student_id);

CREATE TABLE assessment_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES assessment_questions(id),
    answer_text TEXT,
    marks_awarded NUMERIC(10,2),
    feedback TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_ans_attempt ON assessment_answers(attempt_id);

CREATE TABLE student_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES students(id),
    session_id UUID REFERENCES training_sessions(id),
    criterion_id UUID REFERENCES assessment_criteria(id),
    score NUMERIC(10,2),
    max_score NUMERIC(10,2),
    comments TEXT,
    evaluator_id UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_se_student ON student_evaluations(student_id);
CREATE INDEX idx_se_session ON student_evaluations(session_id);
