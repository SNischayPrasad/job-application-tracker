'use client';
import { useEffect, useState } from 'react';
import { Mail, Plus, Trash2 } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button, Card, Empty, Input, Label, Logo } from '@/components/ui';
import { api, type Contact } from '@/lib/api';

export default function Contacts() {
  const [list, setList] = useState<Contact[]>([]);
  const [f, setF] = useState({ name: '', title: '', email: '', companyName: '' });
  const [err, setErr] = useState('');
  const load = () => api<Contact[]>('/contacts').then(setList);
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      await api('/contacts', { method: 'POST', json: Object.fromEntries(Object.entries(f).filter(([, v]) => v)) });
      setF({ name: '', title: '', email: '', companyName: '' });
      load();
    } catch (e: any) { setErr(e.message); }
  }

  return (
    <Shell title="Contacts" subtitle="Recruiters, referrers and interviewers — linked to companies and applications">
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {!list.length && <Empty title="No contacts yet" />}
          {list.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-fuchsia-100 font-display text-sm font-bold text-brand-700">{c.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-ink-900">{c.name}</div>
                  <div className="text-xs text-ink-500">{c.title ?? '—'}</div>
                </div>
                <button onClick={async () => { await api(`/contacts/${c.id}`, { method: 'DELETE' }); load(); }} className="text-ink-300 hover:text-rose-500"><Trash2 size={14} /></button>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs">
                {c.company && <><Logo name={c.company.name} size={18} /><span className="font-medium text-ink-700">{c.company.name}</span></>}
                {c.email && <a href={`mailto:${c.email}`} className="ml-auto inline-flex items-center gap-1 text-brand-600"><Mail size={12} /> Email</a>}
              </div>
              {c.application && <div className="mt-2 truncate rounded-md bg-ink-50 px-2 py-1 text-[11px] text-ink-500">Re: {c.application.roleTitle}</div>}
            </Card>
          ))}
        </div>
        <Card className="h-fit p-5">
          <h3 className="font-display font-semibold">Add contact</h3>
          <form onSubmit={add} className="mt-3 space-y-3">
            <div><Label>Name</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><Label>Title</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Technical Recruiter" /></div>
            <div><Label>Company</Label><Input value={f.companyName} onChange={(e) => setF({ ...f, companyName: e.target.value })} /></div>
            <div><Label>Email</Label><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            {err && <div className="text-xs text-rose-600">{err}</div>}
            <Button className="w-full"><Plus size={14} /> Save contact</Button>
          </form>
        </Card>
      </div>
    </Shell>
  );
}
