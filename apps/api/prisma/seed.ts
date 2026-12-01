/* Demo seed: one user with ~26 applications spread over 10 weeks, full stage history,
 * tasks, notes and contacts — enough data for the board and analytics to look real.
 * Login: demo@jobtracker.dev / demo1234 */
import { PrismaClient, Stage } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { extractSkills } from '../src/nlp/keywords';

const prisma = new PrismaClient();
const DAY = 86_400_000;
const now = Date.now();
const ago = (d: number, h = 10) => new Date(now - d * DAY + (h - 12) * 3_600_000);
const ahead = (d: number, h = 10) => new Date(now + d * DAY + (h - 12) * 3_600_000);

const JD = {
  fe: 'We are looking for a Frontend Engineer with strong React, TypeScript and Next.js skills. Experience with Tailwind, REST and GraphQL APIs, testing with Jest/Playwright and Git workflows. Bonus: system design.',
  be: 'Backend Engineer: build microservices in Node.js / NestJS and Go. PostgreSQL, Redis, Kafka, Docker, Kubernetes on AWS. Strong data structures and algorithms. CI/CD experience.',
  fs: 'Full Stack Developer — React + Node.js, PostgreSQL, REST APIs, Docker, AWS. Agile team, unit tests, Git.',
  ml: 'Machine Learning Engineer: Python, PyTorch, TensorFlow, NLP, SQL, Docker, GCP. Deploy models with FastAPI. Deep learning experience preferred.',
  data: 'Data Analyst: SQL, Python, dashboards, Agile stakeholders. Exposure to machine learning and GCP or Azure is a plus.',
  sde: 'Software Development Engineer: Java, Spring Boot, data structures, algorithms, distributed systems, AWS, Linux, Git.',
};

type Seed = {
  company: string; role: string; loc: string; source: string; jd: keyof typeof JD;
  path: Stage[]; start: number; gaps?: number[]; salary?: string; tags?: string[];
};

const SEEDS: Seed[] = [
  { company: 'Stripe', role: 'Frontend Engineer', loc: 'Bengaluru', source: 'Referral', jd: 'fe', path: ['APPLIED', 'SCREEN', 'TECH', 'HM', 'OFFER'], start: 62, gaps: [3, 6, 8, 5], salary: '₹42 LPA', tags: ['dream', 'referral'] },
  { company: 'Atlassian', role: 'Software Engineer II', loc: 'Bengaluru', source: 'LinkedIn', jd: 'be', path: ['APPLIED', 'OA', 'TECH', 'HM'], start: 40, gaps: [4, 7, 9], salary: '₹35 LPA', tags: ['priority'] },
  { company: 'Razorpay', role: 'Backend Engineer', loc: 'Bengaluru', source: 'Careers page', jd: 'be', path: ['APPLIED', 'OA', 'TECH'], start: 30, gaps: [5, 8], tags: ['fintech'] },
  { company: 'Google', role: 'Software Engineer, University Grad', loc: 'Hyderabad', source: 'Careers page', jd: 'sde', path: ['APPLIED', 'OA', 'REJECT'], start: 55, gaps: [6, 10], tags: ['dream'] },
  { company: 'Microsoft', role: 'SDE Intern', loc: 'Hyderabad', source: 'Campus', jd: 'sde', path: ['APPLIED', 'OA', 'SCREEN', 'TECH'], start: 26, gaps: [3, 6, 7] },
  { company: 'Swiggy', role: 'Full Stack Developer', loc: 'Bengaluru', source: 'LinkedIn', jd: 'fs', path: ['APPLIED', 'SCREEN'], start: 18, gaps: [6] },
  { company: 'Zomato', role: 'Frontend Engineer', loc: 'Gurugram', source: 'LinkedIn', jd: 'fe', path: ['APPLIED', 'REJECT'], start: 48, gaps: [12] },
  { company: 'Flipkart', role: 'SDE I', loc: 'Bengaluru', source: 'Referral', jd: 'sde', path: ['APPLIED', 'OA', 'SCREEN', 'TECH', 'HM', 'OFFER', 'ACCEPTED'], start: 70, gaps: [2, 5, 6, 6, 4, 3], salary: '₹32 LPA', tags: ['referral'] },
  { company: 'CRED', role: 'Backend Engineer', loc: 'Bengaluru', source: 'Wellfound', jd: 'be', path: ['APPLIED'], start: 9 },
  { company: 'Postman', role: 'Software Engineer', loc: 'Remote', source: 'Careers page', jd: 'fs', path: ['APPLIED', 'OA'], start: 14, gaps: [4] },
  { company: 'Freshworks', role: 'Full Stack Developer', loc: 'Chennai', source: 'Naukri', jd: 'fs', path: ['APPLIED', 'SCREEN', 'REJECT'], start: 44, gaps: [5, 9] },
  { company: 'Sarvam AI', role: 'Machine Learning Engineer', loc: 'Bengaluru', source: 'LinkedIn', jd: 'ml', path: ['APPLIED', 'OA', 'SCREEN'], start: 21, gaps: [3, 6], tags: ['ai'] },
  { company: 'Meesho', role: 'Data Analyst', loc: 'Bengaluru', source: 'LinkedIn', jd: 'data', path: ['APPLIED'], start: 6 },
  { company: 'PhonePe', role: 'Software Engineer', loc: 'Pune', source: 'Naukri', jd: 'be', path: ['APPLIED', 'REJECT'], start: 35, gaps: [8] },
  { company: 'Uber', role: 'Software Engineer I', loc: 'Bengaluru', source: 'Referral', jd: 'be', path: ['APPLIED', 'OA', 'SCREEN', 'TECH', 'REJECT'], start: 58, gaps: [3, 7, 6, 5], tags: ['referral'] },
  { company: 'Zerodha', role: 'Frontend Developer', loc: 'Bengaluru', source: 'Careers page', jd: 'fe', path: ['APPLIED'], start: 4 },
  { company: 'Notion', role: 'Product Engineer', loc: 'Remote', source: 'LinkedIn', jd: 'fe', path: ['SAVED'], start: 2, tags: ['remote'] },
  { company: 'Vercel', role: 'Developer Experience Engineer', loc: 'Remote', source: 'Careers page', jd: 'fe', path: ['SAVED'], start: 1, tags: ['remote', 'dream'] },
  { company: 'Groww', role: 'Backend Engineer', loc: 'Bengaluru', source: 'LinkedIn', jd: 'be', path: ['APPLIED', 'OA'], start: 11, gaps: [3] },
  { company: 'Juspay', role: 'Software Engineer', loc: 'Bengaluru', source: 'Campus', jd: 'fs', path: ['APPLIED', 'OA', 'REJECT'], start: 50, gaps: [2, 6] },
  { company: 'Hasura', role: 'Software Engineer — GraphQL', loc: 'Remote', source: 'Wellfound', jd: 'fs', path: ['WITHDRAWN'], start: 38 },
  { company: 'Amazon', role: 'SDE I', loc: 'Bengaluru', source: 'Careers page', jd: 'sde', path: ['APPLIED', 'OA', 'TECH'], start: 24, gaps: [2, 9] },
  { company: 'Adobe', role: 'Member of Technical Staff', loc: 'Noida', source: 'Referral', jd: 'sde', path: ['APPLIED', 'SCREEN'], start: 16, gaps: [4] },
  { company: 'Dunzo', role: 'Data Analyst', loc: 'Bengaluru', source: 'Naukri', jd: 'data', path: ['APPLIED', 'REJECT'], start: 28, gaps: [10] },
  { company: 'Gojek', role: 'Machine Learning Engineer', loc: 'Bengaluru', source: 'LinkedIn', jd: 'ml', path: ['SAVED'], start: 3, tags: ['ai'] },
  { company: 'Browserstack', role: 'Software Engineer', loc: 'Mumbai', source: 'LinkedIn', jd: 'fs', path: ['APPLIED'], start: 8 },
];

const TASKS: Partial<Record<Stage, [string, number][]>> = {
  APPLIED: [['Follow up with recruiter', 2]],
  OA: [['Complete online assessment', 1]],
  SCREEN: [['Recruiter screen call', 1], ['Prepare "Tell me about yourself"', 0]],
  TECH: [['Technical interview — DSA round', 2], ['Revise system design notes', 1]],
  HM: [['Hiring manager interview', 3], ['Send thank-you email', 4]],
  OFFER: [['Negotiate offer / compare CTC', 2]],
  SAVED: [['Tailor resume & apply', 1]],
};

async function main() {
  await prisma.$transaction([
    prisma.stageEvent.deleteMany(), prisma.note.deleteMany(), prisma.document.deleteMany(), prisma.task.deleteMany(),
    prisma.contact.deleteMany(), prisma.application.deleteMany(), prisma.company.deleteMany(), prisma.user.deleteMany(),
  ]);

  const user = await prisma.user.create({
    data: { email: 'demo@jobtracker.dev', name: 'Demo Candidate', password: await bcrypt.hash('demo1234', 10) },
  });

  for (const s of SEEDS) {
    const company = await prisma.company.upsert({
      where: { name: s.company }, update: {},
      create: { name: s.company, website: `https://${s.company.toLowerCase().replace(/[^a-z]/g, '')}.com`, location: s.loc },
    });
    let t = s.start;
    const events: { from: Stage | null; to: Stage; at: Date; note?: string }[] = [];
    let prev: Stage | null = null;
    s.path.forEach((stage, i) => {
      if (i > 0) t -= s.gaps?.[i - 1] ?? 4;
      events.push({ from: prev, to: stage, at: ago(Math.max(t, 0.2), 9 + i), note: i === 0 ? 'Created' : undefined });
      prev = stage;
    });
    const final = s.path[s.path.length - 1];
    const app = await prisma.application.create({
      data: {
        userId: user.id, companyId: company.id, roleTitle: s.role, location: s.loc, source: s.source,
        url: `https://${s.company.toLowerCase().replace(/[^a-z]/g, '')}.com/careers/${Math.floor(1000 + Math.random() * 9000)}`,
        salaryNote: s.salary, stage: final, jdText: JD[s.jd], skills: extractSkills(JD[s.jd]), tags: s.tags ?? [],
        appliedAt: s.path[0] === 'APPLIED' ? ago(s.start) : null, createdAt: ago(s.start),
        events: { create: events },
      },
    });

    for (const [title, d] of TASKS[final] ?? []) {
      await prisma.task.create({ data: { applicationId: app.id, title, dueAt: ahead(d, 11 + d) } });
    }
    if (['TECH', 'HM', 'OFFER', 'ACCEPTED', 'REJECT'].includes(final) && s.path.length > 2) {
      await prisma.task.create({ data: { applicationId: app.id, title: 'Recruiter screen call', dueAt: ago(s.start - 4), done: true } });
      await prisma.note.create({
        data: { applicationId: app.id, content: `Recruiter call went well — team works on ${extractSkills(JD[s.jd]).slice(0, 3).join(', ')}. Ask about on-call and growth path.`, createdAt: ago(s.start - 4) },
      });
    }
    if (final === 'REJECT') {
      await prisma.note.create({ data: { applicationId: app.id, content: 'Rejected after round. Feedback: practise graph problems + communicate trade-offs earlier.', createdAt: ago(1) } });
    }
    if (s.source === 'Referral' || ['HM', 'OFFER', 'TECH'].includes(final)) {
      await prisma.contact.create({
        data: { userId: user.id, companyId: company.id, applicationId: app.id, name: ['Ananya Rao', 'Rahul Mehta', 'Priya Nair', 'Karan Shah', 'Meera Iyer'][Math.floor(Math.random() * 5)], title: s.source === 'Referral' ? 'Senior Engineer (referrer)' : 'Technical Recruiter', email: `talent@${s.company.toLowerCase().replace(/[^a-z]/g, '')}.com` },
      });
    }
    if (s.path.length > 1) {
      await prisma.document.create({ data: { applicationId: app.id, kind: 'resume', filename: `Resume_${s.company.replace(/\s/g, '')}.pdf`, url: 'seed/resume.pdf', size: 184_000 } });
    }
  }
  console.log(`Seeded ${SEEDS.length} applications for ${user.email} (password: demo1234)`);
}

main().finally(() => prisma.$disconnect());
