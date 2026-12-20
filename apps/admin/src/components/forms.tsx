'use client';

import {
  createContext,
  useActionState,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { useFormStatus } from 'react-dom';
import type { ActionState } from '@/lib/actions';
import { buttonClass, inputClass, type ButtonVariant } from './ui';

const ErrorsContext = createContext<Record<string, string>>({});

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Server action formu: bekleme durumu, sonuç mesajı (aria-live) ve alan hataları.
 * Başarılı gönderimden sonra `resetOnSuccess` ile form temizlenir.
 */
export function ActionForm({
  action,
  children,
  className = '',
  resetOnSuccess = false,
  confirmText,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirmText?: string;
}) {
  const [state, formAction] = useActionState(action, { ok: false });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state.stamp, state.ok, resetOnSuccess]);

  return (
    <ErrorsContext.Provider value={state.fieldErrors ?? {}}>
      <form
        ref={ref}
        action={formAction}
        className={className}
        noValidate
        onSubmit={(e) => {
          if (confirmText && !window.confirm(confirmText)) e.preventDefault();
        }}
      >
        {children}
        <p
          role={state.ok ? 'status' : 'alert'}
          aria-live="polite"
          className={`mt-3 text-sm empty:hidden ${state.ok ? 'text-success' : 'text-error'}`}
        >
          {state.message ?? ''}
        </p>
      </form>
    </ErrorsContext.Provider>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  variant = 'primary',
  name,
  value,
  className = '',
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: ButtonVariant;
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`${buttonClass[variant]} ${className}`}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export function useFieldError(name: string): string | undefined {
  return useContext(ErrorsContext)[name];
}

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  optional?: string;
  className?: string;
};

/** Etiketli giriş alanı; hata ve yardım metni aria-describedby ile bağlanır. */
export function Field({
  name,
  label,
  hint,
  optional,
  className = '',
  as = 'input',
  children,
  ...rest
}: FieldProps & {
  as?: 'input' | 'textarea' | 'select';
  children?: ReactNode;
} & Record<string, unknown>) {
  const error = useFieldError(name);
  const id = `f-${name}`;
  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(' ') || undefined;
  const common = {
    id,
    name,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: inputClass,
    ...rest,
  };
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-ink">
        {label}
        {optional && <span className="ml-1 font-normal text-ink-3">({optional})</span>}
      </label>
      {as === 'textarea' ? (
        <textarea rows={4} {...common} />
      ) : as === 'select' ? (
        <select {...common}>{children}</select>
      ) : (
        <input {...common} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function Checkbox({
  name,
  label,
  defaultChecked,
  value,
  hint,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
  value?: string;
  hint?: string;
}) {
  const id = `c-${name}-${value ?? ''}`;
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="checkbox"
        name={name}
        value={value ?? 'on'}
        defaultChecked={defaultChecked}
        className="mt-1 size-4 accent-[var(--tb-primary-strong)]"
      />
      <label htmlFor={id} className="text-sm text-ink">
        {label}
        {hint && <span className="block text-xs text-ink-3">{hint}</span>}
      </label>
    </div>
  );
}
