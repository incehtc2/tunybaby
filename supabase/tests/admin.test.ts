import type { PGlite, Transaction } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { anon, as, createSeededDb, createUser, user } from './harness';

/**
 * Faz 5 · Yönetim paneli fonksiyonları (spec §11, §9): rol kontrolü, sipariş/iade akışı,
 * toplu stok, CSV içe aktarma, kişisel veri erişiminin denetim kaydı.
 */

let db: PGlite;
let customer: string;
let adminId: string;
let editor: string;
let warehouse: string;
let support: string;

const ADDRESS = {
  title: 'Ev',
  full_name: 'Ayşe Demo',
  phone: '+905321234567',
  city: 'İstanbul',
  district: 'Kadıköy',
  address_line: 'Demo Sokak No: 1 Daire: 2',
};
const SUCCESS = '5528790000000008';

type Who = ReturnType<typeof user>;

beforeAll(async () => {
  db = await createSeededDb();
  customer = await createUser(db, 'musteri@demo.test', { full_name: 'Ayşe', kvkk_accepted: true });
  adminId = await createUser(db, 'yonetici@demo.test');
  editor = await createUser(db, 'editor@demo.test');
  warehouse = await createUser(db, 'depo@demo.test');
  support = await createUser(db, 'destek@demo.test');
  await db.query(
    `insert into staff_roles (user_id, role) values
       ($1, 'admin'), ($2, 'editor'), ($3, 'warehouse'), ($4, 'support')`,
    [adminId, editor, warehouse, support],
  );
});

const call = <T = unknown>(who: Who, sql: string, params: unknown[] = []) =>
  as(db, who, async (tx) => (await tx.query<T>(sql, params)).rows, { commit: true });

async function variantWithStock(min = 3): Promise<{ id: string; sku: string; stock: number }> {
  const r = await db.query<{ id: string; sku: string; stock: number }>(
    `select v.id, v.sku, v.stock_qty as stock from product_variants v join products p on p.id = v.product_id
     where p.is_active and v.is_active and v.stock_qty >= $1 order by v.sku limit 1`,
    [min],
  );
  return r.rows[0]!;
}

const stockOf = async (id: string) =>
  (await db.query<{ s: number }>('select stock_qty as s from product_variants where id = $1', [id]))
    .rows[0]!.s;

async function paidOrder(items: { variant_id: string; qty: number }[]) {
  return as(
    db,
    user(customer),
    async (tx: Transaction) => {
      const q = (
        await tx.query<{ q: { totals: { grand_total: number } } }>(
          'select quote_cart($1::jsonb) as q',
          [JSON.stringify(items)],
        )
      ).rows[0]!.q;
      const o = (
        await tx.query<{ o: { order_id: string; order_no: string } }>(
          'select place_order($1::jsonb, $2::jsonb, gen_random_uuid(), $3, true, null) as o',
          [JSON.stringify(items), JSON.stringify(ADDRESS), q.totals.grand_total],
        )
      ).rows[0]!.o;
      await tx.query('select simulate_payment($1, $2, null)', [o.order_id, SUCCESS]);
      return o;
    },
    { commit: true },
  );
}

const orderRow = async (id: string) =>
  (
    await db.query<{ status: string; payment_status: string; cancel_reason: string | null }>(
      'select status, payment_status, cancel_reason from orders where id = $1',
      [id],
    )
  ).rows[0]!;

const lastNotification = async (type: string) =>
  (
    await db.query<{ body: string; payload: Record<string, string> }>(
      `select body, payload from notifications where user_id = $1 and type = $2
       order by created_at desc limit 1`,
      [customer, type],
    )
  ).rows[0];

describe('yetki', () => {
  it('müşteri panel fonksiyonlarını çağıramaz', async () => {
    await expect(call(user(customer), 'select admin_dashboard(30)')).rejects.toThrow(/forbidden/);
    await expect(
      call(user(customer), `select admin_bulk_set_stock('[{"sku":"x","stock_qty":1}]')`),
    ).rejects.toThrow(/forbidden/);
  });

  it('anonim kullanıcının çalıştırma yetkisi yok', async () => {
    await expect(as(db, anon, (tx) => tx.query('select admin_dashboard(30)'))).rejects.toThrow(
      /permission denied/,
    );
  });

  it('my_staff_roles oturumdaki rolleri döndürür', async () => {
    const [r] = await call<{ r: string }>(user(warehouse), 'select my_staff_roles()::text as r');
    expect(r!.r).toBe('{warehouse}');
    const [c] = await call<{ r: string }>(user(customer), 'select my_staff_roles()::text as r');
    expect(c!.r).toBe('{}');
  });
});

describe('sipariş işlemleri', () => {
  it('depo kargoya verir; takip no ile bildirim gider; ikinci kez verilemez', async () => {
    const v = await variantWithStock();
    const o = await paidOrder([{ variant_id: v.id, qty: 1 }]);

    await expect(
      call(user(editor), 'select admin_ship_order($1, $2, $3)', [
        o.order_id,
        'Yurtiçi',
        'YK123456',
      ]),
    ).rejects.toThrow(/forbidden/);
    await expect(
      call(user(warehouse), 'select admin_ship_order($1, $2, $3)', [o.order_id, 'Yurtiçi', 'a b']),
    ).rejects.toThrow(/invalid_tracking_no/);

    await call(user(warehouse), 'select admin_ship_order($1, $2, $3)', [
      o.order_id,
      'Yurtiçi Kargo',
      'yk123456789',
    ]);
    expect((await orderRow(o.order_id)).status).toBe('shipped');
    const sh = (
      await db.query<{ status: string; tracking_no: string; carrier: string }>(
        'select status, tracking_no, carrier from shipments where order_id = $1',
        [o.order_id],
      )
    ).rows;
    expect(sh).toEqual([
      { status: 'shipped', tracking_no: 'YK123456789', carrier: 'Yurtiçi Kargo' },
    ]);
    const n = await lastNotification('order_shipped');
    expect(n!.payload.tracking_no).toBe('YK123456789');

    await expect(
      call(user(warehouse), 'select admin_ship_order($1, $2, $3)', [
        o.order_id,
        'Yurtiçi',
        'YK999999',
      ]),
    ).rejects.toThrow(/order_not_shippable/);

    await call(user(warehouse), 'select admin_mark_delivered($1)', [o.order_id]);
    expect((await orderRow(o.order_id)).status).toBe('delivered');
  });

  it('destek kargodan önce iptal eder; stok geri eklenir, ödeme iade olarak işaretlenir', async () => {
    const v = await variantWithStock();
    const before = await stockOf(v.id);
    const o = await paidOrder([{ variant_id: v.id, qty: 2 }]);
    expect(await stockOf(v.id)).toBe(before - 2);

    await expect(
      call(user(support), 'select admin_cancel_order($1, $2)', [o.order_id, '  ']),
    ).rejects.toThrow(/reason_required/);
    await call(user(support), 'select admin_cancel_order($1, $2)', [o.order_id, 'Müşteri talebi']);

    expect(await orderRow(o.order_id)).toEqual({
      status: 'cancelled',
      payment_status: 'refunded',
      cancel_reason: 'Müşteri talebi',
    });
    expect(await stockOf(v.id)).toBe(before);
    expect(await lastNotification('order_cancelled')).toBeDefined();
  });

  it('kargodaki sipariş iptal edilemez', async () => {
    const v = await variantWithStock();
    const o = await paidOrder([{ variant_id: v.id, qty: 1 }]);
    await call(user(adminId), 'select admin_ship_order($1, $2, $3)', [
      o.order_id,
      'Aras',
      'AR1234567',
    ]);
    await expect(
      call(user(adminId), 'select admin_cancel_order($1, $2)', [o.order_id, 'Geç kaldı']),
    ).rejects.toThrow(/order_not_cancellable/);
  });

  it('sipariş detayı erişim anahtarını sızdırmaz ve denetim kaydına yazılır', async () => {
    const v = await variantWithStock();
    const o = await paidOrder([{ variant_id: v.id, qty: 1 }]);
    const [r] = await call<{ d: { order: Record<string, unknown>; customer_email: string } }>(
      user(support),
      'select admin_get_order($1) as d',
      [o.order_id],
    );
    expect(r!.d.customer_email).toBe('musteri@demo.test');
    expect(r!.d.order).not.toHaveProperty('guest_access_token');
    expect(r!.d.order).not.toHaveProperty('idempotency_key');
    const log = await db.query(
      `select 1 from audit_logs where action = 'pii_read' and entity = 'order' and entity_id = $1 and actor_id = $2`,
      [o.order_id, support],
    );
    expect(log.rows).toHaveLength(1);
  });
});

describe('iade işlemleri', () => {
  async function deliveredOrderWithReturn(qty: number) {
    const v = await variantWithStock(qty + 1);
    const o = await paidOrder([{ variant_id: v.id, qty }]);
    await call(user(warehouse), 'select admin_ship_order($1, $2, $3)', [
      o.order_id,
      'Yurtiçi',
      'YK7654321',
    ]);
    await call(user(warehouse), 'select admin_mark_delivered($1)', [o.order_id]);
    const [item] = (
      await db.query<{ id: string }>('select id from order_items where order_id = $1', [o.order_id])
    ).rows;
    const [ret] = await call<{ r: { return_id: string; refund: number } }>(
      user(customer),
      `select request_return($1, $2::jsonb, 'size_mismatch') as r`,
      [o.order_id, JSON.stringify([{ order_item_id: item!.id, qty }])],
    );
    return { order: o, variant: v, returnId: ret!.r.return_id, refund: ret!.r.refund };
  }

  it('onay → teslim alındı (stok geri) → ödeme iadesi; sipariş iade edildi olur', async () => {
    const { order, variant, returnId, refund } = await deliveredOrderWithReturn(2);
    const stockAfterSale = await stockOf(variant.id);

    await expect(
      call(user(support), `select admin_update_return($1, 'refund')`, [returnId]),
    ).rejects.toThrow(/invalid_return_transition/);

    await call(user(support), `select admin_update_return($1, 'approve')`, [returnId]);
    expect(await lastNotification('return_approved')).toBeDefined();

    await expect(
      call(user(warehouse), `select admin_update_return($1, 'refund')`, [returnId]),
    ).rejects.toThrow(/forbidden/);
    await call(user(warehouse), `select admin_update_return($1, 'mark_received')`, [returnId]);
    expect(await stockOf(variant.id)).toBe(stockAfterSale + 2);

    await expect(
      call(user(support), `select admin_update_return($1, 'refund', null, $2)`, [
        returnId,
        refund + 1,
      ]),
    ).rejects.toThrow(/invalid_refund_amount/);
    await call(user(support), `select admin_update_return($1, 'refund')`, [returnId]);

    expect(await orderRow(order.order_id)).toMatchObject({
      status: 'returned',
      payment_status: 'refunded',
    });
    const r = (
      await db.query<{ status: string; refund_kurus: number }>(
        'select status, refund_kurus from returns where id = $1',
        [returnId],
      )
    ).rows[0]!;
    expect(r).toEqual({ status: 'refunded', refund_kurus: refund });
  });

  it('red gerekçe ister; reddedilince sipariş teslim edildi durumuna döner', async () => {
    const { order, returnId } = await deliveredOrderWithReturn(1);
    await expect(
      call(user(support), `select admin_update_return($1, 'reject')`, [returnId]),
    ).rejects.toThrow(/reason_required/);
    await call(user(support), `select admin_update_return($1, 'reject', $2)`, [
      returnId,
      'Ürün kullanılmış.',
    ]);
    expect((await orderRow(order.order_id)).status).toBe('delivered');
    expect((await lastNotification('return_rejected'))!.body).toBe('Ürün kullanılmış.');
  });
});

describe('toplu stok', () => {
  it('bilinmeyen SKU varsa hiçbir satır yazılmaz', async () => {
    const v = await variantWithStock(1);
    const before = await stockOf(v.id);
    await expect(
      call(user(warehouse), 'select admin_bulk_set_stock($1::jsonb)', [
        JSON.stringify([
          { sku: v.sku, stock_qty: before + 10 },
          { sku: 'TB-YOK-YOK-0-3M', stock_qty: 1 },
        ]),
      ]),
    ).rejects.toThrow(/unknown_sku/);
    expect(await stockOf(v.id)).toBe(before);
  });

  it('negatif veya kesirli adet reddedilir', async () => {
    const v = await variantWithStock(1);
    for (const bad of [-1, 1.5]) {
      await expect(
        call(user(warehouse), 'select admin_bulk_set_stock($1::jsonb)', [
          JSON.stringify([{ sku: v.sku, stock_qty: bad }]),
        ]),
      ).rejects.toThrow(/invalid_stock_qty/);
    }
  });

  it('stok 0 → n olunca "stok gelince" bildirimi bir kez gider', async () => {
    const v = await variantWithStock(1);
    await db.query('update product_variants set stock_qty = 0 where id = $1', [v.id]);
    await call(user(customer), 'insert into stock_alerts (user_id, variant_id) values ($1, $2)', [
      customer,
      v.id,
    ]);

    const [r] = await call<{ r: { updated: number; stock_alerts_sent: number } }>(
      user(warehouse),
      'select admin_bulk_set_stock($1::jsonb) as r',
      [JSON.stringify([{ sku: v.sku, stock_qty: 7 }])],
    );
    expect(r!.r).toEqual({ updated: 1, stock_alerts_sent: 1 });
    expect(await stockOf(v.id)).toBe(7);
    expect((await lastNotification('back_in_stock'))!.payload.variant_id).toBe(v.id);

    const [again] = await call<{ r: { stock_alerts_sent: number } }>(
      user(warehouse),
      'select admin_bulk_set_stock($1::jsonb) as r',
      [JSON.stringify([{ sku: v.sku, stock_qty: 9 }])],
    );
    expect(again!.r.stock_alerts_sent).toBe(0);
  });

  it('destek rolü stok değiştiremez', async () => {
    const v = await variantWithStock(1);
    await expect(
      call(user(support), 'select admin_bulk_set_stock($1::jsonb)', [
        JSON.stringify([{ sku: v.sku, stock_qty: 1 }]),
      ]),
    ).rejects.toThrow(/forbidden/);
  });
});

describe('CSV içe aktarma', () => {
  it('ürün, renk ve varyantı ekler; tekrar çalıştırınca günceller (upsert)', async () => {
    const cat = (await db.query<{ slug: string }>('select slug from categories limit 1')).rows[0]!
      .slug;
    const product = {
      slug: 'panel-test-body',
      name: 'Panel test body',
      description: 'Test ürünü.',
      category_slug: cat,
      price: 34990,
      compare_at_price: null,
      fabric_composition: '%100 pamuk',
      closure_type: 'snap',
      has_cords: false,
      wash_temp_c: 30,
      care_codes: ['wash_30'],
      fit_type: 'regular',
      usage_warning: null,
      safety_tags: [],
      gender: 'unisex',
      origin_country: 'TR',
      is_active: false,
    };
    const variant = {
      product_slug: 'panel-test-body',
      sku: 'TB-PANEL01-KRM-0-3M',
      color_name: 'Krem',
      color_hex: '#f7f2ea',
      pattern: null,
      size_code: '0-3m',
      price_override: null,
      stock_qty: 5,
      chest_cm: 22,
      length_cm: null,
      sleeve_cm: null,
    };
    const run = (p: unknown[], v: unknown[]) =>
      call<{ r: { products: number; variants: number } }>(
        user(editor),
        'select admin_import_catalog($1::jsonb, $2::jsonb) as r',
        [JSON.stringify(p), JSON.stringify(v)],
      );

    expect((await run([product], [variant]))[0]!.r).toEqual({ products: 1, variants: 1 });
    await run([{ ...product, price: 29990 }], [{ ...variant, stock_qty: 8 }]);

    const row = (
      await db.query<{ price_kurus: number; stock_qty: number; hex: string; colors: number }>(
        `select p.price_kurus, v.stock_qty, c.hex,
                (select count(*)::int from product_colors where product_id = p.id) as colors
         from products p join product_variants v on v.product_id = p.id
         join product_colors c on c.id = v.color_id where p.slug = 'panel-test-body'`,
      )
    ).rows;
    expect(row).toEqual([{ price_kurus: 29990, stock_qty: 8, hex: '#F7F2EA', colors: 1 }]);
  });

  it('bilinmeyen kategori tüm içe aktarmayı durdurur', async () => {
    await expect(
      call(user(editor), 'select admin_import_catalog($1::jsonb, $2::jsonb)', [
        JSON.stringify([{ slug: 'x-urun', category_slug: 'olmayan-kategori' }]),
        '[]',
      ]),
    ).rejects.toThrow(/unknown_category/);
  });

  it('depo rolü katalog içe aktaramaz', async () => {
    await expect(call(user(warehouse), `select admin_import_catalog('[]', '[]')`)).rejects.toThrow(
      /forbidden/,
    );
  });
});

describe('müşteriler ve kişisel veri', () => {
  it('destek listeyi rıza durumuyla görür; erişim denetim kaydına yazılır', async () => {
    const rows = await call<{ email: string; kvkk_accepted: boolean; total_count: number }>(
      user(support),
      `select email, kvkk_accepted, total_count from admin_list_customers('musteri', 50, 0)`,
    );
    expect(rows).toEqual([{ email: 'musteri@demo.test', kvkk_accepted: true, total_count: 1 }]);
    const log = await db.query(
      `select 1 from audit_logs where action = 'pii_read' and entity = 'customers' and actor_id = $1`,
      [support],
    );
    expect(log.rows.length).toBeGreaterThan(0);
  });

  it('müşteri detayı çocuk profili içermez', async () => {
    await call(
      user(customer),
      `insert into child_profiles (parent_id, nickname, birth_month, birth_year) values ($1, 'Minik', 3, 2026)`,
      [customer],
    );
    const [r] = await call<{ d: Record<string, unknown> }>(
      user(support),
      'select admin_get_customer($1) as d',
      [customer],
    );
    // Rıza geçmişindeki 'child_data' türü dışında çocuk verisi yer almaz.
    expect(JSON.stringify(r!.d)).not.toMatch(/Minik|birth_year|nickname/);
    expect(r!.d.email).toBe('musteri@demo.test');
  });

  it('içerik editörü müşteri verisine erişemez', async () => {
    await expect(
      call(user(editor), 'select * from admin_list_customers(null, 10, 0)'),
    ).rejects.toThrow(/forbidden/);
  });
});

describe('personel rolleri ve denetim', () => {
  it('yönetici rol atar; kendi yönetici rolünü kaldıramaz; diğerleri atayamaz', async () => {
    await call(user(adminId), `select admin_set_staff_role('musteri@demo.test', 'support', true)`);
    const staff = await call<{ email: string; roles: string }>(
      user(adminId),
      'select email, roles::text from admin_list_staff()',
    );
    expect(staff).toContainEqual({ email: 'musteri@demo.test', roles: '{support}' });
    await call(user(adminId), `select admin_set_staff_role('musteri@demo.test', 'support', false)`);

    await expect(
      call(user(adminId), `select admin_set_staff_role('yonetici@demo.test', 'admin', false)`),
    ).rejects.toThrow(/cannot_remove_own_admin/);
    await expect(
      call(user(support), `select admin_set_staff_role('destek@demo.test', 'admin', true)`),
    ).rejects.toThrow(/forbidden/);
  });

  it('yorum moderasyonu denetim kaydına yazılır', async () => {
    const pid = (await db.query<{ id: string }>('select id from products limit 1')).rows[0]!.id;
    const rid = (
      await db.query<{ id: string }>(
        `insert into reviews (product_id, user_id, rating, body) values ($1, $2, 5, 'Harika') returning id`,
        [pid, customer],
      )
    ).rows[0]!.id;
    await call(user(editor), `update reviews set status = 'approved' where id = $1`, [rid]);
    const log = await db.query(
      `select 1 from audit_logs where entity = 'reviews' and entity_id = $1 and actor_id = $2`,
      [rid, editor],
    );
    expect(log.rows).toHaveLength(1);
  });
});

describe('dashboard', () => {
  it('ödenmiş siparişlerden ciro, adet, ortalama ve en çok satanları hesaplar', async () => {
    const [r] = await call<{
      d: {
        revenue_kurus: number;
        order_count: number;
        avg_order_kurus: number;
        daily: { revenue_kurus: number }[];
        top_products: { quantity: number }[];
        todo: Record<string, number>;
      };
    }>(user(editor), 'select admin_dashboard(7) as d');
    const d = r!.d;
    // Önceki testlerde iptal edilen sipariş hariç birden çok ödenmiş sipariş oluştu.
    expect(d.order_count).toBeGreaterThan(0);
    expect(d.daily).toHaveLength(7);
    expect(d.daily.reduce((s, x) => s + x.revenue_kurus, 0)).toBe(d.revenue_kurus);
    expect(d.avg_order_kurus).toBe(Math.round(d.revenue_kurus / d.order_count));
    expect(d.top_products.length).toBeGreaterThan(0);
    expect(d.todo).toHaveProperty('low_stock_variants');
  });

  it('günler İstanbul takvimine göre: TR gece yarısından hemen sonraki satış bugüne yazılır', async () => {
    const v = await variantWithStock();
    const o = await paidOrder([{ variant_id: v.id, qty: 1 }]);
    // Ödeme anı: bugünün İstanbul gece yarısı + 30 dk (UTC'de hâlâ "dün" 21:30).
    await db.query(
      `update orders set paid_at = ((now() at time zone 'Europe/Istanbul')::date::timestamp
         at time zone 'Europe/Istanbul') + interval '30 minutes' where id = $1`,
      [o.order_id],
    );
    // Beklenen: İstanbul'da bugün ödenmiş, iptal edilmemiş siparişlerin toplamı (bağımsız hesap).
    const expected = Number(
      (
        await db.query<{ s: string }>(
          `select coalesce(sum(grand_total_kurus), 0)::text as s from orders
           where status <> 'cancelled' and paid_at >= ((now() at time zone 'Europe/Istanbul')::date::timestamp
             at time zone 'Europe/Istanbul')`,
        )
      ).rows[0]!.s,
    );
    const [r] = await call<{
      d: { revenue_kurus: number; daily: { day: string; revenue_kurus: number }[] };
    }>(user(adminId), 'select admin_dashboard(1) as d');
    const today = (
      await db.query<{ d: string }>(
        `select to_char((now() at time zone 'Europe/Istanbul')::date, 'YYYY-MM-DD') as d`,
      )
    ).rows[0]!.d;
    expect(r!.d.daily).toHaveLength(1);
    expect(r!.d.daily[0]!.day).toBe(today);
    expect(r!.d.daily[0]!.revenue_kurus).toBe(r!.d.revenue_kurus);
    expect(r!.d.revenue_kurus).toBe(expected);
  });

  it('geçersiz aralık reddedilir', async () => {
    await expect(call(user(adminId), 'select admin_dashboard(0)')).rejects.toThrow(/invalid_range/);
  });
});
