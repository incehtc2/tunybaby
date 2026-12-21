import type { Metadata } from 'next';
import { ActionForm, Field, SubmitButton } from '@/components/forms';
import { BrandLogo } from '@/components/ui';
import { t } from '@/i18n';
import { signIn } from './actions';

export const metadata: Metadata = { title: t('login.title') };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex justify-center">
            <BrandLogo height={56} label={t('app.name')} />
          </div>
          <p className="mt-1 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {t('app.subtitle')}
          </p>
        </div>
        <div className="rounded-card border border-line bg-raised p-6">
          <h1 className="font-serif text-3xl">{t('login.title')}</h1>
          <p className="mb-5 text-sm text-ink-2">{t('login.lead')}</p>
          {error === 'no_role' && (
            <p role="alert" className="mb-4 rounded-lg bg-error-bg p-3 text-sm text-error">
              {t('login.noRole')}
            </p>
          )}
          <ActionForm action={signIn} className="space-y-4">
            <Field
              name="email"
              label={t('login.email')}
              type="email"
              autoComplete="username"
              required
            />
            <Field
              name="password"
              label={t('login.password')}
              type="password"
              autoComplete="current-password"
              required
            />
            <SubmitButton className="w-full" pendingLabel={t('common.saving')}>
              {t('login.submit')}
            </SubmitButton>
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
