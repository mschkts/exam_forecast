SELECT id, username, full_name, role, group_name 
FROM users 
WHERE role = 'student' 
  AND (full_name LIKE ? OR username LIKE ?)
ORDER BY group_name, full_name
