ALTER TABLE teacher_certifications ADD COLUMN IF NOT EXISTS file_name VARCHAR(255);
ALTER TABLE teacher_certifications ADD COLUMN IF NOT EXISTS file_key VARCHAR(500);
