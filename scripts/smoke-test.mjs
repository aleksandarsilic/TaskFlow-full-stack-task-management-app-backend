import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const base = process.env.API_URL || 'http://localhost:3002';
let isLocalApi = false;
try {
  isLocalApi = ['localhost', '127.0.0.1'].includes(new URL(base).hostname);
} catch {
  // Keep the default when API_URL is not a valid URL.
}
const dbPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'taskflow.db');

function cleanTestUsers(email) {
  if (!isLocalApi || !fs.existsSync(dbPath)) return;
  try {
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA foreign_keys = ON;');
    if (email) db.prepare('DELETE FROM users WHERE email = ?').run(email);
    else db.prepare("DELETE FROM users WHERE email LIKE 'smoke-test-%@example.com'").run();
    db.close();
  } catch {
    // Best-effort cleanup; tests still pass if the local DB is locked.
  }
}

function sessionCookie(response) {
  const header = response.headers.get('set-cookie') || '';
  const match = header.match(/taskflow_session=([^;]+)/);
  return match ? match[1] : null;
}

async function call(method, path, body, cookie) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = `taskflow_session=${cookie}`;
  const response = await fetch(`${base}${path}`, {
    method,
    headers: Object.keys(headers).length ? headers : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = response.status === 204 ? null : await response.json();
  return { status: response.status, payload, cookie: sessionCookie(response) };
}

const health = await call('GET', '/api/health');
assert.equal(health.status, 200);
assert.equal(health.payload.status, 'ok');
console.log('✓ health check');

cleanTestUsers();

// Auth flow
const authEmail = `smoke-test-${Math.random().toString(36).slice(2, 10)}@example.com`;
const authPassword = 'SmokeTest123!';

const anonymous = await call('GET', '/api/auth/me');
assert.equal(anonymous.status, 200);
assert.equal(anonymous.payload.user, null);
console.log('✓ auth session starts empty');

const badSignup = await call('POST', '/api/auth/signup', {
  name: 'A', email: 'not-an-email', password: 'short',
});
assert.equal(badSignup.status, 400);
console.log('✓ signup validation');

const signup = await call('POST', '/api/auth/signup', {
  name: 'Smoke Test', email: authEmail, password: authPassword,
});
assert.equal(signup.status, 201);
assert.equal(signup.payload.user.email, authEmail);
assert.ok(signup.cookie);
console.log('✓ signup creates account and session');

const me = await call('GET', '/api/auth/me', null, signup.cookie);
assert.equal(me.payload.user.id, signup.payload.user.id);
console.log('✓ session cookie restores user');

const duplicate = await call('POST', '/api/auth/signup', {
  name: 'Other User', email: authEmail, password: authPassword,
});
assert.equal(duplicate.status, 409);
console.log('✓ duplicate email rejected');

const wrongPassword = await call('POST', '/api/auth/signin', {
  email: authEmail, password: 'WrongPassword123!',
});
assert.equal(wrongPassword.status, 401);
console.log('✓ wrong password rejected');

const signin = await call('POST', '/api/auth/signin', {
  email: authEmail, password: authPassword,
});
assert.equal(signin.status, 200);
assert.ok(signin.cookie);
console.log('✓ signin works');

const signedInMe = await call('GET', '/api/auth/me', null, signin.cookie);
assert.equal(signedInMe.payload.user.email, authEmail);
console.log('✓ signin session valid');

const signout = await call('POST', '/api/auth/signout', undefined, signin.cookie);
assert.equal(signout.status, 200);
const signedOutMe = await call('GET', '/api/auth/me', null, signin.cookie);
assert.equal(signedOutMe.payload.user, null);
console.log('✓ signout clears session');

const anonymousTasks = await call('GET', '/api/tasks');
assert.equal(anonymousTasks.status, 401);
console.log('✓ protected endpoints reject anonymous requests');

// Remove leftovers from earlier interrupted test runs.
const session = signup.cookie;
const stale = await call('GET', '/api/tasks?q=Smoke%20test', null, session);
for (const task of stale.payload.tasks) {
  if (task.title.startsWith('Smoke test')) await call('DELETE', `/api/tasks/${task.id}`, null, session);
}

const title = `Smoke test ${Math.random().toString(36).slice(2, 8)}`;
const created = await call('POST', '/api/tasks', {
  title,
  description: 'Temporary task created by the API smoke test.',
  priority: 'high',
  category: 'Testing',
  dueDate: '2030-01-01',
}, session);
assert.equal(created.status, 201);
assert.equal(created.payload.title, title);
const id = created.payload.id;
console.log('✓ create task');

const fetched = await call('GET', `/api/tasks/${id}`, null, session);
assert.equal(fetched.payload.id, id);
console.log('✓ get task by id');

const patched = await call('PATCH', `/api/tasks/${id}`, { status: 'in_progress' }, session);
assert.equal(patched.payload.status, 'in_progress');
console.log('✓ patch task status');

const searched = await call('GET', `/api/tasks?q=${encodeURIComponent(title)}&status=in_progress&priority=high`, null, session);
assert.equal(searched.payload.tasks.length, 1);
assert.equal(searched.payload.tasks[0].id, id);
console.log('✓ search and filters');

const invalid = await call('POST', '/api/tasks', { title: '', priority: 'urgent' }, session);
assert.equal(invalid.status, 400);
assert.ok(invalid.payload.error);
console.log('✓ validation errors');

const stats = await call('GET', '/api/stats', null, session);
assert.equal(typeof stats.payload.total, 'number');
assert.equal(stats.payload.completionRate, Math.round((stats.payload.done / stats.payload.total) * 100));
console.log('✓ stats');

const categories = await call('GET', '/api/categories', null, session);
assert.equal(categories.status, 200);
console.log('✓ categories');

const removed = await call('DELETE', `/api/tasks/${id}`, null, session);
assert.equal(removed.status, 204);
const missing = await call('GET', `/api/tasks/${id}`, null, session);
assert.equal(missing.status, 404);
console.log('✓ delete task and 404 handling');

const html = await fetch(base).then((r) => r.text());
assert.ok(html.includes('<div id="root"></div>'));
console.log('✓ production static serving');

cleanTestUsers(authEmail);
if (isLocalApi) console.log('✓ auth test account cleaned up');

console.log('\nAll API smoke tests passed.');
