import type { Metadata } from 'next';
import {
  buttonClass,
  EmptyState,
  inputClass,
  PageHeader,
  Pagination,
  Table,
  td,
  th,
} from '@/components/ui';
import { t, tDynamic } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { PAGE_SIZE, pageParam } from '@/lib/status';

export const metadata: Metadata = { title: t('audit.title') };

const ENTITIES = [
  'products',
  'product_variants',
  'orders',
  'shipments',
  'returns',
  'coupons',
  'banners',
  'collections',
  'categories',
  'reviews',
  'staff_roles',
  'store_settings',
  'order',
  'customer',
  'customers',
];

/** Değişen alanların kısa özeti; tam satır görüntüsü kişisel veri içerebileceği için gösterilmez. */
function summarize(diff: unknown): string {
  if (!diff || typeof diff !== 'object') return '';
  const d = diff as { old?: Record<string, unknown>; new?: Record<string, unknown> };
  if (d.old && d.new) {
    const changed = Object.keys(d.new).filter(
      (k) => k !== 'updated_at' && JSON.stringify(d.new![k]) !== JSON.stringify(d.old![k]),
    );
    return changed.slice(0, 8).join(', ');
  }
  return '';
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string; page?: string }>;
}) {
  const { supabase } = await requireSection('audit');
  const sp = await searchParams;
  const entity = ENTITIES.includes(sp.entity ?? '') ? sp.entity! : null;
  const page = pageParam(sp.page);

  let q = supabase
    .from('audit_logs')
    .select('id, actor_id, action, entity, entity_id, diff, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (entity) q = q.eq('entity', entity);
  const [{ data, count, error }, { data: staff }] = await Promise.all([
    q,
    supabase.rpc('admin_list_staff'),
  ]);
  if (error) throw new Error(t('errors.generic'));
  const who = new Map((staff ?? []).map((s) => [s.user_id, s.email]));

  return (
    <>
      <PageHeader title={t('audit.title')} />
      <form className="mb-4 flex gap-2">
        <label htmlFor="entity" className="sr-only">
          {t('audit.filterEntity')}
        </label>
        <select
          id="entity"
          name="entity"
          defaultValue={entity ?? ''}
          className={`${inputClass} max-w-xs`}
        >
          <option value="">{t('common.all')}</option>
          {ENTITIES.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <button className={buttonClass.secondary}>{t('common.filter')}</button>
      </form>
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('audit.title')}>
          <thead>
            <tr>
              <th className={th}>{t('audit.when')}</th>
              <th className={th}>{t('audit.actor')}</th>
              <th className={th}>{t('audit.action')}</th>
              <th className={th}>{t('audit.entity')}</th>
              <th className={th}>{t('audit.diff')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((l) => (
              <tr key={l.id}>
                <td className={`${td} whitespace-nowrap text-ink-2`}>
                  {formatDateTime(l.created_at)}
                </td>
                <td className={td}>
                  {l.actor_id ? (who.get(l.actor_id) ?? l.actor_id.slice(0, 8)) : 'system'}
                </td>
                <td className={td}>
                  {tDynamic(`audit.actions.${l.action}`, undefined, 'common.none')}
                </td>
                <td className={`${td} font-mono text-xs`}>
                  {l.entity}
                  {l.entity_id && (
                    <span className="block text-ink-3">{l.entity_id.slice(0, 8)}</span>
                  )}
                </td>
                <td className={`${td} text-xs text-ink-2`}>{summarize(l.diff)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={count ?? 0}
        hrefFor={(p) =>
          `/audit?${new URLSearchParams({ ...(entity ? { entity } : {}), page: String(p) })}`
        }
        labels={{
          previous: t('common.previous'),
          next: t('common.next'),
          page: t('common.page', { page }),
          total: t('common.total', { count: count ?? 0 }),
        }}
      />
    </>
  );
}
