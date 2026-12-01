import type { Stage } from './api';

export const BOARD_STAGES: Stage[] = ['SAVED', 'APPLIED', 'OA', 'SCREEN', 'TECH', 'HM', 'OFFER', 'REJECT'];
export const ALL_STAGES: Stage[] = ['SAVED', 'APPLIED', 'OA', 'SCREEN', 'TECH', 'HM', 'OFFER', 'ACCEPTED', 'REJECT', 'WITHDRAWN'];

export const STAGE_META: Record<Stage, { label: string; dot: string; chip: string; hex: string }> = {
  SAVED: { label: 'Saved', dot: 'bg-slate-400', chip: 'bg-slate-100 text-slate-700 ring-slate-200', hex: '#94a3b8' },
  APPLIED: { label: 'Applied', dot: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700 ring-sky-200', hex: '#0ea5e9' },
  OA: { label: 'Online Assessment', dot: 'bg-cyan-500', chip: 'bg-cyan-50 text-cyan-700 ring-cyan-200', hex: '#06b6d4' },
  SCREEN: { label: 'Screen', dot: 'bg-violet-500', chip: 'bg-violet-50 text-violet-700 ring-violet-200', hex: '#8b5cf6' },
  TECH: { label: 'Technical', dot: 'bg-indigo-500', chip: 'bg-indigo-50 text-indigo-700 ring-indigo-200', hex: '#6366f1' },
  HM: { label: 'Hiring Manager', dot: 'bg-fuchsia-500', chip: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200', hex: '#d946ef' },
  OFFER: { label: 'Offer', dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', hex: '#10b981' },
  ACCEPTED: { label: 'Accepted', dot: 'bg-green-600', chip: 'bg-green-50 text-green-700 ring-green-200', hex: '#16a34a' },
  REJECT: { label: 'Rejected', dot: 'bg-rose-500', chip: 'bg-rose-50 text-rose-700 ring-rose-200', hex: '#f43f5e' },
  WITHDRAWN: { label: 'Withdrawn', dot: 'bg-zinc-400', chip: 'bg-zinc-100 text-zinc-600 ring-zinc-200', hex: '#a1a1aa' },
};

export function relDays(iso: string): string {
  const d = (new Date(iso).getTime() - Date.now()) / 86_400_000;
  const r = Math.round(d);
  if (Math.abs(d) < 1) {
    const h = Math.round(d * 24);
    if (h === 0) return 'now';
    return h > 0 ? `in ${h}h` : `${-h}h ago`;
  }
  return r > 0 ? `in ${r}d` : `${-r}d ago`;
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function initials(name?: string | null) {
  return (name ?? '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

const LOGO_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1'];
export function colorFor(name?: string | null) {
  let h = 0;
  for (const c of name ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return LOGO_COLORS[h % LOGO_COLORS.length];
}
