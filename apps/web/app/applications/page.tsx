'use client';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { AppDetail } from '@/components/AppDetail';
import { Card, Input, Logo, StageChip, Tag } from '@/components/ui';
import { api, type Application } from '@/lib/api';
import { ALL_STAGES, STAGE_META, fmtDate } from '@/lib/stages';

export default function Applications() {
  const [apps, setApps] = useState<Application[]>([]);
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const load = () => {
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (stage) q.set('stage', stage);
    api<Application[]>(`/applications?${q}`).then(setApps);
  };
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [search, stage]);

  return (
    <Shell title="Applications" subtitle={`${apps.length} results · searchable by role, company, location, source or skill`}>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-72">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <Input className="pl-8" placeholder="Quick search…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={stage} onChange={(e) => setStage(e.target.value)} className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-sm">
          <option value="">All stages</option>
          {ALL_STAGES.map((s) => <option key={s} value={s}>{STAGE_META[s].label}</option>)}
        </select>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-500">
              <tr><th className="px-4 py-3">Role</th><th className="px-4 py-3">Stage</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Skills</th><th className="px-4 py-3">Applied</th><th className="px-4 py-3">Updated</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {apps.map((a) => (
                <tr key={a.id} onClick={() => setOpen(a.id)} className="cursor-pointer hover:bg-brand-50/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3"><Logo name={a.company?.name} size={30} />
                      <div><div className="font-semibold text-ink-900">{a.roleTitle}</div><div className="text-[11px] text-ink-500">{a.company?.name} · {a.location}</div></div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><StageChip stage={a.stage} /></td>
                  <td className="px-4 py-3 text-ink-600">{a.source}</td>
                  <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{a.skills.slice(0, 4).map((s) => <Tag key={s}>{s}</Tag>)}</div></td>
                  <td className="px-4 py-3 text-ink-500">{a.appliedAt ? fmtDate(a.appliedAt) : '—'}</td>
                  <td className="px-4 py-3 text-ink-500">{fmtDate(a.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {open && <AppDetail appId={open} onClose={() => setOpen(null)} onChange={load} />}
    </Shell>
  );
}
