-- One main admin. Existing college-admin logins keep their email and password
-- and receive the same admin role as the vendor admin.

UPDATE user_roles ur
SET role_id = vendor.id
FROM roles vendor, roles college
WHERE vendor.role_name = 'VENDOR_ADMIN'
  AND college.role_name = 'COLLEGE_ADMIN'
  AND ur.role_id = college.id
  AND NOT EXISTS (
      SELECT 1 FROM user_roles existing
      WHERE existing.user_id = ur.user_id
        AND existing.role_id = vendor.id
  );

DELETE FROM user_roles ur
USING roles college
WHERE college.role_name = 'COLLEGE_ADMIN'
  AND ur.role_id = college.id;
