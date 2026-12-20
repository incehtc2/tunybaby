import { formatMoney } from '@tuny/domain';
import { lightColors as c } from '@tuny/tokens';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { TFunction } from 'i18next';
import type { OrderDetail } from './api';

/**
 * e-Arşiv fatura PDF'i (spec §5.9). Portfolyo: gerçek e-Arşiv entegratörü (GİB) yok; aynı yapıda,
 * açıkça "DEMO" işaretli bir belge cihazda üretilir ve paylaşılır. Renkler token'lardan, metinler i18n'den.
 * TODO(spec): Gerçek e-Arşiv entegratörü ile fatura numarası ve GİB onayı.
 * TODO(spec): KDV oranı (%10 örnek) mali müşavirle doğrulanmalı.
 */
const VAT_RATE = 0.1;

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!,
  );

export function invoiceHtml(o: OrderDetail, t: TFunction): string {
  const date = new Date(o.paid_at ?? o.created_at).toLocaleDateString('tr-TR');
  // Fiyatlar KDV dahil; KDV ayrıştırılarak gösterilir.
  const vat = Math.round(o.grand_total - o.grand_total / (1 + VAT_RATE));
  const rows = o.items
    .map(
      (
        i,
      ) => `<tr><td>${esc(i.name)}<br/><small>${esc(i.color)} · ${esc(t(`size.${i.size}` as 'size.0-3m'))} · ${esc(i.sku)}</small></td>
        <td class="r">${i.qty}</td><td class="r">${formatMoney(i.unit_price)}</td><td class="r">${formatMoney(i.unit_price * i.qty)}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:${c.textPrimary};padding:32px;font-size:12px}
  h1{font-size:20px;margin:16px 0 0}.muted{color:${c.textSecondary}}.r{text-align:right}
  table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:8px;border-bottom:1px solid ${c.border};vertical-align:top}
  th{text-align:left;background:${c.background}}
  .demo{border:2px solid ${c.error};color:${c.error};padding:6px 10px;display:inline-block;font-weight:600}
  .totals{width:50%;margin-left:auto}.totals td{border:none;padding:4px 8px}
</style></head><body>
  <div class="demo">${esc(t('invoice.demo'))}</div>
  <h1>${esc(t('invoice.title'))}</h1>
  <p class="muted">${esc(t('invoice.seller'))} · ${esc(t('invoice.date', { date }))} · ${esc(t('invoice.orderNo', { orderNo: o.order_no }))}</p>
  <p><strong>${esc(t('invoice.buyer'))}:</strong> ${esc(o.address.full_name)}<br/>${esc(o.address.address_line)}, ${esc(o.address.district)} / ${esc(o.address.city)}</p>
  <table><thead><tr><th>${esc(t('invoice.product'))}</th><th class="r">${esc(t('invoice.qty'))}</th><th class="r">${esc(t('invoice.unitPrice'))}</th><th class="r">${esc(t('invoice.amount'))}</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="totals">
    <tr><td>${esc(t('cart.subtotal'))}</td><td class="r">${formatMoney(o.subtotal)}</td></tr>
    ${o.discount ? `<tr><td>${esc(t('cart.discount'))}</td><td class="r">−${formatMoney(o.discount)}</td></tr>` : ''}
    <tr><td>${esc(t('cart.shipping'))}</td><td class="r">${formatMoney(o.shipping)}</td></tr>
    <tr><td>${esc(t('invoice.vat', { rate: VAT_RATE * 100 }))}</td><td class="r">${formatMoney(vat)}</td></tr>
    <tr><td><strong>${esc(t('invoice.grandTotal'))}</strong></td><td class="r"><strong>${formatMoney(o.grand_total)}</strong></td></tr>
  </table>
</body></html>`;
}

export async function shareInvoice(o: OrderDetail, t: TFunction): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: invoiceHtml(o, t) });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: o.order_no,
    });
  } else {
    await Print.printAsync({ uri });
  }
}
