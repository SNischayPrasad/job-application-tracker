'use client';
import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Shell } from '@/components/Shell';
import { Card } from '@/components/ui';
import { api, type Stage } from '@/lib/api';
import { STAGE_META, fmtDate } from '@/lib/stages';

const pct = (x: number) => `${Math.round(x * 100)}%`;

export default function Reports() {
  const [d, setD] = useState<any>(null);
  useEffect(() => { api('/reports/summary').then(setD); }, []);
  if (!d) return <Shell title="Analytics"><div className="text-sm text-ink-500">Loading…</div></Shell>;

  const funnelMax = d.funnel[0]?.count || 1;
  const pie = Object.entries(d.current as Record<Stage, number>).map(([stage, value]) => ({ stage: stage as Stage, value }));

  return (
    <Shell title="Analytics" subtitle="Funnel conversion, response rate and application velocity">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Applications sent" value={d.totals.applied} sub={`${d.totals.all} tracked in total`} />
        <Stat label="Response rate" value={pct(d.responseRate)} sub="moved past Applied" />
        <Stat label="Avg. days to response" value={d.avgResponseDays?.toFixed(1) ?? '—'} sub="applied → first reply" />
        <Stat label="Offer rate" value={pct(d.offerRate)} sub={`${d.totals.offers} offers`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <h3 className="font-display text-[15px] font-semibold">Stage conversion funnel</h3>
          <p className="text-xs text-ink-500">How many applications reached each stage, and step-to-step conversion</p>
          <div className="mt-5 space-y-2.5">
            {d.funnel.map((f: any, i: number) => (
              <div key={f.stage} className="flex items-center gap-3">
                <div className="w-32 shrink-0 text-xs font-medium text-ink-700">{STAGE_META[f.stage as Stage].label}</div>
                <div className="relative h-8 flex-1 overflow-hidden rounded-lg bg-ink-50">
                  <div className="flex h-full items-center rounded-lg px-2.5 text-xs font-bold text-white transition-all" style={{ width: `${Math.max((f.count / funnelMax) * 100, 6)}%`, background: STAGE_META[f.stage as Stage].hex }}>{f.count}</div>
                </div>
                <div className="w-14 text-right text-xs font-semibold text-ink-500">{i === 0 ? '—' : pct(d.conversion[i].rate)}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="font-display text-[15px] font-semibold">Where things stand</h3>
          <p className="text-xs text-ink-500">Current stage distribution</p>
          <div className="mt-2 flex items-center">
            <div className="h-52 w-1/2">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="stage" innerRadius={50} outerRadius={80} paddingAngle={2} stroke="none">
                    {pie.map((p) => <Cell key={p.stage} fill={STAGE_META[p.stage].hex} />)}
                  </Pie>
                  <Tooltip formatter={(v: any, n: any) => [v, STAGE_META[n as Stage]?.label ?? n]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-1/2 space-y-1.5">
              {pie.sort((a, b) => b.value - a.value).map((p) => (
                <li key={p.stage} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STAGE_META[p.stage].hex }} />
                  <span className="flex-1 text-ink-700">{STAGE_META[p.stage].label}</span>
                  <span className="font-semibold">{p.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-3">
          <h3 className="font-display text-[15px] font-semibold">Applications per week</h3>
          <p className="text-xs text-ink-500">Keep your weekly cadence consistent</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <AreaChart data={d.perWeek} margin={{ left: -20, right: 8 }}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f8" vertical={false} />
                <XAxis dataKey="week" tickFormatter={(w) => fmtDate(w)} tick={{ fontSize: 11, fill: '#8890b5' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#8890b5' }} axisLine={false} tickLine={false} />
                <Tooltip labelFormatter={(w) => `Week of ${fmtDate(String(w))}`} />
                <Area type="monotone" dataKey="cnt" name="Applications" stroke="#4f46e5" strokeWidth={2.5} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="font-display text-[15px] font-semibold">Response rate by source</h3>
          <p className="text-xs text-ink-500">Which channels actually get replies</p>
          <div className="mt-4 space-y-2.5">
            {d.bySource.map((s: any) => (
              <div key={s.source}>
                <div className="flex justify-between text-xs"><span className="font-medium text-ink-700">{s.source}</span><span className="text-ink-500">{s.responded}/{s.applied} · <b className="text-ink-800">{pct(s.responded / s.applied)}</b></span></div>
                <div className="mt-1 h-2 rounded-full bg-ink-100"><div className="h-2 rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500" style={{ width: pct(s.responded / s.applied) }} /></div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-5">
          <h3 className="font-display text-[15px] font-semibold">Most requested skills across your JDs</h3>
          <p className="text-xs text-ink-500">Extracted keywords — prioritise these on your resume</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <BarChart data={d.topSkills} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f8" vertical={false} />
                <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#5b6593' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#8890b5' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" name="JDs" radius={[6, 6, 0, 0]} fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </Shell>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return (
    <Card className="p-4">
      <div className="text-[11px] font-medium uppercase tracking-wider text-ink-500">{label}</div>
      <div className="mt-1 font-display text-3xl font-bold text-ink-950">{value}</div>
      <div className="text-[11px] text-ink-400">{sub}</div>
    </Card>
  );
}
