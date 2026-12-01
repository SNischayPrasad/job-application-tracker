import { computeMetrics, AppForMetrics } from './metrics';

const d = (day: number) => new Date(Date.UTC(2026, 0, day));

const apps: AppForMetrics[] = [
  { stage: 'SAVED', source: 'LinkedIn', appliedAt: null, createdAt: d(1), events: [{ from: null, to: 'SAVED', at: d(1) }] },
  { stage: 'APPLIED', source: 'LinkedIn', appliedAt: d(2), createdAt: d(2), events: [{ from: null, to: 'APPLIED', at: d(2) }] },
  {
    stage: 'REJECT', source: 'Referral', appliedAt: d(2), createdAt: d(2),
    events: [{ from: null, to: 'APPLIED', at: d(2) }, { from: 'APPLIED', to: 'OA', at: d(6) }, { from: 'OA', to: 'REJECT', at: d(9) }],
  },
  {
    stage: 'OFFER', source: 'Referral', appliedAt: d(3), createdAt: d(3),
    events: [{ from: null, to: 'APPLIED', at: d(3) }, { from: 'APPLIED', to: 'SCREEN', at: d(5) }, { from: 'SCREEN', to: 'TECH', at: d(10) }, { from: 'TECH', to: 'OFFER', at: d(20) }],
  },
];

describe('computeMetrics', () => {
  const m = computeMetrics(apps);

  it('excludes saved-only applications from applied totals', () => {
    expect(m.totals.applied).toBe(3);
  });

  it('builds a cumulative funnel from stage history', () => {
    const get = (s: string) => m.funnel.find((f) => f.stage === s)!.count;
    expect(get('APPLIED')).toBe(3);
    expect(get('OA')).toBe(2); // rejected-after-OA and offer both passed OA rank
    expect(get('OFFER')).toBe(1);
  });

  it('computes response and offer rates', () => {
    expect(m.responseRate).toBeCloseTo(2 / 3);
    expect(m.offerRate).toBeCloseTo(1 / 3);
    expect(m.avgResponseDays).toBeCloseTo(3); // (4 + 2) / 2
  });

  it('groups by source', () => {
    expect(m.bySource[0]).toEqual({ source: 'Referral', applied: 2, responded: 2 });
  });
});
