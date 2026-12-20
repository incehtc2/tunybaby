import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm, SubmitButton } from '@/components/forms';
import { Badge, EmptyState, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { moderateReview } from './actions';

export const metadata: Metadata = { title: t('reviews.title') };

const STATUSES = ['pending', 'approved', 'rejected'] as const;
type S = (typeof STATUSES)[number];
const tone = { pending: 'warning', approved: 'success', rejected: 'error' } as const;

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { supabase } = await requireSection('reviews');
  const sp = await searchParams;
  const status: S = STATUSES.includes(sp.status as S) ? (sp.status as S) : 'pending';
  const { data } = await supabase
    .from('reviews')
    .select(
      'id, rating, title, body, size, fit_feedback, child_height_cm, child_weight_kg, is_verified_purchase, status, created_at, products(name, slug), review_photos(id, url)',
    )
    .eq('status', status)
    .order('created_at', { ascending: status === 'pending' })
    .limit(100);

  return (
    <>
      <PageHeader
        title={t('reviews.title')}
        actions={
          <nav className="flex gap-1 rounded-pill border border-line bg-raised p-1 text-sm">
            {STATUSES.map((s) => (
              <Link
                key={s}
                href={`/reviews?status=${s}`}
                aria-current={s === status ? 'true' : undefined}
                className={`rounded-pill px-3 py-1.5 ${s === status ? 'bg-primary font-semibold text-on-primary' : 'text-ink-2'}`}
              >
                {t(`reviews.statuses.${s}`)}
              </Link>
            ))}
          </nav>
        }
      />
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <ul className="space-y-4">
          {data.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-raised p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-accent" aria-label={`${t('reviews.rating')}: ${r.rating}/5`}>
                  {'★'.repeat(r.rating)}
                  <span className="text-line-strong">{'★'.repeat(5 - r.rating)}</span>
                </span>
                <Badge tone={tone[r.status]}>{t(`reviews.statuses.${r.status}`)}</Badge>
                {r.is_verified_purchase && <Badge tone="success">{t('reviews.verified')}</Badge>}
                <span className="text-xs text-ink-3">{formatDateTime(r.created_at)}</span>
              </div>
              <p className="text-sm text-ink-2">{r.products?.name}</p>
              {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
              {r.body && <p className="mt-1 whitespace-pre-line">{r.body}</p>}
              <p className="mt-2 text-xs text-ink-3">
                {[
                  r.size,
                  r.fit_feedback && t(`reviews.fitFeedback.${r.fit_feedback}`),
                  r.child_height_cm &&
                    r.child_weight_kg &&
                    t('reviews.child', { height: r.child_height_cm, weight: r.child_weight_kg }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {r.review_photos.length > 0 && (
                <ul className="mt-3 flex gap-2">
                  {r.review_photos.map((p) => (
                    <li key={p.id}>
                      <a href={p.url} target="_blank" rel="noreferrer noopener">
                        <img
                          src={p.url}
                          alt={t('reviews.photos', { count: 1 })}
                          className="size-20 rounded-lg object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <ActionForm action={moderateReview} className="mt-4">
                <input type="hidden" name="id" value={r.id} />
                <div className="flex gap-2">
                  {r.status !== 'approved' && (
                    <SubmitButton name="status" value="approved">
                      {t('reviews.approve')}
                    </SubmitButton>
                  )}
                  {r.status !== 'rejected' && (
                    <SubmitButton name="status" value="rejected" variant="danger">
                      {t('reviews.reject')}
                    </SubmitButton>
                  )}
                </div>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
