import { STAFF_ROLES } from '@tuny/domain';
import type { Metadata } from 'next';
import { ActionForm, Field, SubmitButton } from '@/components/forms';
import { Badge, Card, PageHeader, Table, td, th } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { setRole } from './actions';

export const metadata: Metadata = { title: t('staff.title') };

/** admin_list_staff rolleri "{admin,editor}" metni olarak döndürür. */
const parseRoles = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.map(String)
    : String(v ?? '')
        .replace(/[{}]/g, '')
        .split(',')
        .filter(Boolean);

export default async function StaffPage() {
  const { supabase, staff: me } = await requireSection('staff');
  const { data, error } = await supabase.rpc('admin_list_staff');
  if (error) throw new Error(t('errors.generic'));
  return (
    <>
      <PageHeader title={t('staff.title')} description={t('staff.hint')} />
      <Table caption={t('staff.title')}>
        <thead>
          <tr>
            <th className={th}>{t('staff.email')}</th>
            <th className={th}>{t('staff.roles')}</th>
            <th className={th}>{t('common.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((s) => {
            const roles = parseRoles(s.roles);
            return (
              <tr key={s.user_id}>
                <td className={td}>{s.email}</td>
                <td className={td}>
                  <span className="flex flex-wrap gap-1">
                    {roles.map((r) => (
                      <Badge key={r} tone="primary">
                        {t(`roles.${r as (typeof STAFF_ROLES)[number]}`)}
                      </Badge>
                    ))}
                  </span>
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {roles
                      .filter((r) => !(s.user_id === me.id && r === 'admin'))
                      .map((r) => (
                        <ActionForm key={r} action={setRole} confirmText={t('common.confirm')}>
                          <input type="hidden" name="email" value={s.email} />
                          <input type="hidden" name="role" value={r} />
                          <input type="hidden" name="grant" value="0" />
                          <SubmitButton variant="ghost" className="min-h-8 px-2 text-xs">
                            {t('staff.revoke')}: {t(`roles.${r as (typeof STAFF_ROLES)[number]}`)}
                          </SubmitButton>
                        </ActionForm>
                      ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <Card title={t('staff.grant')} className="mt-6">
        <ActionForm
          action={setRole}
          className="grid items-end gap-3 md:grid-cols-[2fr_1fr_auto]"
          resetOnSuccess
        >
          <input type="hidden" name="grant" value="1" />
          <Field name="email" label={t('staff.email')} type="email" required />
          <Field name="role" label={t('staff.role')} as="select" defaultValue="editor">
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`roles.${r}`)}
              </option>
            ))}
          </Field>
          <SubmitButton>{t('staff.grant')}</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
