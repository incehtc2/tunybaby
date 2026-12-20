'use client';

import { buttonClass } from '@/components/ui';
import { t } from '@/i18n';

export default function PanelError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="py-16 text-center">
      <p className="text-ink-2">{t('errors.generic')}</p>
      <button type="button" onClick={reset} className={`${buttonClass.secondary} mt-6`}>
        {t('common.back')}
      </button>
    </div>
  );
}
