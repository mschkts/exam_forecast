const bcrypt = require('bcrypt');
const db = require('./db/database');

const GROUP = 'АБс-424';

const students = [
    { full_name: 'Александрович Артур Алексеевич', type: 'good' },
    { full_name: 'Амплеев Егор Сергеевич', type: 'average' },
    { full_name: 'Андрианова Анна Евгеньевна', type: 'excellent' },
    { full_name: 'Безрукавый Кирилл Вячеславович', type: 'good' },
    { full_name: 'Бирюкова Ангелина Сергеевна', type: 'good' },
    { full_name: 'Быков Дмитрий Алексеевич', type: 'average' },
    { full_name: 'Глок Данил Сергеевич', type: 'mixed' },
    { full_name: 'Дударева Елизавета Алексеевна', type: 'excellent' },
    { full_name: 'Жачук Анастасия Владимировна', type: 'good' },
    { full_name: 'Жимбеева Арюна Павловна', type: 'good' },
    { full_name: 'Камаринских Никита Андреевич', type: 'average' },
    { full_name: 'Комкова Софья Александровна', type: 'excellent' },
    { full_name: 'Конев Александр Николаевич', type: 'good' },
    { full_name: 'Кузнецов Матвей Павлович', type: 'average' },
    { full_name: 'Лисовский Владислав Андреевич', type: 'bad' },
    { full_name: 'Неверов Андрей Дмитриевич', type: 'good' },
    { full_name: 'Несов Кирилл Алексеевич', type: 'average' },
    { full_name: 'Печенкин Владислав Анатольевич', type: 'good' },
    { full_name: 'Растрыгина Ангелина Станиславовна', type: 'excellent' },
    { full_name: 'Савин Кирилл Андреевич', type: 'average' },
    { full_name: 'Савицкий Никита Андреевич', type: 'good' },
    { full_name: 'Тологонов Даниел Эрмекович', type: 'mixed' },
    { full_name: 'Филиппова Александра Борисовна', type: 'good' },
    { full_name: 'Шрейбер Дмитрий Иванович', type: 'bad' }
];

const sessions = [
    { semester: 1, year: 2024, subjects: [
        { name: 'Информатика', type: 'exam' },
        { name: 'История России', type: 'exam' },
        { name: 'Линейная алгебра', type: 'exam' },
        { name: 'Основы российской государственности', type: 'exam' },
        { name: 'Математический анализ', type: 'exam' },
        { name: 'Иностранный язык', type: 'credit' },
        { name: 'Физическая культура и спорт', type: 'credit' },
        { name: 'Основы личностной и коммуникативной культуры', type: 'credit' }
    ]},
    { semester: 2, year: 2025, subjects: [
        { name: 'Математический анализ', type: 'exam' },
        { name: 'Программирование', type: 'exam' },
        { name: 'Теория вероятностей и математическая статистика', type: 'exam' },
        { name: 'Физика', type: 'exam' },
        { name: 'Философия', type: 'credit' },
        { name: 'Физическая культура и спорт', type: 'credit' },
        { name: 'Дискретная математика', type: 'credit' }
    ]},
    { semester: 3, year: 2025, subjects: [
        { name: 'Иностранный язык', type: 'exam' },
        { name: 'Программирование', type: 'exam' },
        { name: 'Электроника и схемотехника', type: 'exam' },
        { name: 'Теория информации', type: 'credit' },
        { name: 'Правоведение', type: 'credit' },
        { name: 'Физическая культура и спорт', type: 'credit' }
    ]},
    { semester: 4, year: 2026, subjects: [
        { name: 'Безопасность операционных систем', type: 'exam' },
        { name: 'Математическая логика и теория алгоритмов', type: 'exam' },
        { name: 'Технологии и методы программирования', type: 'exam' },
        { name: 'Электроника и схемотехника', type: 'exam' },
        { name: 'Компьютерная графика', type: 'credit' },
        { name: 'Документоведение', type: 'credit' }
    ]}
];

const translitMap = {'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'ts','ч':'ch','ш':'sh','щ':'sch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'};
function translit(str) { return str.toLowerCase().split('').map(c => translitMap[c] || c).join(''); }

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
        if (studentType === 'bad' && Math.random() < 0.25) return Math.floor(Math.random() * 25) + 20;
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
        if (existing) { console.log(`   ⚠️  ${student.full_name} уже существует`); continue; }
        
        const userId = await new Promise((resolve, reject) => {
            db.run('INSERT INTO users (username, password, role, group_name, full_name) VALUES (?, ?, ?, ?, ?)',
                [username, hashedPassword, 'student', GROUP, student.full_name],
                function(err) { if (err) reject(err); else resolve(this.lastID); });
        });
        
        for (const session of sessions) {
            const sessionId = await new Promise((resolve, reject) => {
                db.run('INSERT INTO sessions (user_id, semester, year) VALUES (?, ?, ?)',
                    [userId, session.semester, session.year],
                    function(err) { if (err) reject(err); else resolve(this.lastID); });
            });
            for (const subject of session.subjects) {
                const score = generateScore(student.type, subject.type);
                await new Promise((resolve, reject) => {
                    db.run('INSERT INTO grades (session_id, subject_name, score, assessment_type) VALUES (?, ?, ?, ?)',
                        [sessionId, subject.name, score, subject.type],
                        function(err) { if (err) reject(err); else resolve(this.lastID); });
                });
            }
        }
        console.log(`   ✅ ${student.full_name} (${username}) — ${student.type}`);
        count++;
    }
    console.log(`\n🎉 Готово! Добавлено ${count} студентов.\n`);
    db.close();
}
seed().catch(err => { console.error('❌', err); process.exit(1); });
