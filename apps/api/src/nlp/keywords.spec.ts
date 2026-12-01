import { extractSkills, guessRoleAndCompany, matchScore } from './keywords';

describe('keywords', () => {
  it('extracts skills from JD text', () => {
    const s = extractSkills('We need Python, React and AWS. Bonus: Kubernetes, PostgreSQL. JavaScript a plus.');
    expect(s).toEqual(expect.arrayContaining(['python', 'react', 'aws', 'kubernetes', 'sql', 'javascript']));
    expect(s).not.toContain('java');
  });

  it('computes a match score', () => {
    const r = matchScore(['python', 'react', 'aws', 'docker'], 'Built React apps with Python backends');
    expect(r.score).toBe(50);
    expect(r.missing).toEqual(['aws', 'docker']);
  });

  it('guesses role and company from text', () => {
    const g = guessRoleAndCompany('Stripe is hiring a Backend Engineer to join payments.', 'https://stripe.com/jobs/1');
    expect(g.companyName).toBe('Stripe');
    expect(g.roleTitle).toBe('Backend Engineer');
  });

  it('falls back to the job-board slug', () => {
    const g = guessRoleAndCompany('Software Engineer Intern', 'https://boards.greenhouse.io/figma/jobs/123');
    expect(g.companyName).toBe('Figma');
    expect(g.roleTitle).toBe('Software Engineer Intern');
  });
});
