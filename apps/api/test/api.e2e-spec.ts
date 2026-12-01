/**
 * API integration tests (Jest + Supertest) against a real Postgres.
 * Run: npm run test:e2e   (needs DATABASE_URL pointing at a dev/test database)
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Job Tracker API (e2e)', () => {
  let app: INestApplication;
  let token: string;
  const email = `e2e-${Date.now()}@test.dev`;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.get(PrismaService).user.deleteMany({ where: { email } });
    await app.close();
  });

  it('rejects unauthenticated requests', () => request(app.getHttpServer()).get('/applications').expect(401));

  it('validates registration input', () =>
    request(app.getHttpServer()).post('/auth/register').send({ email: 'nope', password: 'x' }).expect(400));

  it('registers and logs in', async () => {
    await request(app.getHttpServer()).post('/auth/register').send({ email, password: 'password123', name: 'E2E' }).expect(201);
    const res = await request(app.getHttpServer()).post('/auth/login').send({ email, password: 'password123' }).expect(200);
    token = res.body.token;
    expect(res.headers['set-cookie'][0]).toMatch(/jt_token=.*HttpOnly/);
  });

  it('creates an application, moves stage, and reports funnel', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const created = await request(app.getHttpServer())
      .post('/applications').set(auth)
      .send({ roleTitle: 'Backend Engineer', companyName: 'E2E Inc', stage: 'APPLIED', jdText: 'Node.js, PostgreSQL, Docker' })
      .expect(201);
    expect(created.body.skills).toEqual(expect.arrayContaining(['node', 'sql', 'docker']));

    await request(app.getHttpServer()).patch(`/applications/${created.body.id}/stage`).set(auth).send({ stage: 'OA' }).expect(200);

    const task = await request(app.getHttpServer())
      .post('/tasks').set(auth)
      .send({ applicationId: created.body.id, title: 'Finish OA', dueAt: new Date(Date.now() + 86_400_000).toISOString() })
      .expect(201);
    const ics = await request(app.getHttpServer()).get(`/tasks/${task.body.id}/ics`).set(auth).expect(200);
    expect(ics.text).toContain('BEGIN:VCALENDAR');

    const summary = await request(app.getHttpServer()).get('/reports/summary').set(auth).expect(200);
    expect(summary.body.funnel.find((f: any) => f.stage === 'OA').count).toBe(1);
    expect(summary.body.responseRate).toBe(1);
  });

  it("does not leak other users' applications", async () => {
    const other = await request(app.getHttpServer()).post('/auth/register').send({ email: `x-${email}`, password: 'password123' });
    const list = await request(app.getHttpServer()).get('/applications').set({ Authorization: `Bearer ${other.body.token}` }).expect(200);
    expect(list.body).toHaveLength(0);
    await app.get(PrismaService).user.deleteMany({ where: { email: `x-${email}` } });
  });
});
