'use client';
import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Check, Download, ExternalLink, FileText, Gauge, Mail, Sparkles, Trash2, Upload, X } from 'lucide-react';
import clsx from 'clsx';
import { api, type Application, type Stage } from '@/lib/api';
import { ALL_STAGES, STAGE_META, fmtDate, relDays } from '@/lib/stages';
import { Button, Input, Logo, StageChip, Tag, Textarea } from './ui';

export function AppDetail({ appId, onClose, onChange }: { appId: string; onClose: () => void; onChange?: () => void }) {
  const [app, setApp] = useState<Application | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [note, setNote] = useState('');
  const [resume, setResume] = useState('');
  const [match, setMatch] = useState<{ score: number; matched: string[]; missing: string[] } | null>(null);
  const [kind, setKind] = useState('resume');
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setApp(await api<Application>(`/applications/${appId}`));
  }
  useEffect(() => { setMatch(null); load(); }, [appId]);
  const changed = async () => { await load(); onChange?.(); };

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle || !taskDue) return;
    await api('/tasks', { method: 'POST', json: { applicationId: appId, title: taskTitle, dueAt: new Date(taskDue).toISOString() } });
    setTaskTitle(''); setTaskDue('');
    changed();
  }
  async function toggleTask(id: string, done: boolean) {
    await api(`/tasks/${id}`, { method: 'PATCH', json: { done } });
    changed();
  }
  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    await api(`/applications/${appId}/notes`, { method: 'POST', json: { content: note } });
    setNote('');
    load();
  }
  async function setStage(stage: Stage) {
    await api(`/applications/${appId}/stage`, { method: 'PATCH', json: { stage } });
    changed();
  }
  async function upload(f: File) {
    const fd = new FormData();
    fd.append('file', f); fd.append('applicationId', appId); fd.append('kind', kind);
    await api('/docs', { method: 'POST', body: fd });
    load();
  }
  async function extract() {
    await api(`/applications/${appId}/skills`, { method: 'POST' });
    load();
  }
  async function runMatch() {
    setMatch(await api(`/applications/${appId}/match`, { method: 'POST', json: { resumeText: resume } }));
  }

  if (!app) return <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-[460px] border-l bg-white p-6 shadow-lift">Loading…</aside>;

  return (
    <>
      <div className="fixed inset-0 z-30 bg-ink-950/20" onClick={onClose} />
      <aside className="animate-slide-in scroll-thin fixed inset-y-0 right-0 z-40 w-full max-w-[460px] overflow-y-auto border-l border-ink-200 bg-white shadow-lift">
        <div className="sticky top-0 z-10 border-b border-ink-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-start gap-3">
            <Logo name={app.company?.name} size={40} />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-[17px] font-semibold leading-tight text-ink-950">{app.roleTitle}</h3>
              <div className="mt-0.5 text-[13px] text-ink-500">{app.company?.name ?? '—'} · {app.location ?? 'Location n/a'}</div>
            </div>
            <button onClick={onClose} className="rounded-md p-1 text-ink-400 hover:bg-ink-100"><X size={18} /></button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select value={app.stage} onChange={(e) => setStage(e.target.value as Stage)} className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs font-semibold" style={{ color: STAGE_META[app.stage].hex }}>
              {ALL_STAGES.map((s) => <option key={s} value={s}>{STAGE_META[s].label}</option>)}
            </select>
            {app.salaryNote && <Tag>{app.salaryNote}</Tag>}
            {app.source && <Tag>via {app.source}</Tag>}
            {app.tags.map((t) => <Tag key={t}>#{t}</Tag>)}
            {app.url && <a href={app.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-brand-600">Posting <ExternalLink size={12} /></a>}
          </div>
        </div>

        <div className="space-y-6 px-5 py-5">
          <Section title="Stage timeline">
            <ol className="relative ml-1.5 space-y-2.5 border-l border-ink-200 pl-4">
              {app.events?.map((e) => (
                <li key={e.id} className="relative">
                  <span className={clsx('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white', STAGE_META[e.to].dot)} />
                  <div className="flex items-center gap-2 text-xs"><StageChip stage={e.to} /><span className="text-ink-400">{fmtDate(e.at)}</span></div>
                  {e.note && e.note !== 'Created' && <div className="mt-0.5 text-xs text-ink-500">{e.note}</div>}
                </li>
              ))}
            </ol>
          </Section>

          <Section title="Tasks & reminders" right={<a href="/api/tasks/calendar.ics" className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600"><CalendarPlus size={12} /> Export .ics</a>}>
            <ul className="space-y-1.5">
              {app.tasks.map((t) => (
                <li key={t.id} className="group flex items-center gap-2.5 rounded-lg border border-ink-100 px-2.5 py-2">
                  <button onClick={() => toggleTask(t.id, !t.done)} className={clsx('grid h-4 w-4 place-items-center rounded border', t.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-300')}>{t.done && <Check size={11} />}</button>
                  <span className={clsx('flex-1 text-[13px]', t.done && 'text-ink-400 line-through')}>{t.title}</span>
                  <span className={clsx('text-[11px] font-medium', !t.done && new Date(t.dueAt) < new Date() ? 'text-rose-600' : 'text-ink-400')}>{relDays(t.dueAt)}</span>
                  <a href={`/api/tasks/${t.id}/ics`} title="Download calendar invite" className="text-ink-300 hover:text-brand-600"><CalendarPlus size={13} /></a>
                </li>
              ))}
            </ul>
            <form onSubmit={addTask} className="mt-2 flex gap-2">
              <Input placeholder="Add a task…" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} />
              <Input type="datetime-local" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="w-48" />
              <Button size="md">Add</Button>
            </form>
            <p className="mt-1.5 text-[11px] text-ink-400">A reminder fires 30 minutes before each due time.</p>
          </Section>

          <Section title="JD keywords" right={<button onClick={extract} className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600"><Sparkles size={12} /> Re-extract</button>}>
            {app.skills.length ? (
              <div className="flex flex-wrap gap-1.5">
                {app.skills.map((s) => (
                  <span key={s} className={clsx('rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', match ? (match.matched.includes(s) ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200') : 'bg-brand-50 text-brand-700 ring-brand-100')}>{s}</span>
                ))}
              </div>
            ) : <p className="text-xs text-ink-400">Paste the job description to extract required skills.</p>}
            <div className="mt-3 rounded-xl bg-ink-50 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-700"><Gauge size={13} /> Resume match score</div>
              <Textarea rows={3} placeholder="Paste your resume text to compare against this JD…" value={resume} onChange={(e) => setResume(e.target.value)} />
              <div className="mt-2 flex items-center gap-3">
                <Button size="sm" onClick={runMatch} disabled={!resume}>Score my resume</Button>
                {match && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className={clsx('font-display text-lg font-bold', match.score >= 70 ? 'text-emerald-600' : match.score >= 40 ? 'text-amber-600' : 'text-rose-600')}>{match.score}%</span>
                    <span className="text-ink-500">{match.missing.length ? `Missing: ${match.missing.slice(0, 4).join(', ')}` : 'All keywords covered'}</span>
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section title="Documents">
            <ul className="space-y-1.5">
              {app.docs?.map((d) => (
                <li key={d.id} className="flex items-center gap-2.5 rounded-lg border border-ink-100 px-2.5 py-2 text-[13px]">
                  <FileText size={15} className="text-brand-500" />
                  <span className="flex-1 truncate">{d.filename}</span>
                  <Tag>{d.kind}</Tag>
                  <a href={`/api/docs/${d.id}/download`} className="text-ink-400 hover:text-brand-600"><Download size={14} /></a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-9 rounded-lg border border-ink-200 px-2 text-sm">
                <option value="resume">Resume</option><option value="cover">Cover letter</option><option value="portfolio">Portfolio</option><option value="other">Other</option>
              </select>
              <input ref={fileRef} type="file" hidden accept=".pdf,.doc,.docx,.txt,.md,.rtf,.odt" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload size={14} /> Upload</Button>
            </div>
          </Section>

          {!!app.contacts?.length && (
            <Section title="Contacts">
              {app.contacts.map((c) => (
                <div key={c.id} className="flex items-center gap-2.5 rounded-lg border border-ink-100 px-2.5 py-2">
                  <div className="grid h-7 w-7 place-items-center rounded-full bg-ink-100 text-[11px] font-semibold text-ink-700">{c.name.split(' ').map((w) => w[0]).join('')}</div>
                  <div className="flex-1"><div className="text-[13px] font-medium">{c.name}</div><div className="text-[11px] text-ink-400">{c.title}</div></div>
                  {c.email && <a href={`mailto:${c.email}`} className="text-ink-400 hover:text-brand-600"><Mail size={14} /></a>}
                </div>
              ))}
            </Section>
          )}

          <Section title="Notes">
            <form onSubmit={addNote}>
              <Textarea rows={2} placeholder="Call notes, interviewer names, questions asked…" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="mt-2 flex justify-end"><Button size="sm" disabled={!note.trim()}>Save note</Button></div>
            </form>
            <ul className="mt-2 space-y-2">
              {app.notes?.map((n) => (
                <li key={n.id} className="rounded-lg bg-amber-50/60 px-3 py-2 text-[13px] text-ink-800 ring-1 ring-amber-100">
                  {n.content}
                  <div className="mt-1 text-[10px] text-ink-400">{fmtDate(n.createdAt)}</div>
                </li>
              ))}
            </ul>
          </Section>

          <div className="border-t border-ink-100 pt-4">
            <Button variant="danger" size="sm" onClick={async () => { if (confirm('Delete this application?')) { await api(`/applications/${appId}`, { method: 'DELETE' }); onChange?.(); onClose(); } }}>
              <Trash2 size={13} /> Delete application
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">{title}</h4>
        {right}
      </div>
      {children}
    </section>
  );
}
