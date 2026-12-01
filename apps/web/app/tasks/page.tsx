'use client';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { BellRing, CalendarPlus, Check } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { AppDetail } from '@/components/AppDetail';
import { Button, Card, Empty, Logo, StageChip } from '@/components/ui';
import { api, type Task } from '@/lib/api';
import { relDays } from '@/lib/stages';

function bucket(t: Task) {
  if (t.done) return 'Done';
  const d = new Date(t.dueAt).getTime() - Date.now();
  if (d < 0) return 'Overdue';
  if (d < 86_400_000) return 'Today';
  if (d < 7 * 86_400_000) return 'This week';
  return 'Later';
}
const ORDER = ['Overdue', 'Today', 'This week', 'Later', 'Done'];

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const load = () => api<Task[]>('/tasks').then(setTasks);
  useEffect(() => { load(); }, []);

  async function toggle(t: Task) {
    await api(`/tasks/${t.id}`, { method: 'PATCH', json: { done: !t.done } });
    load();
  }

  const groups = ORDER.map((g) => [g, tasks.filter((t) => bucket(t) === g)] as const).filter(([, ts]) => ts.length);

  return (
    <Shell
      title="Tasks & Reminders"
      subtitle="Reminders are queued (BullMQ/Redis) to fire 30 minutes before each due time"
      actions={<a href="/api/tasks/calendar.ics"><Button variant="outline"><CalendarPlus size={15} /> Subscribe / export .ics</Button></a>}
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          {!groups.length && <Empty title="No tasks yet" hint="Add tasks from an application's detail panel." />}
          {groups.map(([g, ts]) => (
            <section key={g}>
              <h3 className={clsx('mb-2 text-[11px] font-semibold uppercase tracking-wider', g === 'Overdue' ? 'text-rose-600' : 'text-ink-500')}>{g} · {ts.length}</h3>
              <Card className="divide-y divide-ink-100">
                {ts.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <button onClick={() => toggle(t)} className={clsx('grid h-5 w-5 place-items-center rounded-md border', t.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-300 hover:border-brand-500')}>{t.done && <Check size={12} />}</button>
                    <Logo name={t.application?.company?.name} size={28} />
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setOpen(t.applicationId)}>
                      <div className={clsx('text-[13px] font-medium', t.done && 'text-ink-400 line-through')}>{t.title}</div>
                      <div className="text-[11px] text-ink-500">{t.application?.roleTitle} · {t.application?.company?.name}</div>
                    </div>
                    {t.application && <StageChip stage={t.application.stage} className="hidden md:inline-flex" />}
                    <div className="w-28 text-right">
                      <div className={clsx('text-xs font-semibold', g === 'Overdue' ? 'text-rose-600' : 'text-ink-700')}>{relDays(t.dueAt)}</div>
                      <div className="text-[10px] text-ink-400">{new Date(t.dueAt).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                    <a href={`/api/tasks/${t.id}/ics`} className="text-ink-300 hover:text-brand-600" title="Add to calendar"><CalendarPlus size={15} /></a>
                  </div>
                ))}
              </Card>
            </section>
          ))}
        </div>
        <Card className="h-fit bg-gradient-to-br from-ink-950 to-ink-800 p-5 text-white">
          <BellRing className="text-brand-400" />
          <h3 className="mt-3 font-display text-lg font-semibold">Never miss a follow-up</h3>
          <p className="mt-1 text-sm text-ink-300">Each task schedules a delayed BullMQ job. The worker generates an <b>.ics</b> invite 30 minutes before the deadline (email provider pluggable).</p>
          <ul className="mt-4 space-y-1.5 text-xs text-ink-300">
            <li>• {tasks.filter((t) => !t.done).length} open tasks</li>
            <li>• {tasks.filter((t) => bucket(t) === 'Overdue').length} overdue</li>
            <li>• {tasks.filter((t) => t.remindedAt).length} reminders delivered</li>
          </ul>
        </Card>
      </div>
      {open && <AppDetail appId={open} onClose={() => setOpen(null)} onChange={load} />}
    </Shell>
  );
}
