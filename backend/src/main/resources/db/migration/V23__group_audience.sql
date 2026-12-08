CREATE TABLE assessment_audience (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES assessment_templates(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id),
    CONSTRAINT uq_assessment_audience UNIQUE (template_id, student_id)
);

CREATE INDEX idx_assessment_audience_template ON assessment_audience(template_id);
CREATE INDEX idx_assessment_audience_student ON assessment_audience(student_id);

CREATE TABLE assignment_audience (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id),
    CONSTRAINT uq_assignment_audience UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_assignment_audience_assignment ON assignment_audience(assignment_id);
CREATE INDEX idx_assignment_audience_student ON assignment_audience(student_id);
