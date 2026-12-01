'use client';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BarChart3, Briefcase, CalendarCheck, KanbanSquare, LogOut, Upload, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { initials } from '@/lib/stages';

const NAV = [
  { href: '/dashboard', label: 'Pipeline', icon: KanbanSquare },
  { href: '/applications', label: 'Applications', icon: Briefcase },
  { href: '/tasks', label: 'Tasks & Reminders', icon: CalendarCheck },
  { href: '/contacts', label: 'Contacts', icon: Users },
  { href: '/reports', label: 'Analytics', icon: BarChart3 },
  { href: '/import', label: 'Import & Quick Add', icon: Upload },
];

export function Shell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<{ name?: string; email: string } | null>(null);
  useEffect(() => { api('/auth/me').then(setMe).catch(() => {}); }, []);

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen bg-ink-50">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ink-950 px-3 py-5 text-ink-300 lg:flex">
        <Link href="/dashboard" className="mb-8 flex items-center gap-2.5 px-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-400 to-fuchsia-500 font-display text-sm font-bold text-white">JT</div>
          <div>
            <div className="font-display text-[15px] font-semibold leading-none text-white">JobTrackr</div>
            <div className="mt-1 text-[10px] uppercase tracking-wider text-ink-500">Application portal</div>
          </div>
        </Link>
        <nav className="space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = path === href || path.startsWith(href + '/');
            return (
              <Link key={href} href={href} className={clsx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition', active ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white')}>
                <Icon size={16} className={active ? 'text-brand-400' : ''} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 rounded-xl bg-white/5 p-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-brand-500 text-xs font-semibold text-white">{initials(me?.name ?? me?.email)}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-white">{me?.name ?? '…'}</div>
            <div className="truncate text-[10px] text-ink-500">{me?.email}</div>
          </div>
          <button onClick={logout} title="Log out" className="rounded-md p-1.5 hover:bg-white/10 hover:text-white"><LogOut size={14} /></button>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-ink-200/70 bg-white/80 backdrop-blur">
          <div className="flex items-center gap-4 px-6 py-4">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-semibold tracking-tight text-ink-950">{title}</h1>
              {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
            </div>
            {actions}
          </div>
          <nav className="flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} className={clsx('whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium', path === href ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700')}>{label}</Link>
            ))}
          </nav>
        </header>
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
