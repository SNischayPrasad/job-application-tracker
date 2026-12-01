'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, FileSpreadsheet, Sparkles, Upload } from 'lucide-react';
import { Shell } from '@/components/Shell';
import { Button, Card, Input, Label, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

export default function ImportPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<any>(null);
  const [url, setUrl] = useState('');
  const [jd, setJd] = useState('');
  const [preview, setPreview] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  async function upload(f: File) {
    const fd = new FormData();
    fd.append('file', f);
    setResult(await api('/import/csv', { method: 'POST', body: fd }).catch((e) => ({ error: e.message })));
  }

  async function quick(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try { setPreview(await api('/applications/quick-add', { method: 'POST', json: { url: url || undefined, jdText: jd } })); }
    finally { setBusy(false); }
  }

  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(location.origin), []);
  const bookmarklet = `javascript:(()=>{const t=(window.getSelection()+'')||document.body.innerText.slice(0,8000);fetch('${origin}/api/applications/quick-add',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:location.href,jdText:t})}).then(r=>r.json()).then(a=>alert('Saved: '+a.roleTitle))})()`;

  return (
    <Shell title="Import & Quick Add" subtitle="Bring in your existing spreadsheet or capture a role straight from its JD">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2"><Sparkles className="text-brand-500" size={18} /><h3 className="font-display text-[15px] font-semibold">Quick Add from a job description</h3></div>
          <p className="mt-1 text-xs text-ink-500">Paste the JD you copied from LinkedIn / a careers page. We extract role, company and required skills with regex heuristics — no server-side scraping.</p>
          <form onSubmit={quick} className="mt-4 space-y-3">
            <div><Label>Job URL (optional)</Label><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://jobs.lever.co/acme/…" /></div>
            <div><Label>Job description</Label><Textarea required rows={8} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Acme is hiring a Senior Backend Engineer… Go, PostgreSQL, Kubernetes…" /></div>
            <Button disabled={busy}>Extract & save</Button>
          </form>
          {preview && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
              <div className="font-semibold text-emerald-800">Saved “{preview.roleTitle}” {preview.company && `@ ${preview.company.name}`}</div>
              <div className="mt-2 flex flex-wrap gap-1">{preview.skills.map((s: string) => <span key={s} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">{s}</span>)}</div>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => router.push('/dashboard')}>Open pipeline</Button>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center gap-2"><FileSpreadsheet className="text-emerald-600" size={18} /><h3 className="font-display text-[15px] font-semibold">CSV import</h3></div>
            <p className="mt-1 text-xs text-ink-500">Headers: <code className="rounded bg-ink-100 px-1">company, roleTitle, url, stage, location, source, appliedAt</code>. Common aliases (Title, Status, Company Name…) are recognised; missing companies are created.</p>
            <div onClick={() => fileRef.current?.click()} className="mt-4 grid cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink-200 p-8 text-center hover:border-brand-300 hover:bg-brand-50/30">
              <Upload className="text-ink-400" />
              <div className="mt-2 text-sm font-medium">Click to upload a .csv</div>
              <div className="text-[11px] text-ink-400">Up to 1,000 rows · 2 MB</div>
            </div>
            <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <a href="/api/import/template.csv" className="mt-3 inline-block text-xs font-medium text-brand-600">Download template</a>
            {result && (
              <div className="mt-3 rounded-lg bg-ink-50 p-3 text-xs">
                {result.error ? <span className="text-rose-600">{result.error}</span> : <>Imported <b>{result.imported}</b> · skipped {result.skipped}{result.errors?.map((e: any) => <div key={e.row} className="text-rose-600">Row {e.row}: {e.error}</div>)}</>}
              </div>
            )}
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-2"><Bookmark className="text-amber-500" size={18} /><h3 className="font-display text-[15px] font-semibold">Browser bookmarklet</h3></div>
            <p className="mt-1 text-xs text-ink-500">Drag this to your bookmarks bar. On any job page, select the JD text and click it to save the role here.</p>
            <a href={bookmarklet} onClick={(e) => e.preventDefault()} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-2 text-xs font-semibold text-white">+ Save to JobTrackr</a>
          </Card>
        </div>
      </div>
    </Shell>
  );
}
