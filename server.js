import express from "express";
//библтотека для работы с сервером
import { db, saveDatabase } from "./database.js";
//созданые функции из файла дб

const app = express();
//инициализация сервера
const PORT = 3000;
//порт для запуска
app.use(express.json());
//настраиваем формат обмена данными
app.use(express.static("public"));
//указываем папку где фронтенд

app.get("/api/categories", (req, res) => {
  //выполняем sql запрос, req - обьект для работы с входящими данными(вопросами), res - обьект для работы с исходящими данными

  const result = db.exec(`
        SELECT * FROM categories
        ORDER BY name;
        `);

  if (result.length == 0) {
    //если результат пуст, то возвращаем пустой массив
    return res.json([]);
  }
  const columns = result[0].columns;
  const values = result[0].values;
  const categories = values.map((row) => {
    const category = {}; //пустой обьект
    columns.forEach((column, index) => {
      category[column] = row[index];
    });
    return category;
  });
  //преобзазуем в удобный нам формат
  //   [
  //   {
  //     columns: [
  //       "id",
  //       "name"
  //     ],

  //     values: [
  //       [1, "Продукты"],
  //       [2, "Транспорт"]
  //     ]
  //   }
  // ] это sql возвращает
  // [   {     id: 1,     name: "Продукты"   }, {     id: 2,     name: "Транспорт"   } ]
  //такое делает, так нужно
  res.json(categories);
});
//возвращаем преоборазованые категории

app.get("/api/transactions", (req, res) => {
  const result = db.exec(`
        SELECT 
            transactions.id,
            transactions.title,
            transactions.amount,
            transactions.type,
            transactions.date,
            
            categories.id AS category_id,
            categories.name AS category_name
            FROM transactions

            LEFT JOIN categories ON transactions.category_id = categories.id

            ORDER BY transactions.date DESC, transactions.id DESC;
        `);

  if (result.length == 0) {
    return res.json([]);
  }
  const columns = result[0].columns;
  const values = result[0].values;
  const transactions = values.map((row) => {
    const transaction = {}; //пустой обьект
    columns.forEach((column, index) => {
      transaction[column] = row[index];
    });
    return transaction;
  });
  res.json(transactions);
});

app.post("/api/transactions", (req, res) => {
  //получаем данные которые передал пользователь в запрос
  const { title, amount, type, date, categoryId } = req.body;
  if (!title || !amount || !type || !date || !categoryId) {
    //если каких то данных нет то возвращаем ошибку
    return res.status(400).json({ error: "Заполните все поля!" });
  }
  if (type !== "income" && type !== "expense") {
    return res.status(400).json({ error: "Неверный тип операции!" });
  }
  db.run(
    //добавляем в базу данных данные пользователя
    `
    INSERT INTO transactions (title, amount, type, date, category_id)
    VALUES ($title, $amount, $type, $date, $categoryId);
    `,
    {
      $title: title,
      $amount: +amount,
      $type: type,
      $date: date,
      $categoryId: +categoryId,
    },
  );
  saveDatabase();
  //сохраняем бд
  res.status(201).json({ message: "Транзакция добавлена успешно" });
});

app.delete("/api/transactions/:id", (req, res) => {
  const id = +req.params.id;
  if (!id) {
    return res.status(400).json({ error: "Некорpектный id" });
  }
  db.run(
    `
    DELETE FROM transactions 
    WHERE id = $id`,
    { $id: id },
  );
  saveDatabase();
  res.status(200).json({ messege: "Транзакция успешно удалена" });
});

app.get("/api/stats", (req, res) => {
  const result = db.exec(`
        SELECT COALESCE (
         SUM (
            CASE 
            WHEN type = "income" THEN amount ELSE 0
            END
            ), 0
        ) AS income, 
         COALESCE (
         SUM (
            CASE 
            WHEN type = "expense" THEN amount ELSE 0
            END
            ), 0
        ) AS expense
         FROM transactions;
        `);

  if (result.length == 0) {
    return res.json([]);
  }
  const columns = result[0].columns;
  const values = result[0].values;
  const transactions = values.map((row) => {
    const transaction = {}; //пустой обьект
    columns.forEach((column, index) => {
      transaction[column] = row[index];
    });
    return transaction;
  });
  const income = +transactions[0].income;
  const expense = +transactions[0].expense;
  res.status(200).json({ income, expense, balance: income - expense });
});

app.listen(PORT, () => {
  console.log(`Server started: http://localhost:${PORT}`);
});
