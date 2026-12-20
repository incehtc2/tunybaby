'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/forms';
import { inputClass } from '@/components/ui';
import { t } from '@/i18n';
import { importCatalog, type ImportState } from './actions';

export function ImportForm() {
  const [state, action] = useActionState<ImportState, FormData>(importCatalog, { ok: false });
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {(['products', 'variants'] as const).map((f) => (
          <div key={f}>
            <label htmlFor={`file-${f}`} className="mb-1 block text-sm font-semibold">
              {t(`import.${f}`)}
            </label>
            <input
              id={`file-${f}`}
              name={f}
              type="file"
              accept=".csv,text/csv"
              className={inputClass}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <SubmitButton name="mode" value="preview" variant="secondary">
          {t('import.preview')}
        </SubmitButton>
        <SubmitButton name="mode" value="run" pendingLabel={t('common.saving')}>
          {t('import.run')}
        </SubmitButton>
      </div>
      <div role={state.ok ? 'status' : 'alert'} aria-live="polite">
        {state.message && (
          <p className={`text-sm ${state.ok ? 'text-success' : 'text-error'}`}>{state.message}</p>
        )}
        {state.errors && (
          <ul className="mt-2 max-h-80 list-disc space-y-1 overflow-y-auto pl-5 text-sm text-error">
            {state.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}
