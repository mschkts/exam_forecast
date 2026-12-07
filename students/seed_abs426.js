const bcrypt = require('bcrypt');
const db = require('./db/database');

const GROUP = 'АБс-426';

// Студенты группы АБс-426 (25 человек)
const students = [
    { full_name: 'Аврамчук Илья Вячеславович', type: 'good' },
    { full_name: 'Аснин Максим Ильич', type: 'average' },
    { full_name: 'Бекренев Иван Андреевич', type: 'good' },
    { full_name: 'Богомолов Артём Вячеславович', type: 'average' },
    { full_name: 'Гапон Михаил Яковлевич', type: 'excellent' },
    { full_name: 'Илюшин Илья Александрович', type: 'good' },
    { full_name: 'Ионин Данил Антонович', type: 'average' },
    { full_name: 'Кондратов Семён Сергеевич', type: 'good' },
    { full_name: 'Кулешов Алексей Владимирович', type: 'bad' },
    { full_name: 'Летягин Владислав Александрович', type: 'average' },
    { full_name: 'Малютин Савва Сергеевич', type: 'good' },
    { full_name: 'Никляева Ксения Петровна', type: 'excellent' },
    { full_name: 'Петроченко Маргарита Романовна', type: 'good' },
    { full_name: 'Рау Михаил Антонович', type: 'average' },
    { full_name: 'Рубцов Артём Константинович', type: 'mixed' },
    { full_name: 'Соловьёв Владислав Вячеславович', type: 'good' },
    { full_name: 'Суханов Даниил Александрович', type: 'average' },
    { full_name: 'Тедикова Нина Владимировна', type: 'excellent' },
    { full_name: 'Терещенко Никита Сергеевич', type: 'good' },
    { full_name: 'Трофимов Евгений Сегреевич', type: 'bad' },
    { full_name: 'Челноков Егор Сергеевич', type: 'average' },
    { full_name: 'Чеснокова Елизавета Александровна', type: 'good' },
    { full_name: 'Чикарлеев Кирилл Вячеславович', type: 'mixed' },
    { full_name: 'Шаблов Олег Витальевич', type: 'average' },
    { full_name: 'Шарун Ставр Дмитриевич', type: 'good' }
];

const sessions = [
    {
        semester: 1, year: 2024,
        subjects: [
            { name: 'Информатика', type: 'exam' },
            { name: 'История России', type: 'exam' },
            { name: 'Линейная алгебра', type: 'exam' },
            { name: 'Основы российской государственности', type: 'exam' },
            { name: 'Математический анализ', type: 'exam' },
            { name: 'Иностранный язык', type: 'credit' },
            { name: 'Физическая культура и спорт', type: 'credit' },
            { name: 'Основы личностной и коммуникативной культуры', type: 'credit' }
        ]
    },
    {
        semester: 2, year: 2025,
        subjects: [
            { name: 'Математический анализ', type: 'exam' },
            { name: 'Программирование', type: 'exam' },
            { name: 'Теория вероятностей и математическая статистика', type: 'exam' },
            { name: 'Физика', type: 'exam' },
            { name: 'Философия', type: 'credit' },
            { name: 'Физическая культура и спорт', type: 'credit' },
            { name: 'Дискретная математика', type: 'credit' }
        ]
    },
    {
        semester: 3, year: 2025,
        subjects: [
            { name: 'Иностранный язык', type: 'exam' },
            { name: 'Программирование', type: 'exam' },
            { name: 'Электроника и схемотехника', type: 'exam' },
            { name: 'Теория информации', type: 'credit' },
            { name: 'Правоведение', type: 'credit' },
            { name: 'Физическая культура и спорт', type: 'credit' }
        ]
    },
    {
        semester: 4, year: 2026,
        subjects: [
            { name: 'Безопасность операционных систем', type: 'exam' },
            { name: 'Математическая логика и теория алгоритмов', type: 'exam' },
            { name: 'Технологии и методы программирования', type: 'exam' },
            { name: 'Электроника и схемотехника', type: 'exam' },
            { name: 'Компьютерная графика', type: 'credit' },
            { name: 'Документоведение', type: 'credit' }
        ]
    }
];

const translitMap = {'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'ts','ч':'ch','ш':'sh','щ':'sch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'};
function translit(str) {
    return str.toLowerCase().split('').map(c => translitMap[c] || c).join('');
}

function generateUsername(fullName, usedLogins) {
    const parts = fullName.split(' ');
    const lastName = translit(parts[0]);
    const firstName = translit(parts[1]);
    const middleName = translit(parts[2] || '');
    let username = `${lastName}.${firstName[0]}${middleName[0] || ''}`;
    let counter = 1;
    while (usedLogins.has(username)) {
        username = `${lastName}.${firstName[0]}${middleName[0] || ''}${counter}`;
        counter++;
    }
    usedLogins.add(username);
    return username;
}

function generateScore(studentType, subjectType) {
    if (subjectType === 'credit') {
        if (studentType === 'bad' && Math.random() < 0.25) {
            return Math.floor(Math.random() * 25) + 20;
        }
        const base = studentType === 'excellent' ? 85 : (studentType === 'good' ? 75 : 65);
        return Math.min(100, base + Math.floor(Math.random() * 15));
    }
    
    switch (studentType) {
        case 'excellent': return Math.floor(Math.random() * 11) + 90;
        case 'good': return Math.floor(Math.random() * 15) + 75;
        case 'average': return Math.floor(Math.random() * 15) + 60;
        case 'bad':
            if (Math.random() < 0.5) return Math.floor(Math.random() * 25) + 25;
            return Math.floor(Math.random() * 11) + 50;
        case 'mixed':
            if (Math.random() < 0.2) return Math.floor(Math.random() * 25) + 25;
            if (Math.random() < 0.5) return Math.floor(Math.random() * 15) + 60;
            if (Math.random() < 0.8) return Math.floor(Math.random() * 15) + 75;
            return Math.floor(Math.random() * 11) + 90;
        default: return Math.floor(Math.random() * 40) + 60;
    }
}

async function seed() {
    console.log(`🌱 Добавляем студентов группы ${GROUP}...\n`);
    const hashedPassword = await bcrypt.hash('12345', 10);
    const usedLogins = new Set();
    let count = 0;
    
    for (const student of students) {
        const username = generateUsername(student.full_name, usedLogins);
        
        const existing = await new Promise((resolve) => {
            db.get('SELECT id FROM users WHERE full_name = ?', [student.full_name], (err, row) => resolve(row));
        });
        if (existing) {
            console.log(`   ⚠️  ${student.full_name} уже существует`);
            continue;
        }
        
        const userId = await new Promise((resolve, reject) => {
            db.run(
                'INSERT INTO users (username, password, role, group_name, full_name) VALUES (?, ?, ?, ?, ?)',
                [username, hashedPassword, 'student', GROUP, student.full_name],
                function(err) { if (err) reject(err); else resolve(this.lastID); }
            );
        });
        
        for (const session of sessions) {
            const sessionId = await new Promise((resolve, reject) => {
                db.run(
                    'INSERT INTO sessions (user_id, semester, year) VALUES (?, ?, ?)',
                    [userId, session.semester, session.year],
                    function(err) { if (err) reject(err); else resolve(this.lastID); }
                );
            });
            
            for (const subject of session.subjects) {
                const score = generateScore(student.type, subject.type);
                await new Promise((resolve, reject) => {
                    db.run(
                        'INSERT INTO grades (session_id, subject_name, score, assessment_type) VALUES (?, ?, ?, ?)',
                        [sessionId, subject.name, score, subject.type],
                        function(err) { if (err) reject(err); else resolve(this.lastID); }
                    );
                });
            }
        }
        
        console.log(`   ✅ ${student.full_name} (${username}) — ${student.type}`);
        count++;
    }
    
    console.log(`\n🎉 Готово! Добавлено ${count} студентов.`);
    console.log(`   Пароль у всех: 12345\n`);
    db.close();
}

seed().catch(err => { console.error('❌', err); process.exit(1); });
