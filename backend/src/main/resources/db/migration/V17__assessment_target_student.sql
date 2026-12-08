ALTER TABLE assessment_templates
    ADD COLUMN target_student_id UUID REFERENCES students(id);
