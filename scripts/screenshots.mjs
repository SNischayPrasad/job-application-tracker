// Captures marketing screenshots of the running app.
//   LinkedIn  → screenshots/linkedin/*.png   (1920×1080, 16:9)
//   Instagram → screenshots/instagram/*.png  (1080×1350, 4:5 portrait posters)
// Usage: BASE_URL=http://localhost:3000 node scripts/screenshots.mjs
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), '../apps/web/package.json'));
const { chromium } = require('@playwright/test');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const OUT = join(ROOT, 'screenshots');
const RAW = join(OUT, 'raw');

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });
await Promise.all(['linkedin', 'instagram', 'raw'].map((d) => mkdir(join(OUT, d), { recursive: true })));

async function login(page) {
  await page.goto(`${BASE}/login`);
  await page.getByRole('button', { name: 'Explore the demo account' }).click();
  await page.waitForURL('**/dashboard');
  await page.waitForSelector('text=Response rate');
  await page.waitForTimeout(800);
}

// ---------- 1. LinkedIn: 1600×900 CSS px @1.2x = 1920×1080 ----------
const li = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
const p = await li.newPage();

await p.goto(`${BASE}/login`);
await p.waitForTimeout(600);
await p.screenshot({ path: join(OUT, 'linkedin', '01-login.png') });

await login(p);
await p.screenshot({ path: join(OUT, 'linkedin', '02-pipeline-board.png') });

await p.getByText('Frontend Engineer', { exact: true }).first().click();
await p.waitForSelector('text=Stage timeline');
await p.waitForTimeout(500);
await p.getByPlaceholder('Paste your resume text').fill('Frontend developer: React, TypeScript, Next.js, Tailwind, REST APIs, Git, Jest. Built dashboards and design systems.');
await p.getByRole('button', { name: 'Score my resume' }).click();
await p.waitForTimeout(600);
await p.screenshot({ path: join(OUT, 'linkedin', '03-application-detail.png') });

await p.goto(`${BASE}/reports`);
await p.waitForSelector('text=Stage conversion funnel');
await p.waitForTimeout(1500);
await p.screenshot({ path: join(OUT, 'linkedin', '04-analytics.png') });
await p.screenshot({ path: join(RAW, 'analytics-full.png'), fullPage: true });

await p.goto(`${BASE}/tasks`);
await p.waitForSelector('text=Never miss a follow-up');
await p.waitForTimeout(500);
await p.screenshot({ path: join(OUT, 'linkedin', '05-tasks-reminders.png') });

await p.goto(`${BASE}/import`);
await p.getByPlaceholder('https://jobs.lever.co').fill('https://jobs.lever.co/acme/backend');
await p.getByPlaceholder(/Acme is hiring/).fill('Acme is hiring a Senior Backend Engineer to scale our payments platform.\nYou will build microservices in Go and Node.js, with PostgreSQL, Redis and Kafka, deployed via Docker and Kubernetes on AWS. CI/CD and system design experience required.');
await p.waitForTimeout(300);
await p.screenshot({ path: join(OUT, 'linkedin', '06-import-quick-add.png') });

await p.goto(`${BASE}/applications`);
await p.waitForSelector('table');
await p.waitForTimeout(500);
await p.screenshot({ path: join(OUT, 'linkedin', '07-applications-list.png') });

// Raw crops at 2x for the Instagram posters
const raw = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, storageState: await li.storageState() });
const r = await raw.newPage();
for (const [name, path, wait] of [
  ['board', '/dashboard', 'text=Response rate'],
  ['analytics', '/reports', 'text=Stage conversion funnel'],
  ['tasks', '/tasks', 'text=Never miss a follow-up'],
  ['list', '/applications', 'table'],
]) {
  await r.goto(`${BASE}${path}`);
  await r.waitForSelector(wait);
  await r.waitForTimeout(1500);
  await r.screenshot({ path: join(RAW, `${name}.png`) });
}
await r.goto(`${BASE}/dashboard`);
await r.waitForSelector('text=Response rate');
await r.getByText('Frontend Engineer', { exact: true }).first().click();
await r.waitForSelector('text=Stage timeline');
await r.waitForTimeout(600);
await r.locator('aside.animate-slide-in').screenshot({ path: join(RAW, 'detail-drawer.png') });

// Mobile (PWA) view
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, storageState: await li.storageState() });
const m = await mob.newPage();
await m.goto(`${BASE}/reports`);
await m.waitForSelector('text=Stage conversion funnel');
await m.waitForTimeout(1500);
await m.screenshot({ path: join(RAW, 'mobile-analytics.png') });

// ---------- 2. Instagram posters 1080×1350 ----------
const posterTpl = await readFile(join(ROOT, 'scripts', 'poster.html'), 'utf8');
const toData = async (f) => `data:image/png;base64,${(await readFile(join(RAW, f))).toString('base64')}`;
const POSTERS = [
  { file: '01-cover.png', layout: 'cover', kicker: 'Full-stack project', title: 'I built a Job Application Tracker', sub: 'Next.js · NestJS · Prisma · PostgreSQL · BullMQ/Redis · FastAPI', img: 'board.png' },
  { file: '02-pipeline.png', layout: 'shot', kicker: '01 — Pipeline', title: 'Kanban board for every application', sub: 'Drag cards from Saved → Applied → OA → Interviews → Offer. Every move is logged for analytics.', img: 'board.png' },
  { file: '03-detail.png', layout: 'drawer', kicker: '02 — Everything in one place', title: 'Tasks, notes, docs & contacts per role', sub: 'Stage timeline, reminders with .ics invites, resume/CL uploads and JD keywords.', img: 'detail-drawer.png' },
  { file: '04-analytics.png', layout: 'shot', kicker: '03 — Analytics', title: 'Know where your funnel leaks', sub: 'Stage conversion, response rate by source, avg. days to reply and weekly velocity.', img: 'analytics.png' },
  { file: '05-reminders.png', layout: 'shot', kicker: '04 — Reminders', title: 'Never miss a follow-up', sub: 'BullMQ delayed jobs fire 30 min before a deadline and generate calendar invites.', img: 'tasks.png' },
  { file: '06-mobile.png', layout: 'phone', kicker: '05 — Installable PWA', title: 'Works on your phone, too', sub: 'Responsive UI, app manifest and a service worker that caches the shell.', img: 'mobile-analytics.png' },
  { file: '07-stack.png', layout: 'stack', kicker: 'Under the hood', title: 'The architecture', sub: '', img: null },
];

const ig = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const pg = await ig.newPage();
for (const [i, ps] of POSTERS.entries()) {
  const html = posterTpl
    .replaceAll('{{LAYOUT}}', ps.layout)
    .replaceAll('{{KICKER}}', ps.kicker)
    .replaceAll('{{TITLE}}', ps.title)
    .replaceAll('{{SUB}}', ps.sub)
    .replaceAll('{{PAGE}}', `${i + 1}/${POSTERS.length}`)
    .replaceAll('{{IMG}}', ps.img ? await toData(ps.img) : '');
  const tmp = join(RAW, `poster-${i}.html`);
  await writeFile(tmp, html);
  await pg.goto(pathToFileURL(tmp).href);
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: join(OUT, 'instagram', ps.file) });
}

await browser.close();
console.log(`Screenshots written to ${OUT}`);
