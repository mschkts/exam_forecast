SELECT DISTINCT group_name 
FROM users 
WHERE role = 'student' AND group_name IS NOT NULL AND group_name != ''
ORDER BY group_name
