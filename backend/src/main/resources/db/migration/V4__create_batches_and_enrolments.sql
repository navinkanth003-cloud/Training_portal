-- V4: Create batches and enrolments
CREATE TABLE batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID NOT NULL REFERENCES programmes(id),
    batch_name VARCHAR(100) NOT NULL,
    capacity INT NOT NULL DEFAULT 40,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT uq_programme_batch UNIQUE (programme_id, batch_name),
    CONSTRAINT chk_capacity CHECK (capacity > 0)
);

CREATE INDEX idx_batches_programme ON batches(programme_id);

CREATE TABLE batch_enrolments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES batches(id),
    student_id UUID NOT NULL REFERENCES students(id),
    enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE UNIQUE INDEX idx_uq_active_enrolment ON batch_enrolments(batch_id, student_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_enrolments_batch ON batch_enrolments(batch_id);
CREATE INDEX idx_enrolments_student ON batch_enrolments(student_id);

CREATE TABLE batch_transfer_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrolment_id UUID NOT NULL REFERENCES batch_enrolments(id),
    old_batch_id UUID NOT NULL REFERENCES batches(id),
    new_batch_id UUID NOT NULL REFERENCES batches(id),
    reason TEXT,
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    changed_by UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_transfer_enrolment ON batch_transfer_history(enrolment_id);
