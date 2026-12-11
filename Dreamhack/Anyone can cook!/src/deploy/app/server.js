import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import router from './routes.js';
import db, { init } from './db.js';
import { fileURLToPath } from 'url';
import bodyParser from 'body-parser';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import methodOverride from 'method-override';
import { attachLocals } from './middleware.js';
import expressLayouts from 'express-ejs-layouts';
import { createUser, findUserByUsername } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, 'uploads');

const app = express();
const PORT = process.env.PORT || 3000;

init();

(async () => {
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

  let admin = await findUserByUsername(adminUser);
  if (!admin) {
    await createUser(adminUser, adminPass, 1);
    console.log(`[seed] Admin created: ${adminUser}/${adminPass}`);
    admin = await findUserByUsername(adminUser);
  }

  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const name = 'Ratatouille';
  const ingredients =
    `Eggplant, Zucchini, Yellow Squash, Red Bell Pepper, Tomatoes,\n` +
    `Onion, Garlic, Olive Oil, Salt, Pepper, Herbes de Provence`;
  const steps =
    `1) Slice all vegetables thinly.\n` +
    `2) Make a simple tomato sauce (onion+garlic+tomatoes, simmer).\n` +
    `3) Spread sauce in a pan, shingle sliced veg in a spiral.\n` +
    `4) Drizzle oil, season, cover and bake 40–50 min at 180°C.`;
  const date = new Date().toISOString();
  const filename = 'ratatouille.json';

  db.get('SELECT id FROM recipes WHERE name = ? AND user_id = ?', [name, admin.id], (err, row) => {
    if (row) return;

    const jsonPath = path.join(uploadsDir, filename);
    const jsonData = { username: admin.username, name, ingredients, steps, date };
    try { fs.writeFileSync(jsonPath, JSON.stringify(jsonData, null, 2)); } catch (_) {}

    db.run(
      'INSERT INTO recipes(user_id, name, ingredients, steps, date, filename) VALUES(?,?,?,?,?,?)',
      [admin.id, name, ingredients, steps, date, filename]
    );
  });
})();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout','layout');

app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(methodOverride('_method'));

app.use(session({
  secret: crypto.randomBytes(16).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true }
}));

app.use(attachLocals); 

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', (_req, res, next) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  next();
}, express.static(uploadsDir));

app.get('/static/styles.css', (_req, res) => {
  res.type('text/css').send(`body{font-family:system-ui;margin:2rem} table{border-collapse:collapse;width:100%} td,th{border:1px solid #ddd;padding:.5rem}`);
});

app.use('/', router);

app.listen(PORT, () => console.log(`APP listening on http://0.0.0.0:${PORT}`));