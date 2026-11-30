import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import puppeteer from 'puppeteer-core';

const url = process.env.APP_URL || 'http://localhost:5173';
const origin = new URL(url).origin;
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const devices = [
  { name: 'Desktop wide', width: 1440, height: 900 },
  { name: 'Laptop', width: 1180, height: 800 },
  { name: 'Tablet landscape', width: 1024, height: 768 },
  { name: 'Tablet portrait', width: 768, height: 1024 },
  { name: 'Phone', width: 390, height: 844 },
  { name: 'Small phone', width: 320, height: 700 },
];

const isLocalApp = ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
const dbPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'taskflow.db');
const testEmail = `responsive-test-${Math.random().toString(36).slice(2, 10)}@example.com`;
const testPassword = 'ResponsiveTest123!';

function cleanTestUsers() {
  if (!isLocalApp || !fs.existsSync(dbPath)) return;
  try {
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA foreign_keys = ON;');
    db.prepare("DELETE FROM users WHERE email LIKE 'responsive-test-%@example.com'").run();
    db.close();
  } catch {
    // Best-effort cleanup; checks still run if the local DB is locked.
  }
}

cleanTestUsers();
const signup = await fetch(`${origin}/api/auth/signup`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Responsive Test', email: testEmail, password: testPassword }),
});
assert.equal(signup.status, 201, 'could not create the responsive test account');

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

try {
  for (const device of devices) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewport({ width: device.width, height: device.height, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.waitForSelector('.auth-page', { timeout: 15000 });

    const authMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      fields: document.querySelectorAll('.auth-field').length,
      guest: !!document.querySelector('.auth-guest'),
    }));
    assert.ok(authMetrics.overflow <= 1, `${device.name}: sign-in page has ${authMetrics.overflow}px horizontal overflow`);
    assert.ok(authMetrics.fields >= 4, `${device.name}: sign-up form fields missing`);
    assert.equal(authMetrics.guest, false, `${device.name}: guest option should be hidden`);

    await page.evaluate(() => document.querySelector('.auth-switch button').click());
    await page.waitForFunction(
      () => !!document.querySelector('input[autocomplete="current-password"]'),
      { timeout: 5000 },
    );
    await page.evaluate(async ({ email, password }) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const set = (el, value) => {
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set(document.querySelector('input[autocomplete="email"]'), email);
      set(document.querySelector('input[autocomplete="current-password"]'), password);
      await wait(80);
      document.querySelector('.auth-submit').click();
    }, { email: testEmail, password: testPassword });

    await page.waitForFunction(
      () => document.querySelector('.task-card') || document.querySelector('.empty-state'),
      { timeout: 15000 },
    );

    const metrics = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect();
      const cols = (selector) => {
        const element = document.querySelector(selector);
        return element ? getComputedStyle(element).gridTemplateColumns.split(' ').length : 0;
      };
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        cards: document.querySelectorAll('.task-card').length,
        emptyState: document.querySelectorAll('.empty-state').length,
        sidebarX: Math.round(rect('.sidebar')?.left ?? -999),
        menu: getComputedStyle(document.querySelector('.menu-button')).display,
        mobileNav: getComputedStyle(document.querySelector('.mobile-nav')).display,
        metricCols: cols('.metrics-grid'),
        boardCols: cols('.board'),
      };
    });

    assert.ok(metrics.overflow <= 1, `${device.name}: horizontal overflow of ${metrics.overflow}px`);
    assert.equal(metrics.cards + metrics.emptyState, 1, `${device.name}: expected either task cards or an empty state`);
    assert.deepEqual(errors, [], `${device.name}: console errors: ${errors.join(' | ')}`);

    if (device.width > 950) {
      assert.ok(metrics.sidebarX >= 0, `${device.name}: sidebar should be visible`);
      assert.equal(metrics.mobileNav, 'none', `${device.name}: mobile nav should be hidden`);
      assert.equal(metrics.metricCols, device.width > 900 ? 4 : 2, `${device.name}: unexpected metric columns`);
    } else {
      assert.ok(metrics.sidebarX < 0, `${device.name}: sidebar should be off-canvas`);
      assert.equal(metrics.menu, 'grid', `${device.name}: menu button should be visible`);
      assert.equal(metrics.mobileNav, 'flex', `${device.name}: mobile nav should be visible`);
      assert.equal(metrics.metricCols, device.width > 900 ? 4 : 2, `${device.name}: unexpected metric columns`);
      if (device.width <= 720 && metrics.cards > 0) assert.equal(metrics.boardCols, 1, `${device.name}: board should be single column`);
    }

    console.log(`✓ ${device.name} ${device.width}×${device.height} — signed in, ${metrics.cards} card(s), ${metrics.emptyState ? 'empty state' : 'board'}, no overflow`);
    await context.close();
  }
} finally {
  await browser.close();
  cleanTestUsers();
}

console.log('\nAll responsive checks passed.');
