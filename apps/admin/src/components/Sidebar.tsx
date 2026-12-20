'use client';

import type { AdminSection } from '@tuny/domain';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavGroup {
  label: string | null;
  items: { section: AdminSection; href: string; label: string }[];
}

export function SidebarNav({ groups, label }: { groups: NavGroup[]; label: string }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  return (
    <nav aria-label={label} className="space-y-5">
      {groups.map((g, i) => (
        <div key={g.label ?? i}>
          {g.label && (
            <p className="mb-1 px-3 text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">
              {g.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm ${
                      active
                        ? 'bg-primary-subtle font-semibold text-primary-strong'
                        : 'text-ink-2 hover:bg-surface hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
