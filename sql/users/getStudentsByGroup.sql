SELECT id, username, full_name, role, group_name 
FROM users 
WHERE role = 'student' AND group_name = ?
ORDER BY full_name
