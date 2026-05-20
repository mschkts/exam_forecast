const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Всегда используем папку data
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'exam.db');
const db = new sqlite3.Database(dbPath);

console.log(`📁 База данных: ${dbPath}`);

const tableExists = (tableName) => {
    return new Promise((resolve, reject) => {
        db.get(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`, [tableName], (err, row) => {
            if (err) reject(err);
            else resolve(!!row);
        });
    });
};

const initDatabase = async () => {
    const usersExists = await tableExists('users');
    
    if (!usersExists) {
        console.log('📦 Таблицы не найдены. Создаём новую БД...');
        const initSqlPath = path.join(__dirname, '..', 'sql', 'init.sql');
        const initSql = fs.readFileSync(initSqlPath, 'utf8');
        
        db.exec(initSql, (err) => {
            if (err) {
                console.error('❌ Ошибка инициализации БД:', err.message);
            } else {
                console.log('✅ База данных успешно инициализирована');
            }
        });
    } else {
        console.log('✅ База данных уже существует, данные сохранены');
    }
};

initDatabase();

module.exports = db;
