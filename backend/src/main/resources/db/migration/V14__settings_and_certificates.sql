CREATE TABLE portal_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attendance_threshold NUMERIC(5,2) NOT NULL DEFAULT 75,
    completion_attendance NUMERIC(5,2) NOT NULL DEFAULT 75,
    completion_session_percent NUMERIC(5,2) NOT NULL DEFAULT 80,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

INSERT INTO portal_settings (id, attendance_threshold, completion_attendance, completion_session_percent)
VALUES ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 75, 75, 80);

CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES students(id),
    programme_id UUID NOT NULL REFERENCES programmes(id),
    certificate_code VARCHAR(40) NOT NULL UNIQUE,
    issued_at TIMESTAMP NOT NULL,
    issued_by UUID REFERENCES users(id),
    attendance_percentage NUMERIC(5,2),
    session_percentage NUMERIC(5,2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT uq_certificate_student_programme UNIQUE (student_id, programme_id)
);

CREATE INDEX idx_certificates_code ON certificates(certificate_code);
