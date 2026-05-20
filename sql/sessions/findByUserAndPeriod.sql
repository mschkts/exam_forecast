SELECT id, semester, year 
FROM sessions 
WHERE user_id = ? 
  AND year BETWEEN ? AND ?
ORDER BY year ASC, semester ASC
