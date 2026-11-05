-- V5: Create timetable and sessions
CREATE TABLE classrooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    college_id UUID NOT NULL REFERENCES colleges(id),
    room_name VARCHAR(100) NOT NULL,
    capacity INT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_classrooms_college ON classrooms(college_id);

CREATE TABLE teacher_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES teachers(id),
    available_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_ta_teacher ON teacher_availability(teacher_id);
CREATE INDEX idx_ta_date ON teacher_availability(available_date);

CREATE TABLE teacher_batch_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES teachers(id),
    batch_id UUID NOT NULL REFERENCES batches(id),
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_tba_teacher ON teacher_batch_assignments(teacher_id);
CREATE INDEX idx_tba_batch ON teacher_batch_assignments(batch_id);

CREATE TABLE training_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES batches(id),
    module_id UUID REFERENCES curriculum_modules(id),
    classroom_id UUID REFERENCES classrooms(id),
    session_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT chk_session_time CHECK (end_time > start_time)
);

CREATE INDEX idx_ts_batch ON training_sessions(batch_id);
CREATE INDEX idx_ts_module ON training_sessions(module_id);
CREATE INDEX idx_ts_classroom ON training_sessions(classroom_id);
CREATE INDEX idx_ts_date ON training_sessions(session_date);

CREATE TABLE session_teacher_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES teachers(id),
    assignment_type VARCHAR(20) NOT NULL DEFAULT 'PRIMARY',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT uq_session_teacher UNIQUE (session_id, teacher_id)
);

CREATE INDEX idx_sta_session ON session_teacher_assignments(session_id);
CREATE INDEX idx_sta_teacher ON session_teacher_assignments(teacher_id);

CREATE TABLE session_completion_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES training_sessions(id),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    topics_covered TEXT,
    activities_conducted TEXT,
    notes TEXT,
    submitted_by UUID REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);
