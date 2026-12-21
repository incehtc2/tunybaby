import type { PGlite, Transaction } from '@electric-sql/pglite';
import { computeTotals, TEST_CARDS, type AppliedCoupon } from '@tuny/domain';
import { beforeAll, describe, expect, it } from 'vitest';
import { anon, as, createSeededDb, createUser, user } from './harness';

let db: PGlite;
let alice: string;
let bob: string;
let carol: string;

const ADDRESS = {
  title: 'Ev',
  full_name: 'Alice Demo',
  phone: '+905321234567',
  city: 'İstanbul',
  district: 'Kadıköy',
  address_line: 'Demo Sokak No: 1 Daire: 2',
};

beforeAll(async () => {
  db = await createSeededDb();
  alice = await createUser(db, 'alice@demo.test', { full_name: 'Alice', kvkk_accepted: true });
  bob = await createUser(db, 'bob@demo.test', { full_name: 'Bob', kvkk_accepted: true });
  carol = await createUser(db, 'carol@demo.test', { full_name: 'Carol', kvkk_accepted: true });
});

async function variant(sku: string): Promise<{ id: string; stock: number; price: number }> {
  const r = await db.query<{ id: string; stock: number; price: number }>(
    `select v.id, v.stock_qty as stock, coalesce(v.price_override_kurus, p.price_kurus) as price
     from product_variants v join products p on p.id = v.product_id where v.sku = $1`,
    [sku],
  );
  return r.rows[0]!;
}

/** Stoğu olan ilk varyantın SKU'su (deterministik seed). */
async function skuInStock(slug: string, min = 1): Promise<string> {
  const r = await db.query<{ sku: string }>(
    `select v.sku from product_variants v join products p on p.id = v.product_id
     where p.slug = $1 and v.stock_qty >= $2 order by v.sku limit 1`,
    [slug, min],
  );
  return r.rows[0]!.sku;
}

const quote = (tx: Transaction, items: unknown, coupon: string | null = null) =>
  tx
    .query<{
      q: {
        totals: { grand_total: number; subtotal: number; discount: number; shipping: number };
        coupon: { valid: boolean; reason: string | null } | null;
      };
    }>('select quote_cart($1::jsonb, $2) as q', [JSON.stringify(items), coupon])
    .then((r) => r.rows[0]!.q);

async function placeOrder(
  tx: Transaction,
  items: unknown,
  opts: {
    expected: number;
    email?: string | null;
    coupon?: string | null;
    key?: string;
    installments?: number;
  },
) {
  const r = await tx.query<{
    o: { order_id: string; order_no: string; access_token: string; replayed: boolean };
  }>(`select place_order($1::jsonb, $2::jsonb, $3::uuid, $4, true, $5, $6, $7) as o`, [
    JSON.stringify(items),
    JSON.stringify(ADDRESS),
    opts.key ?? crypto.randomUUID(),
    opts.expected,
    opts.email ?? null,
    opts.coupon ?? null,
    opts.installments ?? 1,
  ]);
  return r.rows[0]!.o;
}

const pay = (tx: Transaction, orderId: string, token: string | null, card: string) =>
  tx
    .query<{ r: { status: string; reason: string | null } }>(
      'select simulate_payment($1, $2, $3) as r',
      [orderId, card, token],
    )
    .then((r) => r.rows[0]!.r);

const SUCCESS = TEST_CARDS.find((c) => c.outcome === 'success')!.number;
const NO_FUNDS = TEST_CARDS.find((c) => c.outcome === 'insufficient_funds')!.number;

describe('compute_totals ↔ computeTotals (aynı kural iki yerde)', () => {
  const cases: [number, AppliedCoupon | null][] = [
    [69_980, null],
    [100_000, null],
    [100_001, { type: 'percent', value: 10 }],
    [5_000, { type: 'fixed', value: 10_000 }],
    [10_000, { type: 'free_shipping', value: 0 }],
    [0, null],
  ];
  it.each(cases)('ara toplam %d, kupon %j', async (subtotal, coupon) => {
    const r = await db.query<{
      subtotal: number;
      discount: number;
      shipping: number;
      grand_total: number;
    }>('select * from compute_totals($1, $2, $3)', [
      subtotal,
      coupon?.type ?? null,
      coupon?.value ?? 0,
    ]);
    const ts = computeTotals([{ unitPriceKurus: subtotal, qty: 1 }], coupon);
    expect(r.rows[0]).toEqual({
      subtotal: ts.subtotal,
      discount: ts.discount,
      shipping: ts.shipping,
      grand_total: ts.grandTotal,
    });
  });
});

describe('test kartları domain ile aynı', () => {
  it('payment_test_cards = TEST_CARDS', async () => {
    const r = await db.query<{ number: string; outcome: string }>(
      'select number, outcome from payment_test_cards order by number',
    );
    expect(r.rows).toEqual([...TEST_CARDS].sort((a, b) => a.number.localeCompare(b.number)));
  });
});

describe('quote_cart', () => {
  it('fiyat sunucudan gelir, kupon nedeni açıklanır', async () => {
    const v = await variant(await skuInStock('muslin-pijama-takimi'));
    const q = await as(db, anon, (tx) => quote(tx, [{ variant_id: v.id, qty: 1 }], 'HOSGELDIN10'));
    expect(q.totals.subtotal).toBe(v.price);
    expect(q.coupon).toMatchObject({ valid: false, reason: 'min_order' }); // 349,90 < 500
    const expired = await as(db, anon, (tx) => quote(tx, [{ variant_id: v.id, qty: 1 }], 'ESKI20'));
    expect(expired.coupon).toMatchObject({ valid: false, reason: 'expired' });
    const free = await as(db, anon, (tx) =>
      quote(tx, [{ variant_id: v.id, qty: 1 }], 'kargobedava'),
    );
    expect(free.coupon?.valid).toBe(true);
    expect(free.totals.shipping).toBe(0);
  });
});

describe('place_order (spec §3.2, §5.8, §17)', () => {
  it('beklenen toplam tutmazsa "price_changed" ile reddeder', async () => {
    const v = await variant(await skuInStock('muslin-pijama-takimi'));
    await expect(
      as(db, user(alice), (tx) => placeOrder(tx, [{ variant_id: v.id, qty: 1 }], { expected: 1 })),
    ).rejects.toThrow(/price_changed/);
  });

  it('giriş yapmamış kullanıcı sipariş veremez ve ödeme yapamaz; stok yetersizse reddeder', async () => {
    const v = await variant(await skuInStock('muslin-pijama-takimi'));
    // Ödeme adımında giriş zorunlu (misafir ödeme yok): API'den doğrudan çağrı da kapalı.
    await expect(
      as(db, anon, (tx) =>
        placeOrder(tx, [{ variant_id: v.id, qty: 1 }], { expected: 0, email: 'm@demo.test' }),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, anon, (tx) => pay(tx, crypto.randomUUID(), crypto.randomUUID(), SUCCESS)),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, user(alice), (tx) =>
        placeOrder(tx, [{ variant_id: v.id, qty: v.stock + 1 }], { expected: 0 }),
      ),
    ).rejects.toThrow(/insufficient_stock/);
  });

  it('idempotent: aynı anahtar ikinci kez yeni sipariş açmaz (çift tıklama)', async () => {
    const v = await variant(await skuInStock('muslin-pijama-takimi'));
    const items = [{ variant_id: v.id, qty: 1 }];
    const res = await as(db, user(alice), async (tx) => {
      const q = await quote(tx, items);
      const key = crypto.randomUUID();
      const a = await placeOrder(tx, items, { expected: q.totals.grand_total, key });
      const b = await placeOrder(tx, items, { expected: q.totals.grand_total, key });
      const n = (
        await tx.query<{ n: number }>(
          'select count(*)::int as n from orders where idempotency_key = $1',
          [key],
        )
      ).rows[0]!.n;
      return { a, b, n };
    });
    expect(res.b.order_id).toBe(res.a.order_id);
    expect(res.b.replayed).toBe(true);
    expect(res.n).toBe(1);
  });

  it('sipariş ödeme bekliyor olarak açılır, stok henüz düşmez; kalemler snapshot', async () => {
    const sku = await skuInStock('kapitone-mont-pudra');
    const v = await variant(sku);
    const r = await as(db, user(alice), async (tx) => {
      const q = await quote(tx, [{ variant_id: v.id, qty: 1 }]);
      const o = await placeOrder(tx, [{ variant_id: v.id, qty: 1 }], {
        expected: q.totals.grand_total,
      });
      const ord = (
        await tx.query<{ status: string; payment_status: string }>(
          'select status, payment_status from orders where id = $1',
          [o.order_id],
        )
      ).rows[0];
      const item = (
        await tx.query<{ unit_price_kurus: number; product_name_snapshot: string }>(
          'select unit_price_kurus, product_name_snapshot from order_items where order_id = $1',
          [o.order_id],
        )
      ).rows[0];
      return { ord, item };
    });
    expect(r.ord).toEqual({ status: 'awaiting_payment', payment_status: 'pending' });
    expect(r.item).toEqual({ unit_price_kurus: v.price, product_name_snapshot: 'Kapitone mont' });
    expect((await variant(sku)).stock).toBe(v.stock);
  });

  it('taksit kuralı sunucuda da uygulanır', async () => {
    const v = await variant(await skuInStock('muslin-pijama-takimi'));
    await expect(
      as(db, user(alice), async (tx) => {
        const q = await quote(tx, [{ variant_id: v.id, qty: 1 }]);
        return placeOrder(tx, [{ variant_id: v.id, qty: 1 }], {
          expected: q.totals.grand_total,
          installments: 6,
        });
      }),
    ).rejects.toThrow(/installment_not_allowed/);
  });
});

describe('ödeme (demo sağlayıcı)', () => {
  it('gerçek kart numarası reddedilir; başarısız ödemede sipariş tekrar denenebilir', async () => {
    const sku = await skuInStock('muslin-pijama-takimi', 2);
    const v = await variant(sku);
    const res = await as(
      db,
      user(alice),
      async (tx) => {
        const items = [{ variant_id: v.id, qty: 1 }];
        const q = await quote(tx, items);
        const o = await placeOrder(tx, items, { expected: q.totals.grand_total });
        let realCard = '';
        await tx.query('savepoint s1');
        try {
          await pay(tx, o.order_id, o.access_token, '4242424242424242');
        } catch (e) {
          realCard = (e as Error).message;
          await tx.query('rollback to savepoint s1');
        }
        const failed = await pay(tx, o.order_id, o.access_token, NO_FUNDS);
        const ok = await pay(tx, o.order_id, o.access_token, SUCCESS);
        const again = await pay(tx, o.order_id, o.access_token, SUCCESS); // idempotent
        const summary = (
          await tx.query<{ s: { status: string; payment_status: string } }>(
            'select get_order_summary($1, $2) as s',
            [o.order_id, o.access_token],
          )
        ).rows[0]!.s;
        return { orderId: o.order_id, realCard, failed, ok, again, summary };
      },
      { commit: true },
    );
    const foreign = await as(
      db,
      user(bob),
      async (tx) =>
        (
          await tx.query<{ s: unknown }>('select get_order_summary($1, $2) as s', [
            res.orderId,
            crypto.randomUUID(),
          ])
        ).rows[0]!.s,
    );
    expect(res.realCard).toMatch(/not_test_card/);
    expect(res.failed).toEqual({
      status: 'failed',
      reason: 'insufficient_funds',
      order_no: expect.any(String),
    });
    expect(res.ok.status).toBe('paid');
    expect(res.again.status).toBe('paid');
    expect(res.summary).toMatchObject({ status: 'preparing', payment_status: 'paid' });
    expect(foreign).toBeNull(); // başkasının siparişi görünmez
    expect((await variant(sku)).stock).toBe(v.stock - 1); // stok yalnızca bir kez düştü
    const attempts = await db.query<{ card_last4: string }>(
      `select card_last4 from payment_attempts where order_id = $1`,
      [res.orderId],
    );
    // Kart numarası saklanmaz; yalnızca son 4 hane. Gerçek kart denemesi ve ödenmiş siparişe
    // tekrar deneme kayıt açmaz.
    expect(attempts.rows.map((a) => a.card_last4).sort()).toEqual(['0008', '1129']);
  });

  it('son adet için iki sipariş: yalnızca biri tamamlanır, diğerine anlaşılır hata döner (spec §17)', async () => {
    // Son adet durumu hazırlanır
    const v = await variant(await skuInStock('salopet-takimi'));
    await db.query('update product_variants set stock_qty = 1 where id = $1', [v.id]);
    const items = [{ variant_id: v.id, qty: 1 }];

    // İki müşteri sepetten aynı anda sipariş açar (stok henüz düşmediği için ikisi de açılır)
    const make = (uid: string) =>
      as(
        db,
        user(uid),
        async (tx) => {
          const q = await quote(tx, items);
          return placeOrder(tx, items, { expected: q.totals.grand_total });
        },
        { commit: true },
      );
    const o1 = await make(bob);
    const o2 = await make(carol);

    const r1 = await as(db, user(bob), (tx) => pay(tx, o1.order_id, null, SUCCESS), {
      commit: true,
    });
    const r2 = await as(db, user(carol), (tx) => pay(tx, o2.order_id, null, SUCCESS), {
      commit: true,
    });

    expect(r1.status).toBe('paid');
    expect(r2).toMatchObject({ status: 'failed', reason: 'out_of_stock' });
    expect(
      (
        await variant(
          (
            await db.query<{ sku: string }>('select sku from product_variants where id = $1', [
              v.id,
            ])
          ).rows[0]!.sku,
        )
      ).stock,
    ).toBe(0);
  });

  it('çok kalemli siparişte bir satır yetmezse HİÇBİR stok düşmez (atomik)', async () => {
    const a = await variant(await skuInStock('muslin-pijama-takimi', 2));
    const b = await variant(await skuInStock('fistolu-elbise', 1));
    const items = [
      { variant_id: a.id, qty: 1 },
      { variant_id: b.id, qty: 1 },
    ];
    const o = await as(
      db,
      user(alice),
      async (tx) => {
        const q = await quote(tx, items);
        return placeOrder(tx, items, { expected: q.totals.grand_total });
      },
      { commit: true },
    );
    // Ödeme anından önce ikinci ürün başka kanaldan tükenir
    await db.query('update product_variants set stock_qty = 0 where id = $1', [b.id]);
    const r = await as(db, user(alice), (tx) => pay(tx, o.order_id, null, SUCCESS), {
      commit: true,
    });
    expect(r).toMatchObject({ status: 'failed', reason: 'out_of_stock' });
    expect(
      (
        await db.query<{ s: number }>('select stock_qty as s from product_variants where id = $1', [
          a.id,
        ])
      ).rows[0]!.s,
    ).toBe(a.stock);
  });

  it('başarılı ödeme: satış sayacı artar, kullanıcıya bildirim düşer', async () => {
    const v = await variant(await skuInStock('firfir-yakali-tulum'));
    const before = (
      await db.query<{ n: number }>(
        `select sold_count as n from products where slug = 'firfir-yakali-tulum'`,
      )
    ).rows[0]!.n;
    await as(
      db,
      user(alice),
      async (tx) => {
        const items = [{ variant_id: v.id, qty: 1 }];
        const q = await quote(tx, items);
        const o = await placeOrder(tx, items, { expected: q.totals.grand_total });
        return pay(tx, o.order_id, null, SUCCESS);
      },
      { commit: true },
    );
    const after = (
      await db.query<{ n: number }>(
        `select sold_count as n from products where slug = 'firfir-yakali-tulum'`,
      )
    ).rows[0]!.n;
    expect(after).toBe(before + 1);
    const notes = await as(
      db,
      user(alice),
      async (tx) => (await tx.query(`select type from notifications`)).rows,
    );
    expect(notes).toContainEqual({ type: 'order_confirmed' });
  });

  it('istemci iç fonksiyonları doğrudan çağıramaz', async () => {
    await expect(
      as(db, anon, (tx) => tx.query(`select finalize_paid_order(gen_random_uuid(), 'x')`)),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, anon, (tx) => tx.query(`select * from payment_test_cards`)),
    ).rejects.toThrow(/permission denied/);
  });
});
