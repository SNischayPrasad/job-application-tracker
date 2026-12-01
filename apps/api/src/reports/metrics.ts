import { Stage } from '@prisma/client';
import { FUNNEL } from '../common/stages';

export interface AppForMetrics {
  stage: Stage;
  source: string | null;
  appliedAt: Date | null;
  createdAt: Date;
  events: { from: Stage | null; to: Stage; at: Date }[];
}

const DAY = 86_400_000;

/** Highest pipeline stage an application ever reached (from its stage history). */
export function furthestRank(a: AppForMetrics): number {
  let best = FUNNEL.indexOf(a.stage);
  for (const e of a.events) best = Math.max(best, FUNNEL.indexOf(e.to));
  return best;
}

export function computeMetrics(apps: AppForMetrics[]) {
  const applied = apps.filter((a) => a.stage !== 'SAVED' || a.events.some((e) => e.to !== 'SAVED'));

  // Funnel: how many applications *reached* each stage (cumulative), not just sit in it.
  const funnel = FUNNEL.map((stage, i) => ({
    stage,
    // Withdrawn/rejected apps have no pipeline rank of their own; they still count as applied.
    count: applied.filter((a) => Math.max(furthestRank(a), 0) >= i).length,
  }));
  const conversion = funnel.map((f, i) => ({
    stage: f.stage,
    rate: i === 0 ? 1 : funnel[i - 1].count ? f.count / funnel[i - 1].count : 0,
  }));

  // Response = any movement after APPLIED (OA/screen/…/reject).
  const responded = applied.filter((a) => furthestRank(a) >= 1 || a.stage === 'REJECT');
  const responseRate = applied.length ? responded.length / applied.length : 0;

  const responseDays: number[] = [];
  for (const a of responded) {
    const start = a.appliedAt ?? a.events.find((e) => e.to === 'APPLIED')?.at ?? a.createdAt;
    const first = a.events.find((e) => e.at > start && e.to !== 'APPLIED' && e.to !== 'SAVED');
    if (first) responseDays.push((first.at.getTime() - start.getTime()) / DAY);
  }
  const avgResponseDays = responseDays.length ? responseDays.reduce((s, x) => s + x, 0) / responseDays.length : null;

  const offers = applied.filter((a) => furthestRank(a) >= FUNNEL.indexOf('OFFER')).length;
  const offerRate = applied.length ? offers / applied.length : 0;

  const current: Record<string, number> = {};
  for (const a of apps) current[a.stage] = (current[a.stage] ?? 0) + 1;

  const bySourceMap = new Map<string, { source: string; applied: number; responded: number }>();
  for (const a of applied) {
    const k = a.source || 'Other';
    const row = bySourceMap.get(k) ?? { source: k, applied: 0, responded: 0 };
    row.applied++;
    if (responded.includes(a)) row.responded++;
    bySourceMap.set(k, row);
  }
  const bySource = [...bySourceMap.values()].sort((x, y) => y.applied - x.applied);

  return {
    totals: { all: apps.length, applied: applied.length, responded: responded.length, offers, active: apps.filter((a) => !['REJECT', 'WITHDRAWN', 'ACCEPTED', 'SAVED'].includes(a.stage)).length },
    funnel,
    conversion,
    responseRate,
    avgResponseDays,
    offerRate,
    current,
    bySource,
  };
}
