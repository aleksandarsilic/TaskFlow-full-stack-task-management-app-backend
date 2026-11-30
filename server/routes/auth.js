import { Router } from 'express';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { db } from '../db.js';
import { ApiError } from './tasks.js';

export const authRouter = Router();

const COOKIE = 'taskflow_session';
const SESSION_DAYS = 7;

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const expected = Buffer.from(key, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function readToken(req) {
  const cookie = req.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  return cookie ? cookie.slice(COOKIE.length + 1) : null;
}

function publicUser(row) {
  return { id: Number(row.id), name: row.name, email: row.email };
}

function createSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expires);
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400000,
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true',
  });
  return token;
}

function currentUser(req) {
  const token = readToken(req);
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?
  `).get(token, new Date().toISOString());
  return row ? publicUser(row) : null;
}

export function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Sign in to continue.' });
  req.user = user;
  next();
}

function validateCredentials(body, { withName = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'Request body must be a JSON object.');
  const data = {};

  if (withName) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 60) {
      throw new ApiError(400, '"name" must be between 2 and 60 characters.');
    }
    data.name = body.name.trim();
  }

  if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    throw new ApiError(400, 'Enter a valid email address.');
  }
  data.email = body.email.trim().toLowerCase();

  if (typeof body.password !== 'string' || body.password.length < 8) {
    throw new ApiError(400, '"password" must be at least 8 characters.');
  }
  data.password = body.password;

  return data;
}

// GET /api/auth/me — current session user (or null)
authRouter.get('/me', (req, res) => {
  res.json({ user: currentUser(req) });
});

// POST /api/auth/signup — create an account and start a session
authRouter.post('/signup', (req, res, next) => {
  try {
    const data = validateCredentials(req.body, { withName: true });
    const exists = db.prepare('SELECT 1 FROM users WHERE email = ?').get(data.email);
    if (exists) throw new ApiError(409, 'An account with that email already exists. Try signing in.');

    const result = db.prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
      .run(data.name, data.email, hashPassword(data.password), new Date().toISOString());
    const userId = Number(result.lastInsertRowid);
    createSession(res, userId);
    res.status(201).json({ user: { id: userId, name: data.name, email: data.email } });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/signin — verify credentials and start a session
authRouter.post('/signin', (req, res, next) => {
  try {
    const data = validateCredentials(req.body);
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(data.email);
    if (!row || !verifyPassword(data.password, row.password_hash)) {
      throw new ApiError(401, 'Incorrect email or password.');
    }
    createSession(res, Number(row.id));
    res.json({ user: publicUser(row) });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/signout — end the current session
authRouter.post('/signout', (req, res) => {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

export { currentUser };
