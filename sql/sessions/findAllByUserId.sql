SELECT id, semester, year 
FROM sessions 
WHERE user_id = ?
ORDER BY year ASC, semester ASC
