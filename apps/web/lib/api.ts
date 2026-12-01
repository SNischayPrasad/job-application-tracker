export type Stage = 'SAVED' | 'APPLIED' | 'OA' | 'SCREEN' | 'TECH' | 'HM' | 'OFFER' | 'REJECT' | 'WITHDRAWN' | 'ACCEPTED';

export interface Company { id: string; name: string; website?: string | null }
export interface Task { id: string; applicationId: string; title: string; dueAt: string; done: boolean; remindedAt?: string | null; application?: { id: string; roleTitle: string; stage: Stage; company?: Company | null } }
export interface Note { id: string; content: string; createdAt: string }
export interface Doc { id: string; kind: string; filename: string; size: number; createdAt: string }
export interface Contact { id: string; name: string; email?: string | null; phone?: string | null; title?: string | null; notes?: string | null; company?: Company | null; application?: { id: string; roleTitle: string } | null }
export interface StageEvent { id: string; from: Stage | null; to: Stage; note?: string | null; at: string }
export interface Application {
  id: string; roleTitle: string; location?: string | null; source?: string | null; url?: string | null; salaryNote?: string | null;
  stage: Stage; statusNote?: string | null; jdText?: string | null; skills: string[]; tags: string[];
  appliedAt?: string | null; createdAt: string; updatedAt: string; company?: Company | null;
  tasks: Task[]; docs?: Doc[]; notes?: Note[]; contacts?: Contact[]; events?: StageEvent[];
  _count?: { tasks: number; docs: number; notes: number };
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    ...rest,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 401 && typeof window !== 'undefined' && !location.pathname.startsWith('/login')) {
    location.href = '/login';
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message ?? res.statusText;
    throw new ApiError(res.status, msg);
  }
  const ct = res.headers.get('content-type') ?? '';
  return (ct.includes('json') ? res.json() : res.text()) as Promise<T>;
}
