import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

/** Sunucu bileşenleriyle uyumlu temel arayüz parçaları. Renkler yalnızca tema token'larından. */

export const inputClass =
  'w-full rounded-lg border border-line-strong bg-raised px-3 py-2 text-ink placeholder:text-ink-3 disabled:opacity-60 aria-[invalid=true]:border-error';

const buttonBase =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-pill px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60';
export const buttonClass = {
  primary: `${buttonBase} bg-primary text-on-primary hover:bg-primary-hover`,
  secondary: `${buttonBase} border border-line-strong bg-raised text-ink hover:bg-surface`,
  danger: `${buttonBase} border border-error bg-raised text-error hover:bg-error-bg`,
  ghost: `${buttonBase} text-primary-strong hover:bg-primary-subtle`,
} as const;
export type ButtonVariant = keyof typeof buttonClass;

export function LinkButton({
  variant = 'secondary',
  className = '',
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link {...props} className={`${buttonClass[variant]} ${className}`} />;
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && (
          <Link
            href={back.href}
            className="mb-1 inline-block text-sm text-primary-strong hover:underline"
          >
            ← {back.label}
          </Link>
        )}
        <h1 className="font-serif text-4xl leading-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  title,
  children,
  className = '',
  actions,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={`rounded-card border border-line bg-raised p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-serif text-2xl text-ink">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const badgeTone = {
  neutral: 'bg-surface text-ink-2',
  primary: 'bg-primary-subtle text-primary-strong',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  error: 'bg-error-bg text-error',
  info: 'bg-info-bg text-info',
} as const;
export type BadgeTone = keyof typeof badgeTone;

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${badgeTone[tone]}`}
    >
      {children}
    </span>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-card border border-line bg-raised p-5">
      <p className="text-xs font-semibold tracking-[0.16em] text-ink-2 uppercase">{label}</p>
      <p className="tabular mt-2 font-serif text-4xl text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}

export function Table({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-raised">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}
export const th =
  'border-b border-line bg-surface px-4 py-3 text-left text-xs font-semibold tracking-wide text-ink-2 uppercase';
export const td = 'border-b border-line px-4 py-3 align-top text-ink';

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-card border border-dashed border-line-strong p-8 text-center text-ink-2">
      {children}
    </p>
  );
}

/** Sayfalama bağlantıları (sorgu parametresi `page`). */
export function Pagination({
  page,
  pageSize,
  total,
  hrefFor,
  labels,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
  labels: { previous: string; next: string; page: string; total: string };
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav
      className="mt-4 flex items-center justify-between text-sm text-ink-2"
      aria-label={labels.page}
    >
      <span>{labels.total}</span>
      <div className="flex items-center gap-2">
        {page > 1 && (
          <LinkButton href={hrefFor(page - 1)} variant="ghost">
            {labels.previous}
          </LinkButton>
        )}
        <span aria-current="page">{labels.page}</span>
        {page < pages && (
          <LinkButton href={hrefFor(page + 1)} variant="ghost">
            {labels.next}
          </LinkButton>
        )}
      </div>
    </nav>
  );
}

/** Basit alan: etiket + kontrol + yardım metni (hata gösterimi formlarda FieldError ile). */
export function Label({
  htmlFor,
  children,
  optional,
}: {
  htmlFor: string;
  children: ReactNode;
  optional?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold text-ink">
      {children}
      {optional && <span className="ml-1 font-normal text-ink-3">({optional})</span>}
    </label>
  );
}

export function Hint({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1 text-xs text-ink-3">
      {children}
    </p>
  );
}

/**
 * Yatay Tuny Baby logosu (public/brand/logo-horizontal.png, mobil ile aynı; gen-brand-assets üretir).
 * Görsel beyaz-saydam bir maskedir; rengi temadan (accent) gelir, koyu temada da uyumludur.
 */
export function BrandLogo({ height = 32, label }: { height?: number; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="inline-block bg-accent"
      style={{
        height,
        width: Math.round((height * 602) / 160),
        maskImage: 'url(/brand/logo-horizontal.png)',
        WebkitMaskImage: 'url(/brand/logo-horizontal.png)',
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
      }}
    />
  );
}
