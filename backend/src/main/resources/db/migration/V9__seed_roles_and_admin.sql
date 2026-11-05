-- V9: Seed roles and default admin
INSERT INTO roles (id, role_name) VALUES
    (gen_random_uuid(), 'VENDOR_ADMIN'),
    (gen_random_uuid(), 'COLLEGE_ADMIN'),
    (gen_random_uuid(), 'TEACHER'),
    (gen_random_uuid(), 'STUDENT');

-- Insert default organization
INSERT INTO organizations (id, name, type, status)
VALUES ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'PTMS Default Organization', 'VENDOR', 'ACTIVE');

-- Insert default college
INSERT INTO colleges (id, organization_id, name, code, status)
VALUES ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Default College', 'DEF001', 'ACTIVE');

-- Insert default vendor admin user
-- Password: Admin@123 (BCrypt hash)
INSERT INTO users (id, email, password_hash, full_name, status, email_verified)
VALUES ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'admin@ptms.com',
        '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6',
        'System Administrator', 'ACTIVE', TRUE);

-- Assign VENDOR_ADMIN role to admin user
INSERT INTO user_roles (id, user_id, role_id)
SELECT gen_random_uuid(), 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', r.id
FROM roles r WHERE r.role_name = 'VENDOR_ADMIN';
