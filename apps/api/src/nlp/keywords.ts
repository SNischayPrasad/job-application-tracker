/**
 * Local keyword extractor — mirrors apps/nlp (FastAPI) so the API keeps working
 * when the optional NLP microservice is not running.
 */
export const SKILL_DICTIONARY: Record<string, string[]> = {
  python: ['python'],
  java: ['java(?!script)'],
  javascript: ['javascript'],
  typescript: ['typescript'],
  go: ['golang'],
  rust: ['rust'],
  'c++': ['c\\+\\+', 'cpp'],
  'c#': ['c#', '\\.net'],
  sql: ['sql', 'mysql', 'postgres(?:ql)?'],
  nosql: ['nosql', 'mongodb', 'dynamodb', 'cassandra'],
  react: ['react(?:\\.js)?'],
  'next.js': ['next\\.?js'],
  angular: ['angular'],
  vue: ['vue(?:\\.js)?'],
  node: ['node(?:\\.js)?'],
  nestjs: ['nest\\.?js'],
  django: ['django'],
  flask: ['flask'],
  fastapi: ['fastapi'],
  spring: ['spring(?: boot)?'],
  docker: ['docker'],
  kubernetes: ['kubernetes', 'k8s'],
  terraform: ['terraform'],
  aws: ['aws', 'amazon web services'],
  gcp: ['gcp', 'google cloud'],
  azure: ['azure'],
  'machine learning': ['machine learning', 'ml'],
  'deep learning': ['deep learning'],
  pytorch: ['pytorch'],
  tensorflow: ['tensorflow'],
  nlp: ['nlp', 'natural language processing'],
  'data structures': ['data structures?'],
  algorithms: ['algorithms?'],
  git: ['git', 'github'],
  rest: ['rest(?:ful)?'],
  graphql: ['graphql'],
  redis: ['redis'],
  kafka: ['kafka'],
  'ci/cd': ['ci/cd', 'continuous integration'],
  linux: ['linux'],
  tailwind: ['tailwind(?:css)?'],
  'system design': ['system design', 'distributed systems'],
  microservices: ['microservices?'],
  agile: ['agile', 'scrum'],
  testing: ['unit tests?', 'jest', 'pytest', 'playwright'],
};

const COMPILED = Object.entries(SKILL_DICTIONARY).map(([skill, patterns]) => ({
  skill,
  rx: patterns.map((p) => new RegExp(`(^|[^a-z0-9])${p}(?![a-z0-9])`, 'i')),
}));

export function extractSkills(text: string): string[] {
  const lower = ` ${(text || '').toLowerCase()} `;
  return COMPILED.filter(({ rx }) => rx.some((r) => r.test(lower)))
    .map(({ skill }) => skill)
    .sort();
}

/** Percentage of JD skills that also appear in the resume text. */
export function matchScore(jdSkills: string[], resumeText: string) {
  const have = new Set(extractSkills(resumeText));
  const matched = jdSkills.filter((s) => have.has(s));
  const missing = jdSkills.filter((s) => !have.has(s));
  const score = jdSkills.length ? Math.round((matched.length / jdSkills.length) * 100) : 0;
  return { score, matched, missing };
}

const ROLE_RX =
  /\b((?:senior|junior|staff|lead|principal|associate)?\s*(?:software|frontend|front-end|backend|back-end|full[- ]stack|data|ml|machine learning|devops|cloud|mobile|android|ios|platform|site reliability|qa|product)?\s*(?:engineer|developer|scientist|analyst|intern|manager|designer|architect)(?:\s+intern)?)\b/i;

const JOB_BOARDS = ['greenhouse.io', 'lever.co', 'ashbyhq.com', 'smartrecruiters.com', 'workable.com'];

/** Quick Add heuristics: guess role title + company from pasted JD text and/or URL. No server-side scraping. */
export function guessRoleAndCompany(text: string, url?: string): { roleTitle?: string; companyName?: string } {
  const src = text || '';
  const lines = src.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let roleTitle: string | undefined;
  let companyName: string | undefined;

  for (const l of lines.slice(0, 10)) {
    const m = l.match(/^(?:job title|title|role|position)\s*[:\-]\s*(.+)$/i);
    if (m) {
      roleTitle = m[1].trim();
      break;
    }
  }
  if (!roleTitle) {
    const m = src.match(ROLE_RX);
    if (m) roleTitle = m[1].replace(/\s+/g, ' ').trim();
  }

  const cm =
    src.match(/(?:company|employer)\s*[:\-]\s*([A-Z][\w&.\- ]{1,40})/i) ||
    src.match(/\b([A-Z][A-Za-z0-9&.\-]+)\s+is\s+(?:hiring|looking|seeking)/) ||
    src.match(/\bat\s+([A-Z][A-Za-z0-9&.\-]+(?:\s[A-Z][A-Za-z0-9&.\-]+){0,2})/);
  if (cm) companyName = cm[1].trim();

  if (!companyName && url) {
    try {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (JOB_BOARDS.some((b) => host.includes(b))) {
        const seg = u.pathname.split('/').filter(Boolean)[0];
        if (seg) companyName = seg;
      } else if (!/linkedin|indeed|glassdoor|naukri/.test(host)) {
        companyName = host.split('.').slice(-2, -1)[0];
      }
      if (companyName) companyName = companyName.charAt(0).toUpperCase() + companyName.slice(1);
    } catch {
      /* ignore malformed URL */
    }
  }
  if (roleTitle) roleTitle = roleTitle.replace(/\b\w/g, (c) => c.toUpperCase());
  return { roleTitle, companyName };
}
