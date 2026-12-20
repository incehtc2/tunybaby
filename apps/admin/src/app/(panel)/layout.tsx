import { canAccess, type AdminSection } from '@tuny/domain';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { SidebarNav, type NavGroup } from '@/components/Sidebar';
import { buttonClass } from '@/components/ui';
import { t, type MessageKey } from '@/i18n';
import { getStaff } from '@/lib/auth';
import { signOut } from '../login/actions';

const GROUPS: { label: MessageKey | null; items: [AdminSection, string][] }[] = [
  { label: null, items: [['dashboard', '/']] },
  {
    label: 'nav.groups.sales',
    items: [
      ['orders', '/orders'],
      ['returns', '/returns'],
      ['customers', '/customers'],
    ],
  },
  {
    label: 'nav.groups.catalog',
    items: [
      ['products', '/products'],
      ['stock', '/stock'],
      ['reviews', '/reviews'],
    ],
  },
  {
    label: 'nav.groups.marketing',
    items: [
      ['collections', '/collections'],
      ['banners', '/banners'],
      ['coupons', '/coupons'],
    ],
  },
  {
    label: 'nav.groups.admin',
    items: [
      ['settings', '/settings'],
      ['staff', '/staff'],
      ['audit', '/audit'],
    ],
  },
];

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const staff = await getStaff();
  if (!staff) redirect('/login');
  if (staff.roles.length === 0) redirect('/login?error=no_role');

  const groups: NavGroup[] = GROUPS.map((g) => ({
    label: g.label ? t(g.label) : null,
    items: g.items
      .filter(([s]) => canAccess(s, staff.roles))
      .map(([section, href]) => ({ section, href, label: t(`nav.${section}`) })),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:rounded focus:bg-raised focus:p-2"
      >
        {t('app.skipToContent')}
      </a>
      <aside className="border-b border-line bg-raised px-4 py-5 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="mb-6 px-3">
          <p className="font-serif text-3xl leading-none text-primary-strong">{t('app.name')}</p>
          <p className="mt-1 text-[11px] font-semibold tracking-[0.28em] text-accent uppercase">
            {t('app.subtitle')} · {t('app.demo')}
          </p>
        </div>
        <SidebarNav groups={groups} label={t('app.subtitle')} />
        <div className="mt-8 border-t border-line px-3 pt-4 text-sm">
          <p className="truncate font-semibold text-ink" title={staff.email}>
            {staff.email}
          </p>
          <p className="text-xs text-ink-3">{staff.roles.map((r) => t(`roles.${r}`)).join(', ')}</p>
          <form action={signOut} className="mt-3">
            <button type="submit" className={buttonClass.ghost}>
              {t('app.signOut')}
            </button>
          </form>
        </div>
      </aside>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
        {children}
      </main>
    </div>
  );
}
