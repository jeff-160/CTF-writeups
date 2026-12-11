import db from './db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';


const JWT_SECRET = process.env.JWT_SECRET || 'fake_jwt_secret';

export function createUser(username, password, isAdmin = 0) {
  return new Promise(async (resolve, reject) => {
    try {
      const password_hash = await bcrypt.hash(password, 10);
      const stmt = db.prepare('INSERT INTO users(username, password_hash, token, is_admin) VALUES(?,?,?,?)');
      stmt.run(username, password_hash, '', isAdmin, function (err) {
        if (err) return reject(err);

        const id = this.lastID;
        const token = jwt.sign({ id, username, is_admin: !!isAdmin }, JWT_SECRET, { expiresIn: '1h' });

        db.run('UPDATE users SET token = ? WHERE id = ?', [token, id], (uErr) => {
          if (uErr) return reject(uErr);
          resolve({ id, username, token, is_admin: !!isAdmin });
        });
      });
    } catch (e) {
      reject(e);
    }
  });
}


export function findUserByUsername(username) {
  return new Promise((resolve) => {
    db.get('SELECT * FROM users WHERE username = ?', [username], (err, row) => {
      if (err) return resolve(null);
      resolve(row);
    });
  });
}

export function getUserById(id) {
  return new Promise((resolve) => {
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => resolve(row || null));
  });
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function verifyJWT(token) {
  try {
    return jwt.verify(token, JWT_SECRET); // { id, username, is_admin, iat, exp }
  } catch {
    return null;
  }
}
