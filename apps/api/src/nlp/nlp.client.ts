import { extractSkills } from './keywords';

/**
 * Calls the optional FastAPI NLP service (NLP_URL). Falls back to the in-process
 * extractor if the service is not configured or unreachable.
 */
export async function fetchSkills(text: string): Promise<{ skills: string[]; source: 'nlp-service' | 'local' }> {
  const base = process.env.NLP_URL;
  if (base) {
    try {
      const r = await fetch(`${base.replace(/\/$/, '')}/keywords`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(3000),
      });
      if (r.ok) {
        const { skills } = (await r.json()) as { skills: string[] };
        return { skills, source: 'nlp-service' };
      }
    } catch {
      /* fall through */
    }
  }
  return { skills: extractSkills(text), source: 'local' };
}
