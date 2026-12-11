import path from 'path';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'data', 'recipes.db');

sqlite3.verbose();
const db = new sqlite3.Database(DB_PATH);

export function init() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      token TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0
    );`);

    db.run(`CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      steps TEXT NOT NULL,
      date TEXT NOT NULL,
      filename TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );`);
  });
}

export default db;
