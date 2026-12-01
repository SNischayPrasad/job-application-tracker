'use client';
import { useState } from 'react';
import { ArrowRight, BarChart3, BellRing, KanbanSquare, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, Input, Label } from '@/components/ui';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent, demo = false) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const body = demo ? { email: 'demo@jobtracker.dev', password: 'demo1234' } : mode === 'login' ? { email, password } : { email, password, name };
      await api(`/auth/${demo ? 'login' : mode}`, { method: 'POST', json: body });
      location.href = '/dashboard';
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/30 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-brand-400 to-fuchsia-500 font-display font-bold">JT</div>
          <span className="font-display text-lg font-semibold">JobTrackr</span>
        </div>
        <div className="relative mt-auto max-w-lg">
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight">
            Every application.<br />
            <span className="bg-gradient-to-r from-brand-400 to-fuchsia-400 bg-clip-text text-transparent">One pipeline.</span>
          </h1>
          <p className="mt-5 text-lg text-ink-300">Track roles from Saved → Offer, never miss a follow-up, and tailor your resume with JD keyword extraction.</p>
          <div className="mt-10 grid grid-cols-2 gap-3">
            {[
              [KanbanSquare, 'Kanban pipeline', 'Drag cards across 8 stages'],
              [BellRing, 'Smart reminders', 'BullMQ jobs + .ics invites'],
              [BarChart3, 'Funnel analytics', 'Response rate & velocity'],
              [Sparkles, 'JD keyword match', 'Resume match score'],
            ].map(([Icon, t, d]: any) => (
              <div key={t} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <Icon size={18} className="text-brand-400" />
                <div className="mt-2 text-sm font-semibold">{t}</div>
                <div className="text-xs text-ink-400">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="font-display text-2xl font-bold text-ink-950">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="mt-1 text-sm text-ink-500">{mode === 'login' ? 'Sign in to your job pipeline.' : 'Start tracking in under a minute.'}</p>
          <div className="mt-8 space-y-4">
            {mode === 'register' && (
              <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" /></div>
            )}
            <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
            <div><Label>Password</Label><Input type="password" required minLength={mode === 'register' ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
            {err && <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</div>}
            <Button disabled={busy} className="w-full">{mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={15} /></Button>
            <Button type="button" variant="outline" disabled={busy} className="w-full" onClick={(e) => submit(e as any, true)}>Explore the demo account</Button>
          </div>
          <p className="mt-6 text-center text-xs text-ink-500">
            {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
            <button type="button" className="font-semibold text-brand-600" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </form>
      </section>
    </div>
  );
}
