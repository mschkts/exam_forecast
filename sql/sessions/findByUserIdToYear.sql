SELECT id, semester, year 
FROM sessions 
WHERE user_id = ? AND year <= ?
ORDER BY year ASC, semester ASC
