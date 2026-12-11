import fs from 'fs';
import morgan from 'morgan';
import express from 'express';
import puppeteer from 'puppeteer';
import bodyParser from 'body-parser';

const app = express();
const PORT = process.env.PORT || 4000;
const TARGET_ORIGIN = process.env.TARGET_ORIGIN || 'http://app:3000';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const FLAG =  fs.readFileSync("/flag", "utf-8").trim() || 'DH{fake_flag}';

app.use(morgan('dev'));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

function sleep(time){
  return new Promise((resolve) => {
    setTimeout(resolve, time);
  })
}

app.get('/', (_req, res)=> {
  res.redirect('/report');
})

app.get('/report', (_req, res) => {
  res.type('html').send(`
    <h2>Report URL</h2>
    <form method="post" action="/report">
      <label>Path (e.g., /recipes or /recipe?id=1)</label>
      <input name="path" style="width:400px" required />
      <button type="submit">Visit</button>
    </form>
  `);
});

app.post('/report', async (req, res) => {
  const path = (req.body.path || '').toString();
  if (!path.startsWith('/')) return res.status(400).send('path must start with /');

  const url = TARGET_ORIGIN + path;
  console.log(url);
  try {
    const browser = await puppeteer.launch({
      headless: true,
      product: 'firefox',
      executablePath: "/usr/bin/firefox",
      ignoreHTTPSErrors: true
    });
    const page = await browser.newPage();
    await page.goto(`${TARGET_ORIGIN}/login`, { waitUntil: 'domcontentloaded' });
    await page.type('input[name="username"]', ADMIN_USERNAME, { delay: 10 });
    await page.type('input[name="password"]', ADMIN_PASSWORD, { delay: 10 });
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: "domcontentloaded" })
    ]);

    const cookie = {
      name: 'FLAG',
      value: FLAG,
      domain: 'app',
      path: '/',
      httpOnly: false
    };
    await page.setCookie(cookie);

    await page.goto(url, { timeout: 3000 });
    await sleep(2000);

    await page.close();
    await browser.close();
    res.json({ ok: true, visited: url });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.listen(PORT, () => console.log(`BOT listening on http://0.0.0.0:${PORT}`));
