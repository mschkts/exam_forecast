const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const path = require('path');
const queries = require('./db/queries');
const { calculateOverallAvg, generateRecommendations, predictNextScore, analyzeSemesters } = require('./forecast');

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
    secret: 'exam-forecast-secret-key-2025',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 3600000 }
}));

const requireAuth = (req, res, next) => {
    if (!req.session.userId) return res.redirect('/login');
    next();
};

const requireTeacher = (req, res, next) => {
    if (!req.session.userId) return res.redirect('/login');
    if (req.session.user.role !== 'teacher') return res.status(403).send('Доступ только для преподавателей');
    next();
};

// ============= АВТОРИЗАЦИЯ =============
app.get('/', (req, res) => {
    req.session.userId ? res.redirect('/dashboard') : res.redirect('/login');
});

app.get('/login', (req, res) => res.render('login', { error: null }));

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await queries.get('users/findByUsername', [username]);
        if (user && await bcrypt.compare(password, user.password)) {
            req.session.userId = user.id;
            req.session.user = { 
                id: user.id, 
                username: user.username, 
                full_name: user.full_name,
                role: user.role, 
                group_name: user.group_name 
            };
            res.redirect('/dashboard');
        } else {
            res.render('login', { error: 'Неверное имя или пароль' });
        }
    } catch (err) {
        res.render('login', { error: 'Ошибка при входе' });
    }
});

app.get('/register', (req, res) => res.render('register', { error: null }));

app.post('/register', async (req, res) => {
    const { username, password, confirm_password, role, group_name, full_name } = req.body;
    if (password !== confirm_password) return res.render('register', { error: 'Пароли не совпадают' });
    if (password.length < 4) return res.render('register', { error: 'Пароль минимум 4 символа' });
    if (!full_name || full_name.trim() === '') return res.render('register', { error: 'Введите ФИО' });
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const finalGroup = role === 'student' ? (group_name || null) : null;
        await queries.run('users/createUser', [username, hashedPassword, role || 'student', finalGroup, full_name]);
        res.redirect('/login');
    } catch (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
            res.render('register', { error: 'Пользователь с таким именем уже существует' });
        } else {
            console.error(err);
            res.render('register', { error: 'Ошибка при регистрации' });
        }
    }
});

// ============= ДОБАВЛЕНИЕ СЕССИИ =============
app.get('/add-session', requireAuth, async (req, res) => {
    try {
        const subjects = await queries.all('subjects/getAllSubjects', []);
        res.render('add_session', { 
            error: null, 
            user: req.session.user,
            subjects: subjects
        });
    } catch (err) {
        console.error(err);
        res.render('add_session', { 
            error: null, 
            user: req.session.user,
            subjects: []
        });
    }
});

app.post('/add-session', requireAuth, async (req, res) => {
    const { semester, year, subjects } = req.body;
    
    if (!semester || !year || !subjects || subjects.length === 0) {
        return res.render('add_session', { error: 'Заполните все поля', user: req.session.user });
    }
    
    try {
        const result = await queries.transaction(async () => {
            const sessionResult = await queries.run('sessions/createWithGrades', [
                req.session.userId, parseInt(semester), parseInt(year)
            ]);
            const sessionId = sessionResult.lastID;
            
            for (const subject of subjects) {
    if (subject.name && subject.score) {
        await queries.run('grades/addGrade', [
            sessionId, 
            subject.name, 
            parseInt(subject.score),
            subject.assessment_type || 'exam'
        ]);
    }
}
            return { sessionId };
        });
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.render('add_session', { error: 'Ошибка при сохранении', user: req.session.user });
    }
});

// ============= ДАШБОРД СТУДЕНТА =============
app.get('/dashboard', requireAuth, async (req, res) => {
    if (req.session.user.role === 'teacher') {
        return res.redirect('/teacher');
    }
    
    try {
        const sessionsData = await queries.all('sessions/findByUserIdWithGrades', [req.session.userId]);
        
        const sessions = [];
        const sessionsMap = new Map();
        
        for (const row of sessionsData) {
            if (!sessionsMap.has(row.session_id)) {
                sessionsMap.set(row.session_id, {
                    id: row.session_id,
                    semester: row.semester,
                    year: row.year,
                    grades: []
                });
            }
            if (row.subject_name) {
                sessionsMap.get(row.session_id).grades.push({
                    subject: row.subject_name,
                    score: row.score,
                    id: row.grade_id
                });
            }
        }
        
        for (const session of sessionsMap.values()) {
            sessions.push(session);
        }
        
        const subjectStatsBySemester = await queries.all('grades/getSubjectStatsBySemester', [req.session.userId]);
        const semestersMap = new Map();
        for (const row of subjectStatsBySemester) {
            const key = `${row.semester}-${row.year}`;
            if (!semestersMap.has(key)) {
                semestersMap.set(key, { semester: row.semester, year: row.year, subjects: [] });
            }
            semestersMap.get(key).subjects.push({
                subject_name: row.subject_name,
                avg_score: row.avg_score,
                min_score: row.min_score,
                max_score: row.max_score,
                count: row.count
            });
        }
        // Сортируем дисциплины внутри каждого семестра по возрастанию среднего балла
        for (const sem of semestersMap.values()) {
            sem.subjects.sort((a, b) => a.avg_score - b.avg_score);
        }
        const subjectStatsGrouped = Array.from(semestersMap.values());
        const subjectStats = subjectStatsBySemester;
        const overallAvg = calculateOverallAvg(sessions);
        
        const sessionAverages = sessions.map(session => {
            if (session.grades.length === 0) return 0;
            return Math.round(session.grades.reduce((sum, g) => sum + g.score, 0) / session.grades.length);
        });
        
        const prediction = predictNextScore(sessionAverages);
        const recommendations = generateRecommendations(subjectStats, overallAvg);
        const semesterAnalysis = analyzeSemesters(sessions);
        
        res.render('dashboard', {
            user: req.session.user,
            sessions: sessions,
            subjectStats: subjectStats,
            subjectStatsGrouped: subjectStatsGrouped,
            overallAvg: overallAvg,
            prediction: prediction,
            semesterAnalysis: semesterAnalysis,
            recommendations: recommendations
        });
    } catch (err) {
        console.error(err);
        res.send('Ошибка: ' + err.message);
    }
});

app.post('/delete-session', requireAuth, async (req, res) => {
    const { session_id } = req.body;
    try {
        await queries.run('sessions/deleteSession', [parseInt(session_id), req.session.userId]);
        res.redirect('/dashboard');
    } catch (err) {
        res.redirect('/dashboard');
    }
});

// ============= ОТЧЁТ =============
app.get('/report', requireAuth, async (req, res) => {
    let { year_from, year_to } = req.query;
    
    let sessionsRaw;
    
    if (year_from && year_to) {
        sessionsRaw = await queries.all('sessions/findByUserAndPeriod', [
            req.session.userId, 
            parseInt(year_from), 
            parseInt(year_to)
        ]);
    } else if (year_from && !year_to) {
        sessionsRaw = await queries.all('sessions/findByUserIdFromYear', [
            req.session.userId, 
            parseInt(year_from)
        ]);
    } else if (!year_from && year_to) {
        sessionsRaw = await queries.all('sessions/findByUserIdToYear', [
            req.session.userId, 
            parseInt(year_to)
        ]);
    } else {
        sessionsRaw = await queries.all('sessions/findAllByUserId', [req.session.userId]);
    }
    
    const sessionsWithGrades = [];
    for (const session of sessionsRaw) {
        const grades = await queries.all('grades/getGradesBySession', [session.id]);
        sessionsWithGrades.push({
            id: session.id,
            semester: session.semester,
            year: session.year,
            grades: grades
        });
    }
    
    res.render('report', { 
        sessions: sessionsWithGrades, 
        year_from: year_from || '', 
        year_to: year_to || '', 
        user: req.session.user 
    });
});

// ============= ПРЕПОДАВАТЕЛЬСКАЯ ПАНЕЛЬ =============
app.get('/teacher', requireTeacher, async (req, res) => {
    try {
        const students = await queries.all('users/getAllStudents', []);
        const groups = await queries.all('users/getAllGroups', []);
        const groupStats = await queries.all('stats/getAllGroupsStats', []);
        const debtors = await queries.all('stats/getDebtors', []);
        const allSubjectsStats = await queries.all('stats/getAllSubjectsStats', []);
        
        for (const student of students) {
            const sessionsData = await queries.all('sessions/findByUserIdWithGrades', [student.id]);
            const sessionsMap = new Map();
            
            for (const row of sessionsData) {
                if (!sessionsMap.has(row.session_id)) {
                    sessionsMap.set(row.session_id, { grades: [] });
                }
                if (row.subject_name) {
                    sessionsMap.get(row.session_id).grades.push({ score: row.score });
                }
            }
            let totalScore = 0;
            let count = 0;
            for (const session of sessionsMap.values()) {
                for (const grade of session.grades) {
                    totalScore += grade.score;
                    count++;
                }
            }
            student.avg_score = count > 0 ? totalScore / count : 0;
        }
        
        res.render('teacher_dashboard', {
            user: req.session.user,
            students: students,
            groups: groups,
            groupStats: groupStats,
            debtors: debtors,
            allSubjectsStats: allSubjectsStats
        });
    } catch (err) {
        console.error(err);
        res.send('Ошибка: ' + err.message);
    }
});

// Поиск студентов по ФИО
app.get('/teacher/search', requireTeacher, async (req, res) => {
    const query = req.query.q || '';
    if (query.length < 2) {
        return res.json([]);
    }
    try {
        const students = await queries.all('users/searchStudentsByName', [`%${query}%`, `%${query}%`]);
        
        for (const student of students) {
            const sessionsData = await queries.all('sessions/findByUserIdWithGrades', [student.id]);
            const sessionsMap = new Map();
            for (const row of sessionsData) {
                if (!sessionsMap.has(row.session_id)) {
                    sessionsMap.set(row.session_id, { grades: [] });
                }
                if (row.subject_name) {
                    sessionsMap.get(row.session_id).grades.push({ score: row.score });
                }
            }
            let totalScore = 0;
            let count = 0;
            for (const session of sessionsMap.values()) {
                for (const grade of session.grades) {
                    totalScore += grade.score;
                    count++;
                }
            }
            student.avg_score = count > 0 ? totalScore / count : 0;
        }
        
        res.json(students);
    } catch (err) {
        res.json([]);
    }
});

// Просмотр группы с фильтром
app.get('/teacher/group/:groupName', requireTeacher, async (req, res) => {
    const groupName = req.params.groupName;
    const semester = req.query.semester ? parseInt(req.query.semester) : null;
    const year = req.query.year ? parseInt(req.query.year) : null;
    
    console.log('🔍 ФИЛЬТР:', 'semester=', semester, 'year=', year, 'groupName=', req.params.groupName);
    
    try {
        let students = await queries.all('users/getStudentsByGroup', [groupName]);
        
        for (const student of students) {
            let sessionsData;
            if (semester && year) {
    // Оба параметра
    sessionsData = await queries.all('sessions/getStudentSessionsFiltered', [student.id, semester, year]);
} else if (semester) {
    // Только семестр
    sessionsData = await queries.all('sessions/getStudentSessionsBySemester', [student.id, semester]);
} else if (year) {
    // Только год
    sessionsData = await queries.all('sessions/getStudentSessionsByYear', [student.id, year]);
} else {
    // Без фильтра
    sessionsData = await queries.all('sessions/getStudentSessionsWithGrades', [student.id]);
}
            
            const sessionsMap = new Map();
            for (const row of sessionsData) {
                if (!sessionsMap.has(row.session_id)) {
                    sessionsMap.set(row.session_id, {
                        id: row.session_id,
                        semester: row.semester,
                        year: row.year,
                        grades: []
                    });
                }
                if (row.subject_name) {
    sessionsMap.get(row.session_id).grades.push({
        id: row.grade_id,
        name: row.subject_name,
        score: row.score,
        assessment_type: row.assessment_type
    });
}
            }
            
            const sessionsList = [];
            for (const session of sessionsMap.values()) {
                sessionsList.push(session);
            }
            
            student.sessions = sessionsList;
            const allGrades = [];
            for (const session of sessionsList) {
                for (const grade of session.grades) {
                    allGrades.push(grade);
                }
            }
            const totalScore = allGrades.reduce((sum, g) => sum + g.score, 0);
            student.avg_score = allGrades.length > 0 ? totalScore / allGrades.length : 0;
        }
        
        let availableFilters = [];
        try {
            availableFilters = await queries.all('sessions/getGroupFilters', [groupName]);
        } catch (err) {
            console.log('Нет фильтров для группы');
        }
        
        res.render('group_view', {
            user: req.session.user,
            groupName: groupName,
            students: students,
            filterSemester: semester,
            filterYear: year,
            availableFilters: availableFilters
        });
    } catch (err) {
        console.error(err);
        res.send('Ошибка: ' + err.message);
    }
});

app.get('/teacher/subjects', requireTeacher, async (req, res) => {
    try {
        const allSubjectsStats = await queries.all('stats/getAllSubjectsStats', []);
        const groups = await queries.all('users/getAllGroups', []);
        
        res.render('teacher_subjects', {
            user: req.session.user,
            subjects: allSubjectsStats,
            groups: groups
        });
    } catch (err) {
        console.error(err);
        res.send('Ошибка: ' + err.message);
    }
});

app.get('/teacher/debtors', requireTeacher, async (req, res) => {
    try {
        const debtorsRaw = await queries.all('stats/getDebtors', []);
        
        const debtorsMap = new Map();
        for (const debtor of debtorsRaw) {
            if (!debtorsMap.has(debtor.id)) {
                debtorsMap.set(debtor.id, {
                    id: debtor.id,
                    username: debtor.username,
                    full_name: debtor.full_name,
                    group_name: debtor.group_name,
                    debts: []
                });
            }
            debtorsMap.get(debtor.id).debts.push({
                subject: debtor.subject_name,
                score: debtor.score,
                semester: debtor.semester,
                year: debtor.year
            });
        }
        
        res.render('teacher_debtors', {
            user: req.session.user,
            debtors: Array.from(debtorsMap.values())
        });
    } catch (err) {
        console.error(err);
        res.send('Ошибка: ' + err.message);
    }
});

// Редактирование оценки
app.get('/teacher/grade/:gradeId', requireTeacher, async (req, res) => {
    const gradeId = req.params.gradeId;
    try {
        const grade = await queries.get('grades/getGradeById', [gradeId]);
        if (!grade) {
            return res.status(404).send('Оценка не найдена');
        }
        res.render('teacher_edit_grade', {
            user: req.session.user,
            grade: grade
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка: ' + err.message);
    }
});

app.post('/teacher/grade/:gradeId', requireTeacher, async (req, res) => {
    const gradeId = req.params.gradeId;
    const { score } = req.body;
    const newScore = parseInt(score);
    
    if (isNaN(newScore) || newScore < 0 || newScore > 100) {
        return res.status(400).send('Ошибка: баллы должны быть от 0 до 100');
    }
    
    try {
        const gradeInfo = await queries.get('grades/getGradeById', [gradeId]);
        await queries.run('grades/updateGrade', [newScore, gradeId]);
        
        if (gradeInfo && gradeInfo.group_name) {
            res.redirect(`/teacher/group/${encodeURIComponent(gradeInfo.group_name)}`);
        } else {
            res.redirect('/teacher');
        }
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка при обновлении: ' + err.message);
    }
});

// Редактирование сессии (добавление предметов)
app.get('/teacher/session/:sessionId', requireTeacher, async (req, res) => {
    const sessionId = req.params.sessionId;
    try {
        const sessionInfo = await queries.get('sessions/getSessionById', [sessionId]);
        if (!sessionInfo) {
            return res.status(404).send('Сессия не найдена');
        }
        
        const student = await queries.get('users/findById', [sessionInfo.user_id]);
        const existingGrades = await queries.all('grades/getGradesBySession', [sessionId]);
        
        res.render('teacher_edit_session', {
            user: req.session.user,
            sessionInfo: sessionInfo,
            student: student,
            existingGrades: existingGrades,
            success: null,
            error: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка: ' + err.message);
    }
});

app.post('/teacher/session/:sessionId/add-grade', requireTeacher, async (req, res) => {
    const sessionId = req.params.sessionId;
    const { subject_name, score } = req.body;
    const newScore = parseInt(score);
    
    if (!subject_name || isNaN(newScore) || newScore < 0 || newScore > 100) {
        return res.status(400).send('Ошибка: неверные данные');
    }
    
    try {
        const existing = await queries.get('grades/checkGradeExists', [sessionId, subject_name]);
        if (existing) {
            const sessionInfo = await queries.get('sessions/getSessionById', [sessionId]);
            const student = await queries.get('users/findById', [sessionInfo.user_id]);
            const existingGrades = await queries.all('grades/getGradesBySession', [sessionId]);
            return res.render('teacher_edit_session', {
                user: req.session.user,
                sessionInfo: sessionInfo,
                student: student,
                existingGrades: existingGrades,
                success: null,
                error: `Дисциплина "${subject_name}" уже есть в этой сессии`
            });
        }
        
        await queries.run('grades/addGrade', [sessionId, subject_name, newScore]);
        
        const sessionInfo = await queries.get('sessions/getSessionById', [sessionId]);
        const student = await queries.get('users/findById', [sessionInfo.user_id]);
        const existingGrades = await queries.all('grades/getGradesBySession', [sessionId]);
        
        res.render('teacher_edit_session', {
            user: req.session.user,
            sessionInfo: sessionInfo,
            student: student,
            existingGrades: existingGrades,
            success: `✅ Дисциплина "${subject_name}" добавлена с оценкой ${newScore} баллов`,
            error: null
        });
    } catch (err) {
        console.error(err);
        const sessionInfo = await queries.get('sessions/getSessionById', [sessionId]);
        const student = await queries.get('users/findById', [sessionInfo.user_id]);
        const existingGrades = await queries.all('grades/getGradesBySession', [sessionId]);
        res.render('teacher_edit_session', {
            user: req.session.user,
            sessionInfo: sessionInfo,
            student: student,
            existingGrades: existingGrades,
            success: null,
            error: 'Ошибка при добавлении дисциплины'
        });
    }
});

// Экспорт в CSV
app.get('/teacher/export/:type', requireTeacher, async (req, res) => {
    const type = req.params.type;
    let data = [];
    let filename = '';
    
    try {
        if (type === 'groups') {
            data = await queries.all('stats/getAllGroupsStats', []);
            filename = 'groups_stats.csv';
        } else if (type === 'debtors') {
            data = await queries.all('stats/getDebtors', []);
            filename = 'debtors.csv';
        } else if (type === 'subjects') {
            data = await queries.all('stats/getAllSubjectsStats', []);
            filename = 'subjects_stats.csv';
        } else if (type === 'students') {
            const students = await queries.all('users/getAllStudents', []);
            for (const student of students) {
                const sessionsData = await queries.all('sessions/findByUserIdWithGrades', [student.id]);
                const sessionsMap = new Map();
                for (const row of sessionsData) {
                    if (!sessionsMap.has(row.session_id)) {
                        sessionsMap.set(row.session_id, { grades: [] });
                    }
                    if (row.subject_name) {
                        sessionsMap.get(row.session_id).grades.push({ score: row.score });
                    }
                }
                let totalScore = 0;
                let count = 0;
                for (const session of sessionsMap.values()) {
                    for (const grade of session.grades) {
                        totalScore += grade.score;
                        count++;
                    }
                }
                student.avg_score = count > 0 ? totalScore / count : 0;
            }
            data = students;
            filename = 'students_rating.csv';
        }
        
        if (data.length === 0) {
            return res.send('Нет данных для экспорта');
        }
        
        const headers = Object.keys(data[0]);
        let csv = headers.join(',') + '\n';
        for (const row of data) {
            const values = headers.map(h => {
                let val = row[h];
                if (val === undefined) val = '';
                if (typeof val === 'string' && (val.includes(',') || val.includes('"'))) {
                    val = `"${val.replace(/"/g, '""')}"`;
                }
                return val;
            });
            csv += values.join(',') + '\n';
        }
        
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.send('\uFEFF' + csv);
    } catch (err) {
        console.error(err);
        res.send('Ошибка экспорта: ' + err.message);
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});
