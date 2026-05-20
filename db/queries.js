const fs = require('fs');
const path = require('path');
const db = require('./database');

class QueryLoader {
    constructor() {
        this.queries = {};
        this.loadQueries();
    }

    loadQueries() {
        const sqlDir = path.join(__dirname, '..', 'sql');
        
        const readDirRecursive = (dir, basePath = '') => {
            const items = fs.readdirSync(dir);
            for (const item of items) {
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory()) {
                    readDirRecursive(fullPath, path.join(basePath, item));
                } else if (item.endsWith('.sql')) {
                    const name = path.join(basePath, item.replace('.sql', '')).replace(/\\/g, '/');
                    const sql = fs.readFileSync(fullPath, 'utf8');
                    this.queries[name] = sql;
                    console.log(`Загружен SQL: ${name}`);
                }
            }
        };
        
        readDirRecursive(sqlDir);
    }

    getQuery(name) {
        if (!this.queries[name]) {
            throw new Error(`SQL запрос не найден: ${name}`);
        }
        return this.queries[name];
    }

    run(name, params = []) {
        const sql = this.getQuery(name);
        return new Promise((resolve, reject) => {
            db.run(sql, params, function(err) {
                if (err) reject(err);
                else resolve({ lastID: this.lastID, changes: this.changes });
            });
        });
    }

    get(name, params = []) {
        const sql = this.getQuery(name);
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    }

    all(name, params = []) {
        const sql = this.getQuery(name);
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    transaction(callback) {
        return new Promise((resolve, reject) => {
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");
                callback()
                    .then((result) => {
                        db.run("COMMIT", (err) => {
                            if (err) reject(err);
                            else resolve(result);
                        });
                    })
                    .catch((err) => {
                        db.run("ROLLBACK");
                        reject(err);
                    });
            });
        });
    }
}

module.exports = new QueryLoader();
