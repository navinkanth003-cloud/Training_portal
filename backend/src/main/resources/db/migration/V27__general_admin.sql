-- One General Admin. A college-admin login keeps its email and password
-- and receives the same admin role as the existing admin account.

UPDATE user_roles ur
SET role_id = admin_role.id
FROM roles admin_role, roles college
WHERE admin_role.role_name = 'VENDOR_ADMIN'
  AND college.role_name = 'COLLEGE_ADMIN'
  AND ur.role_id = college.id
  AND NOT EXISTS (
      SELECT 1 FROM user_roles existing
      WHERE existing.user_id = ur.user_id
        AND existing.role_id = admin_role.id
  );

DELETE FROM user_roles ur
USING roles college
WHERE college.role_name = 'COLLEGE_ADMIN'
  AND ur.role_id = college.id;
