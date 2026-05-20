SELECT id, username, full_name, role, group_name 
FROM users 
WHERE role = 'student'
ORDER BY group_name, full_name
