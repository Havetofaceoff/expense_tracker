import express, { request } from "express";
import { db, saveDatabase } from "./database.js";

const app = express();
const PORT = 3000;
app.use(express.json());
app.use(express.static("public"));

function query(sql, params = {}) {
  const statement = db.prepare(sql);
  statement.bind(params);
  const rows = [];
  while (statement.step()) {
    rows.push(statement.getAsObject());
  }
  statement.free();
  return rows;
}

app.get("/api/categories", (req, res) => {
  const categories = query(`
        SELECT * FROM categories
        ORDER BY name;
        `);
  res.json(categories);
});

app.get("/api/transactions", (req, res) => {
  const transactions = query(`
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

  res.json(transactions);
});

app.post("/api/transactions", (req, res) => {
  const { title, amount, type, date, categoryId } = req.body;
  if (!title || !amount || !type || !date || !categoryId) {
    return res.status(400).json({ error: "Заполните все поля!" });
  }
  if (type !== "income" && type !== "expense") {
    return res.status(400).json({ error: "Неверный тип операции!" });
  }
  db.run(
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
  const transactions = query(`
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

  const income = +transactions[0].income;
  const expense = +transactions[0].expense;
  res.status(200).json({ income, expense, balance: income - expense });
});

app.listen(PORT, () => {
  console.log(`Server started: http://localhost:${PORT}`);
});
