import {
  availableOrderActions,
  availableReturnActions,
  canDo,
  type OrderStatusValue,
  type ReturnStatusValue,
} from '@tuny/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionForm, Field, SubmitButton } from '@/components/forms';
import { Badge, Card, PageHeader, Table, td, th } from '@/components/ui';
import { t, tDynamic } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime, formatMoney } from '@/lib/format';
import { orderTone, paymentTone, returnTone } from '@/lib/status';
import { cancelOrder, markDelivered, shipOrder, updateReturn } from '../actions';

export const metadata: Metadata = { title: t('orders.title') };

interface OrderDetail {
  order: {
    id: string;
    order_no: string;
    status: OrderStatusValue;
    payment_status: string;
    payment_method: string;
    subtotal_kurus: number;
    discount_kurus: number;
    shipping_kurus: number;
    grand_total_kurus: number;
    coupon_code: string | null;
    created_at: string;
    paid_at: string | null;
    is_gift: boolean;
    gift_note: string | null;
    cancel_reason: string | null;
    shipping_address_snapshot: Record<string, string | null>;
  };
  customer_email: string | null;
  items: {
    id: string;
    product_name_snapshot: string;
    sku: string;
    size: string;
    color: string;
    unit_price_kurus: number;
    quantity: number;
  }[];
  shipments: {
    id: string;
    carrier: string;
    tracking_no: string | null;
    status: string;
    events: { status: string; at: string }[];
  }[];
  returns: {
    id: string;
    status: ReturnStatusValue;
    reason: string;
    note: string | null;
    staff_note: string | null;
    return_code: string | null;
    refund_kurus: number | null;
    requested_at: string;
    photo_urls: string[];
    items: { order_item_id: string; quantity: number }[] | null;
  }[];
}

const ADDRESS_FIELDS = ['full_name', 'phone', 'address_line', 'district', 'city'] as const;

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, staff } = await requireSection('orders');
  const { data, error } = await supabase.rpc('admin_get_order', { p_order_id: id });
  if (error?.message === 'order_not_found') notFound();
  if (error || !data) throw new Error(t('errors.generic'));
  const d = data as unknown as OrderDetail;
  const o = d.order;
  const actions = availableOrderActions(o).filter((a) => canDo(a, staff.roles));
  const itemName = new Map(d.items.map((i) => [i.id, `${i.product_name_snapshot} · ${i.size}`]));
  const addr = o.shipping_address_snapshot ?? {};

  return (
    <>
      <PageHeader
        title={o.order_no}
        back={{ href: '/orders', label: t('orders.title') }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={orderTone[o.status]}>{t(`orderStatus.${o.status}`)}</Badge>
            <Badge tone={paymentTone[o.payment_status]}>
              {tDynamic(`paymentStatus.${o.payment_status}`)}
            </Badge>
            <span className="text-sm">{formatDateTime(o.created_at)}</span>
          </span>
        }
      />
      <p className="mb-6 text-xs text-ink-3">{t('orders.piiNotice')}</p>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card title={t('orders.items')}>
            <Table caption={t('orders.items')}>
              <thead>
                <tr>
                  <th className={th}>{t('orders.items')}</th>
                  <th className={th}>{t('orders.sku')}</th>
                  <th className={th}>{t('orders.qty')}</th>
                  <th className={`${th} text-right`}>{t('orders.unitPrice')}</th>
                </tr>
              </thead>
              <tbody>
                {d.items.map((i) => (
                  <tr key={i.id}>
                    <td className={td}>
                      {i.product_name_snapshot}
                      <span className="block text-xs text-ink-3">
                        {i.color} · {i.size}
                      </span>
                    </td>
                    <td className={`${td} font-mono text-xs`}>{i.sku}</td>
                    <td className={`${td} tabular`}>{i.quantity}</td>
                    <td className={`${td} tabular text-right`}>
                      {formatMoney(i.unit_price_kurus)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <dl className="tabular mt-4 ml-auto max-w-xs space-y-1 text-sm">
              {(
                [
                  ['orders.subtotal', o.subtotal_kurus],
                  ['orders.discount', -o.discount_kurus],
                  ['orders.shipping', o.shipping_kurus],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between text-ink-2">
                  <dt>{t(k)}</dt>
                  <dd>{v < 0 ? `−${formatMoney(-v)}` : formatMoney(v)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-line pt-1 font-semibold">
                <dt>{t('orders.grandTotal')}</dt>
                <dd>{formatMoney(o.grand_total_kurus)}</dd>
              </div>
            </dl>
          </Card>

          {d.shipments.map((s) => (
            <Card key={s.id} title={t('orders.timeline')}>
              <p className="mb-3 text-sm">
                {s.carrier}
                {s.tracking_no && <span className="ml-2 font-mono">{s.tracking_no}</span>}
              </p>
              <ol className="space-y-2 border-l-2 border-accent pl-4">
                {s.events.map((e, i) => (
                  <li key={i} className="text-sm">
                    <span className="font-semibold">{tDynamic(`shipmentStatus.${e.status}`)}</span>
                    <span className="ml-2 text-ink-3">{formatDateTime(e.at)}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}

          {d.returns.length > 0 && (
            <Card title={t('orders.returns')}>
              <div className="space-y-6">
                {d.returns.map((r) => {
                  const ractions = availableReturnActions(r.status).filter((a) =>
                    canDo(
                      a === 'mark_received'
                        ? 'receiveReturn'
                        : a === 'refund'
                          ? 'refundReturn'
                          : 'approveReturn',
                      staff.roles,
                    ),
                  );
                  return (
                    <div key={r.id} className="rounded-lg border border-line p-4">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm">{r.return_code}</span>
                        <Badge tone={returnTone[r.status]}>{t(`returnStatus.${r.status}`)}</Badge>
                        <span className="text-sm text-ink-2">
                          {tDynamic(`returnReason.${r.reason}`)}
                        </span>
                        <span className="text-xs text-ink-3">{formatDateTime(r.requested_at)}</span>
                      </div>
                      <ul className="mb-2 text-sm text-ink-2">
                        {(r.items ?? []).map((ri) => (
                          <li key={ri.order_item_id}>
                            {ri.quantity} × {itemName.get(ri.order_item_id)}
                          </li>
                        ))}
                      </ul>
                      {r.note && (
                        <p className="text-sm">
                          <span className="font-semibold">{t('returns.note')}:</span> {r.note}
                        </p>
                      )}
                      {r.staff_note && (
                        <p className="text-sm">
                          <span className="font-semibold">{t('returns.staffNote')}:</span>{' '}
                          {r.staff_note}
                        </p>
                      )}
                      {r.photo_urls.length > 0 && (
                        <p className="text-sm text-ink-2">
                          {t('returns.photos')}: {r.photo_urls.length}
                        </p>
                      )}
                      {r.refund_kurus !== null && (
                        <p className="tabular text-sm">
                          {t('returns.refund')}: {formatMoney(r.refund_kurus)}
                        </p>
                      )}
                      {ractions.length > 0 && (
                        <ActionForm action={updateReturn} className="mt-3 space-y-3">
                          <input type="hidden" name="return_id" value={r.id} />
                          <input type="hidden" name="order_id" value={o.id} />
                          {ractions.includes('reject') && (
                            <Field
                              name="note"
                              label={t('returns.rejectReason')}
                              as="textarea"
                              rows={2}
                              maxLength={500}
                            />
                          )}
                          {ractions.includes('refund') && (
                            <Field
                              name="refund"
                              label={t('returns.refundAmount')}
                              inputMode="decimal"
                            />
                          )}
                          {ractions.includes('mark_received') && (
                            <p className="text-xs text-ink-3">{t('returns.markReceivedHint')}</p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {ractions.includes('approve') && (
                              <SubmitButton name="action" value="approve">
                                {t('returns.approve')}
                              </SubmitButton>
                            )}
                            {ractions.includes('reject') && (
                              <SubmitButton name="action" value="reject" variant="danger">
                                {t('returns.reject')}
                              </SubmitButton>
                            )}
                            {ractions.includes('mark_received') && (
                              <SubmitButton name="action" value="mark_received">
                                {t('returns.markReceived')}
                              </SubmitButton>
                            )}
                            {ractions.includes('refund') && (
                              <SubmitButton name="action" value="refund">
                                {t('returns.refundAction')}
                              </SubmitButton>
                            )}
                          </div>
                        </ActionForm>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {actions.includes('shipOrder') && (
            <Card title={t('orders.ship')}>
              <ActionForm action={shipOrder} className="space-y-3">
                <input type="hidden" name="order_id" value={o.id} />
                <Field
                  name="carrier"
                  label={t('orders.carrier')}
                  defaultValue={d.shipments[0]?.carrier ?? ''}
                  required
                />
                <Field
                  name="tracking_no"
                  label={t('orders.trackingNo')}
                  hint={t('orders.shipHint')}
                  autoCapitalize="characters"
                  required
                />
                <SubmitButton pendingLabel={t('common.saving')}>{t('orders.ship')}</SubmitButton>
              </ActionForm>
            </Card>
          )}
          {actions.includes('markDelivered') && (
            <Card>
              <ActionForm action={markDelivered}>
                <input type="hidden" name="order_id" value={o.id} />
                <SubmitButton>{t('orders.markDelivered')}</SubmitButton>
              </ActionForm>
            </Card>
          )}

          <Card title={t('orders.address')}>
            <address className="space-y-0.5 text-sm not-italic">
              {d.customer_email && <p className="text-ink-2">{d.customer_email}</p>}
              {ADDRESS_FIELDS.map((f) => addr[f] && <p key={f}>{addr[f]}</p>)}
            </address>
            {o.is_gift && (
              <p className="mt-3 text-sm">
                <Badge tone="primary">{t('orders.gift')}</Badge>
                {o.gift_note && <span className="mt-1 block text-ink-2">“{o.gift_note}”</span>}
              </p>
            )}
          </Card>

          <Card title={t('orders.invoice')}>
            {/* TODO(spec): §11 fatura kesme entegrasyonu (e-arşiv) gerçek sağlayıcıyla yapılacak. */}
            <p className="text-sm text-ink-2">{t('orders.invoiceTodo')}</p>
          </Card>

          {o.cancel_reason && (
            <p className="rounded-lg bg-error-bg p-3 text-sm text-error">
              {t('orders.cancelledReason', { reason: o.cancel_reason })}
            </p>
          )}

          {actions.includes('cancelOrder') && (
            <Card title={t('orders.cancel')}>
              <ActionForm
                action={cancelOrder}
                className="space-y-3"
                confirmText={t('common.confirm')}
              >
                <input type="hidden" name="order_id" value={o.id} />
                <Field
                  name="reason"
                  label={t('orders.cancelReason')}
                  hint={t('orders.cancelHint')}
                  as="textarea"
                  rows={2}
                  maxLength={300}
                />
                <SubmitButton variant="danger">{t('orders.cancel')}</SubmitButton>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
