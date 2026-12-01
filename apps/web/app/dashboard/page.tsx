'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { CalendarClock, FileText, Plus, Search, StickyNote } from 'lucide-react';
import { api, type Application, type Stage } from '@/lib/api';
import { BOARD_STAGES, STAGE_META, relDays } from '@/lib/stages';
import { Shell } from '@/components/Shell';
import { AppDetail } from '@/components/AppDetail';
import { NewAppModal } from '@/components/NewAppModal';
import { Button, Input, Logo, Tag } from '@/components/ui';

export default function Board() {
  const [apps, setApps] = useState<Application[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const [summary, setSummary] = useState<any>(null);

  const load = useCallback(() => {
    api<Application[]>(`/applications${search ? `?search=${encodeURIComponent(search)}` : ''}`).then(setApps);
    api('/reports/summary').then(setSummary);
  }, [search]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  const cols = useMemo(() => {
    const g: Record<string, Application[]> = Object.fromEntries(BOARD_STAGES.map((s) => [s, []]));
    for (const a of apps) (g[a.stage === 'ACCEPTED' ? 'OFFER' : a.stage === 'WITHDRAWN' ? 'REJECT' : a.stage] ??= []).push(a);
    return g;
  }, [apps]);

  async function move(id: string, stage: Stage) {
    setApps((xs) => xs.map((a) => (a.id === id ? { ...a, stage } : a))); // optimistic
    await api(`/applications/${id}/stage`, { method: 'PATCH', json: { stage, note: `Moved to ${STAGE_META[stage].label}` } });
    load();
  }

  return (
    <Shell
      title="Pipeline"
      subtitle="Drag cards between stages · click a card for tasks, notes, docs and keywords"
      actions={
        <div className="flex items-center gap-2">
          <div className="relative hidden md:block">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input className="w-64 pl-8" placeholder="Search role, company, skill…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button onClick={() => setAdding(true)}><Plus size={15} /> Add application</Button>
        </div>
      }
    >
      {summary && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
          <Kpi label="Active pipeline" value={summary.totals.active} hint={`${summary.totals.all} tracked`} />
          <Kpi label="Response rate" value={`${Math.round(summary.responseRate * 100)}%`} hint={`${summary.totals.responded}/${summary.totals.applied} applied`} />
          <Kpi label="Avg. time to response" value={summary.avgResponseDays ? `${summary.avgResponseDays.toFixed(1)}d` : '—'} hint="applied → first reply" />
          <Kpi label="Offers" value={summary.totals.offers} hint={`${(summary.offerRate * 100).toFixed(1)}% offer rate`} accent />
          <Kpi label="Tasks due this week" value={summary.tasks.dueThisWeek} hint={summary.tasks.overdue ? `${summary.tasks.overdue} overdue` : 'nothing overdue'} />
        </div>
      )}

      <div className="scroll-thin -mx-6 overflow-x-auto px-6 pb-4">
        <div className="grid grid-cols-[repeat(8,minmax(236px,1fr))] gap-3">
          {BOARD_STAGES.map((s) => (
            <div
              key={s}
              onDragOver={(e) => { e.preventDefault(); setDragOver(s); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => { e.preventDefault(); setDragOver(null); const id = e.dataTransfer.getData('text/plain'); if (id) move(id, s); }}
              className={clsx('flex min-h-[60vh] flex-col rounded-2xl p-2 transition', dragOver === s ? 'bg-brand-50 ring-2 ring-brand-300' : 'bg-ink-100/70')}
            >
              <div className="mb-2 flex items-center gap-2 px-1.5 pt-1">
                <span className={clsx('h-2 w-2 rounded-full', STAGE_META[s].dot)} />
                <span className="truncate text-[12px] font-semibold text-ink-800">{STAGE_META[s].label}</span>
                <span className="ml-auto rounded-full bg-white px-1.5 text-[11px] font-semibold text-ink-500">{cols[s]?.length ?? 0}</span>
              </div>
              <div className="space-y-2">
                {cols[s]?.map((a) => <AppCard key={a.id} a={a} onOpen={() => setOpen(a.id)} />)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {open && <AppDetail appId={open} onClose={() => setOpen(null)} onChange={load} />}
      {adding && <NewAppModal onClose={() => setAdding(false)} onCreated={(id) => { setAdding(false); load(); setOpen(id); }} />}
    </Shell>
  );
}

function Kpi({ label, value, hint, accent }: { label: string; value: React.ReactNode; hint?: string; accent?: boolean }) {
  return (
    <div className={clsx('rounded-2xl border p-4 shadow-card', accent ? 'border-transparent bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white' : 'border-ink-200/70 bg-white')}>
      <div className={clsx('text-[11px] font-medium uppercase tracking-wider', accent ? 'text-white/80' : 'text-ink-500')}>{label}</div>
      <div className="mt-1 font-display text-2xl font-bold">{value}</div>
      {hint && <div className={clsx('mt-0.5 text-[11px]', accent ? 'text-white/80' : 'text-ink-400')}>{hint}</div>}
    </div>
  );
}

function AppCard({ a, onOpen }: { a: Application; onOpen: () => void }) {
  const next = a.tasks?.[0];
  const overdue = next && new Date(next.dueAt) < new Date();
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', a.id)}
      onClick={onOpen}
      className="cursor-pointer rounded-xl border border-ink-200/60 bg-white p-3 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
    >
      <div className="flex items-start gap-2.5">
        <Logo name={a.company?.name} size={28} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold leading-tight text-ink-900">{a.roleTitle}</div>
          <div className="truncate text-[11px] text-ink-500">{a.company?.name ?? '—'} · {a.location ?? '—'}</div>
        </div>
      </div>
      {(a.stage === 'ACCEPTED' || a.stage === 'WITHDRAWN') && <div className="mt-2"><Tag>{STAGE_META[a.stage].label}</Tag></div>}
      {!!a.skills.length && (
        <div className="mt-2 flex flex-wrap gap-1">
          {a.skills.slice(0, 3).map((s) => <span key={s} className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">{s}</span>)}
          {a.skills.length > 3 && <span className="text-[10px] text-ink-400">+{a.skills.length - 3}</span>}
        </div>
      )}
      <div className="mt-2.5 flex items-center gap-2.5 whitespace-nowrap text-[10px] text-ink-400">
        {next && <span className={clsx('flex shrink-0 items-center gap-1 font-medium', overdue ? 'text-rose-600' : 'text-amber-600')}><CalendarClock size={11} />{relDays(next.dueAt)}</span>}
        {!!a._count?.docs && <span className="flex shrink-0 items-center gap-0.5"><FileText size={11} />{a._count.docs}</span>}
        {!!a._count?.notes && <span className="flex shrink-0 items-center gap-0.5"><StickyNote size={11} />{a._count.notes}</span>}
        {a.source && <span className="ml-auto min-w-0 truncate">{a.source}</span>}
      </div>
    </div>
  );
}
