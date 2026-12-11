import fs from 'fs';
import path from 'path';
import db from './db.js';
import { JSDOM } from 'jsdom';
import express from 'express';
import { nanoid } from 'nanoid';
import { verifyJWT } from './auth.js';
import createDOMPurify from 'dompurify';
import { requireAuth, csp } from './middleware.js';
import { createUser, findUserByUsername, verifyPassword, getUserById } from './auth.js';

const router = express.Router();
const uploadsDir = path.join(process.cwd(), 'uploads');
const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

function sanitize(input) {
  const escapeString = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const sanitizeRow = (row) => {
    const sanitized = {};
    for (const key in row) {
      if (Object.prototype.hasOwnProperty.call(row, key)) {
        sanitized[key] = typeof row[key] === "string" ? escapeString(row[key]) : row[key];
      }
    }
    return sanitized;
  };

  return Array.isArray(input) ? input.map((row) => sanitizeRow(row)) : sanitizeRow(input);
}

router.get('/', (_req, res) => res.render('index', {title: 'Welcome'}));

router.get('/login', (_req, res) => {
  res.render('login', { error: null, title: 'Login'});
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  console.log(username, password);
  const user = await findUserByUsername(username);
  if (!user) return res.status(401).render('login', { error: 'Invalid credentials',  title: 'Login'});
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return res.status(401).render('login', { error: 'Invalid credentials', title: 'Login'});
  req.session.user = { id: user.id, username: user.username, token: user.token, is_admin: !!user.is_admin };
  res.redirect('/recipes');
});

router.get('/register', (_req, res) => {
  res.render('register', { error: null, title: 'Reigster' });
});

router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  try {
    await createUser(username, password, 0);
    res.redirect('/login');
  } catch (e) {
    res.status(400).render('register', { error: 'Username taken', title: 'Reigster' });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

router.get('/recipe/upload', requireAuth, (_req, res) => {
  res.render('upload', {title: 'Upload'});
});

router.post('/recipe/upload', requireAuth, (req, res) => {
  let { name, ingredients, steps } = req.body;

  name = (name ?? '').toString();
  ingredients = (ingredients ?? '').toString();
  steps = (steps ?? '').toString();

  const cleanName = DOMPurify.sanitize(name, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
  const cleanIngredients = DOMPurify.sanitize(ingredients, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
  const cleanSteps = DOMPurify.sanitize(steps, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();

  if (cleanName.length === 0) return res.status(400).send('name is required');
  if (cleanName.length > 100) return res.status(400).send('name too long');
  if (cleanIngredients.length > 200 || cleanSteps.length > 1000) {
    return res.status(400).send('content too long');
  }

  const date = new Date().toISOString();
  const filename = `${Date.now()}-${nanoid(6)}.json`;
  const filePath = path.join(uploadsDir, filename);

  const data = {
    username: req.session.user.username,
    name: cleanName,
    ingredients: ingredients,
    step: cleanSteps,
    date    
  };

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  
  db.run(
    'INSERT INTO recipes(user_id, name, ingredients, steps, date, filename) VALUES(?,?,?,?,?,?)',
    [req.session.user.id, cleanName, ingredients, cleanSteps, date, filename],
    function (err) {
      if (err) return res.status(500).send('DB error');
      
      res.redirect(`/recipe?id=${this.lastID}`);
    }
  );
});

router.get('/recipes', csp, (_req, res) => {
  res.render('recipes', {title: 'Recipes'});
});

router.get('/recipe', csp, (_req, res) => {
  res.render('recipe_detail', {title: 'Recipe'});
});

router.get('/user', async (req, res) => {
  const id = parseInt(req.query.id, 10);
  const user = await getUserById(id);
  if (!user) return res.status(404).send('User not found');

  res.render('index', {
    profile: { username: user.username, userId: user.id },
    title: 'My Page'
  });
});

router.get('/api/recipe/getAll', (_req, res) => {
  db.all(
    `SELECT r.id, r.name, r.date, u.username as author
     FROM recipes r JOIN users u ON r.user_id = u.id
     ORDER BY r.id DESC`, [], (err, rows) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.json(rows);
    }
  );
});

router.get('/api/recipe/:id(\\d+)', (req, res) => {
  const id = req.params.id;

  db.get(
    `SELECT r.*, u.username as author, u.id as author_id
     FROM recipes r JOIN users u ON r.user_id = u.id WHERE r.id = ?`,
    [id],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      if (!row) return res.status(404).json({ error: 'Not found' });
      res.json(row);
    }
  );
});

router.get('/api/recipes/user/:id(\\d+)', (req, res) => {
  const id = req.params.id;

  db.all(
    'SELECT id, name, date FROM recipes WHERE user_id = ? ORDER BY id DESC',
    [id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'DB error' });
      const sanitizedRows = sanitize(rows);
      res.json(sanitizedRows);
    }
  );
});

router.get('/api/recipe/delete', (req, res) => {
  const id = parseInt(req.query.id, 10);
  const token = req.query.token || '';
  const user = req.session.user;
  if (!user) return res.status(401).json({ error: 'Login required' });


  db.get(`SELECT * FROM recipes WHERE id = ?`, [id], (err, recipe) => {
    if (err || !recipe) return res.status(404).json({ error: err });

    const isOwner = recipe.user_id === user.id;
    const isAdmin = !!user.is_admin;

    if (!(isAdmin || (isOwner && token === user.token))) {
      return res.status(403).json({ error: 'Not permitted' });
    }

    db.run(`DELETE FROM recipes WHERE id = ?`, [id], (derr) => {
      if (derr) return res.status(500).json({ error: 'DB error' });
      try {
        const fp = path.join(uploadsDir, recipe.filename);
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      } catch (_) {}
      res.json({ ok: true });
    });
  });
});

router.post('/api/recipe/update', (req, res) => {
  const id = parseInt(req.body.id, 10);
  const token = req.body.token || '';
  let { name, ingredients, steps } = req.body;

  const user = req.session.user;
  if (!user) return res.status(401).json({ error: 'Login required' });

  const decoded = verifyJWT(token);
  if (!decoded || !decoded.is_admin) {
    return res.status(403).json({ error: 'Admin token required' });
  }

  db.get(`SELECT * FROM recipes WHERE id = ?`, [id], (err, recipe) => {
    if (err || !recipe) return res.status(404).json({ error: 'Recipe not found' });

    db.run(
      `UPDATE recipes SET name = ?, ingredients = ?, steps = ? WHERE id = ?`,
      [name, ingredients, steps, id],
      function (uerr) {
        if (uerr) return res.status(500).json({ error: 'DB error' });

        try {
          const filePath = path.join(uploadsDir, recipe.filename);
          const jsonData = {
            username: user.username,
            name: name,
            ingredients,
            steps,
            date: recipe.date
          };

          fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2), 'utf-8');
        } catch (writeErr) {
          return res.status(200).json({ ok: true, updatedId: id, fileWarning: 'File write failed' });
        }

        res.json({ ok: true, updatedId: id });
      }
    );
  });
});

export default router;