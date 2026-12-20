import { LinkButton } from '@/components/ui';
import { t } from '@/i18n';

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="font-serif text-5xl text-primary-strong">404</p>
      <p className="mt-2 text-ink-2">{t('errors.forbidden')}</p>
      <LinkButton href="/" className="mt-6">
        {t('nav.dashboard')}
      </LinkButton>
    </div>
  );
}
