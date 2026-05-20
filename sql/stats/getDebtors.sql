SELECT 
    u.id,
    u.username,
    u.full_name,
    u.group_name,
    g.subject_name,
    g.score,
    s.semester,
    s.year
FROM users u
JOIN sessions s ON u.id = s.user_id
JOIN grades g ON s.id = g.session_id
WHERE u.role = 'student' 
  AND g.score < 50
ORDER BY u.group_name, u.full_name, g.subject_name
