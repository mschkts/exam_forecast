SELECT 
    g.id,
    g.session_id,
    g.subject_name,
    g.score,
    s.semester,
    s.year,
    s.user_id,
    u.username,
    u.full_name,
    u.group_name
FROM grades g
JOIN sessions s ON g.session_id = s.id
JOIN users u ON s.user_id = u.id
WHERE g.id = ?
