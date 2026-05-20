SELECT DISTINCT s.semester, s.year
FROM sessions s
JOIN users u ON s.user_id = u.id
WHERE u.group_name = ?
ORDER BY s.year DESC, s.semester DESC
