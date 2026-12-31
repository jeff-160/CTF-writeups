import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

import express from 'express';
import ejs from 'ejs';
import { JSDOM } from 'jsdom';
import DOMPurify from 'dompurify';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function createServer() {
  const app = express();

  app.use((req, _res, next) => {
    req.requestNonce =
      Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex');
    next();
  });

  app.use((req, res, next) => {
    const policies = [
      "base-uri 'none'",
      process.env.NODE_ENV === 'production'
        ? "default-src 'none'"
        : "default-src 'self'",
      process.env.NODE_ENV === 'production'
        ? "connect-src 'self'"
        : "connect-src 'self' ws:",
      `script-src 'self' 'nonce-${req.requestNonce}'`,
      process.env.NODE_ENV === 'production'
        ? `style-src 'self' 'unsafe-inline' 'nonce-${req.requestNonce}'`
        : `style-src 'self' 'unsafe-inline'`,
      "img-src 'self' data:",
    ];
    res.setHeader('Content-Security-Policy', policies.join('; '));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');

    next();
  });

  app.get('/check', async (req, res) => {
    if (!('url' in req.query)) {
      return res.status(400).end();
    }

    const url = new URL(req.query.url);
    url.host = 'localhost:5173';

    if (!url.toString().startsWith('http://localhost:5173/')) {
      return res.status(400).end();
    }

    let FLAG = '**FLAG**';
    try {
      FLAG = fs.readFileSync('../flag.txt', 'utf-8').trim();
    } catch (e) {}

    let script = ``;
    script += `import { default as check } from "./check.js";`;
    script += `check("${btoa(url.toString())}", "${btoa(FLAG)}");`;

    const args = [
      ...process.versions.node.split('.').shift() < '22'
        ? ['--experimental-detect-module']
        : [],
      '-e',
      script
    ];

    console.log('node', args);
    spawn('node', args);

    res.status(204).end();
  });
  
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist'));
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);
    app.use((req, _res, next) => {
      req.vite = vite;
      next();
    });
  }

  app.use('*', async (req, res, next) => {
    const url = req.originalUrl;

    let state = {};
    try {
      Object.assign(state, JSON.parse(atob(req.query.share)));
    } catch (e) {}

    const memo = state.memo || '';

    if (req.query.mode === 'raw') {
      return res.status(200).set('Content-Type', 'text/plain').end(memo);
    }

    try {
      const window = new JSDOM('').window;
      const purify = DOMPurify(window);

      let template = await ejs.renderFile(
        path.resolve(__dirname, 'index.html'),
        {
          isProd: process.env.NODE_ENV === 'production',
          nonce: req.requestNonce,
          memo: purify.sanitize(memo),
        }
      );

      if (req.vite) {
        template = await req.vite.transformIndexHtml(url, template);
      }

      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e) {
      req.vite?.ssrFixStacktrace(e);
      next(e);
    }
  });

  app.listen(5173, () => {
    console.log('Server is running on http://localhost:5173');
  });
}

createServer();
