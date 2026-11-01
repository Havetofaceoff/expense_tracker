import initSqlJs from "sql.js";
import fs from "fs";
import path from "path";
//импорт библиотек для работы с бд

const SQL = await initSqlJs();
//инициализация sql

const dataDirectory = path.resolve("data");
//ищем путь к к папке дата
//join - метод, который склеивает пути
const databasePath = path.join(dataDirectory, "database.sqlite");
//получиди полныть путь до файла "database.sqlite"

if (!fs.existsSync(dataDirectory)) {
  //если папки дата нет, то создаем автоматически
  fs.mkdirSync(dataDirectory);
}

let db;
//создаем переменную для работы с бд

if (fs.existsSync(databasePath)) {
  //если папка дата есть
  const fileBuffer = fs.readFileSync(databasePath);
  //то создаем буфер для sql
  db = new SQL.Database(fileBuffer);
  //заносим данные в бд
} else {
  db = new SQL.Database();
  //создаем пустую бд
}

db.run(`
    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
    );
    `);

db.run(`
        CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        amount REAL NOT NULL,
        type TEXT NOT NULL 
            CHECK(type IN ('income', 'expense')),
        date TEXT NOT NULL,
        category_id INTEGER,
        FOREIGN KEY(category_id)
            REFERENCES categories(id)
    );
    `);

const categoriesResult = db.exec(`
        SELECT COUNT(*) AS count 
            FROM categories;
        `);
//получаем содержимое таблицы категории

const categoriesCount = categoriesResult[0].values[0][0];
if (categoriesCount == 0) {
  //если пустое, то заполняем
  db.run(`
       INSERT INTO categories (name) VALUES 
       ('Продукты'), 
       ('Транспорт'),
       ('Развлечения'),
       ('Зарплата'),
       ('Другое')
        `);
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(databasePath, buffer);
}
//для сохранения

export { db, saveDatabase };

//import - подтягиваеи информацию.
//export - отдает инфо
