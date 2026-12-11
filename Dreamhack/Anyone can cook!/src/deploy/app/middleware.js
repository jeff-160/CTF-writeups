import crypto from 'crypto';

export function requireAuth(req, res, next) {
  if (req.session.user) return next();
  res.redirect('/login');
}

export function attachLocals(req, res, next) {
  res.locals.currentUser = req.session?.user || null;
  next();
}

export function csp(req, res, next) {
  const nonce = crypto.randomBytes(16).toString('base64');
  res.locals.cspNonce = nonce;

  res.setHeader(
    "Content-Security-Policy",
    `default-src 'self'; script-src 'self' 'nonce-${nonce}'; object-src 'none'; base-uri 'self';`
  );
  next();
}