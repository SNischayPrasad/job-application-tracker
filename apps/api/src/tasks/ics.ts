import { createEvent, createEvents, EventAttributes } from 'ics';

export interface IcsTask {
  id: string;
  title: string;
  dueAt: Date;
  roleTitle?: string;
  companyName?: string | null;
  url?: string | null;
}

function toArray(d: Date): [number, number, number, number, number] {
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()];
}

export function toEvent(t: IcsTask): EventAttributes {
  const ctx = [t.roleTitle, t.companyName].filter(Boolean).join(' @ ');
  return {
    uid: `${t.id}@jobtracker`,
    start: toArray(t.dueAt),
    startInputType: 'utc',
    startOutputType: 'utc',
    duration: { minutes: 30 },
    title: `Job Tracker: ${t.title}`,
    description: ctx ? `${t.title} — ${ctx}` : t.title,
    url: t.url ?? undefined,
    alarms: [{ action: 'display', description: t.title, trigger: { minutes: 30, before: true } }],
  };
}

export function taskToIcs(t: IcsTask): string {
  const { error, value } = createEvent(toEvent(t));
  if (error || !value) throw error ?? new Error('ICS generation failed');
  return value;
}

export function tasksToIcs(ts: IcsTask[]): string {
  if (!ts.length) return 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:jobtracker\r\nEND:VCALENDAR\r\n';
  const { error, value } = createEvents(ts.map(toEvent));
  if (error || !value) throw error ?? new Error('ICS generation failed');
  return value;
}
