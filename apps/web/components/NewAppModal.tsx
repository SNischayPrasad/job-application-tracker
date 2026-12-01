'use client';
import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { api, type Stage } from '@/lib/api';
import { ALL_STAGES, STAGE_META } from '@/lib/stages';
import { Button, Input, Label, Textarea } from './ui';

export function NewAppModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [tab, setTab] = useState<'manual' | 'quick'>('quick');
  const [f, setF] = useState({ roleTitle: '', companyName: '', location: '', source: 'LinkedIn', url: '', stage: 'APPLIED' as Stage, jdText: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const app = tab === 'quick'
        ? await api('/applications/quick-add', { method: 'POST', json: { url: f.url || undefined, jdText: f.jdText } })
        : await api('/applications', { method: 'POST', json: Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '')) });
      onCreated(app.id);
    } catch (e: any) {
      setErr(e.message); setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/40 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-lift">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">Add application</h3>
          <button type="button" onClick={onClose} className="rounded p-1 text-ink-400 hover:bg-ink-100"><X size={18} /></button>
        </div>
        <div className="mt-4 inline-flex rounded-lg bg-ink-100 p-1 text-xs font-medium">
          {(['quick', 'manual'] as const).map((t) => (
            <button type="button" key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 ${tab === t ? 'bg-white shadow-sm' : 'text-ink-500'}`}>{t === 'quick' ? '✨ Quick add from JD' : 'Manual entry'}</button>
          ))}
        </div>
        {tab === 'quick' ? (
          <div className="mt-4 space-y-3">
            <div><Label>Job URL</Label><Input placeholder="https://boards.greenhouse.io/company/jobs/123" value={f.url} onChange={set('url')} /></div>
            <div><Label>Paste the job description</Label><Textarea rows={7} required placeholder="Acme is hiring a Backend Engineer… Python, AWS, Docker…" value={f.jdText} onChange={set('jdText')} /></div>
            <p className="flex items-center gap-1.5 text-[11px] text-ink-500"><Sparkles size={12} className="text-brand-500" /> Role, company and required skills are auto-filled from the text — no scraping.</p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="col-span-2"><Label>Role title</Label><Input required value={f.roleTitle} onChange={set('roleTitle')} placeholder="Software Engineer" /></div>
            <div><Label>Company</Label><Input value={f.companyName} onChange={set('companyName')} placeholder="Acme" /></div>
            <div><Label>Location</Label><Input value={f.location} onChange={set('location')} placeholder="Remote" /></div>
            <div><Label>Source</Label>
              <select value={f.source} onChange={set('source')} className="h-9 w-full rounded-lg border border-ink-200 px-2 text-sm">
                {['LinkedIn', 'Referral', 'Careers page', 'Campus', 'Naukri', 'Wellfound', 'Other'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div><Label>Stage</Label>
              <select value={f.stage} onChange={set('stage')} className="h-9 w-full rounded-lg border border-ink-200 px-2 text-sm">
                {ALL_STAGES.map((s) => <option key={s} value={s}>{STAGE_META[s].label}</option>)}
              </select>
            </div>
            <div className="col-span-2"><Label>Posting URL</Label><Input value={f.url} onChange={set('url')} placeholder="https://…" /></div>
            <div className="col-span-2"><Label>Job description (optional — used for keyword extraction)</Label><Textarea rows={3} value={f.jdText} onChange={set('jdText')} /></div>
          </div>
        )}
        {err && <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</div>}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={busy}>{tab === 'quick' ? 'Extract & add' : 'Add application'}</Button>
        </div>
      </form>
    </div>
  );
}
