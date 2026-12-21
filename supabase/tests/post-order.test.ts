import type { PGlite, Transaction } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { anon, as, createSeededDb, createUser, user } from './harness';

let db: PGlite;
let alice: string;
let bob: string;

const ADDRESS = {
  title: 'Ev',
  full_name: 'Alice Demo',
  phone: '+905321234567',
  city: 'İstanbul',
  district: 'Kadıköy',
  address_line: 'Demo Sokak No: 1 Daire: 2',
};
const SUCCESS = '5528790000000008';

/** get_order_detail çıktısının testte kullanılan kısmı. */
interface OrderDetail {
  order_no: string;
  status: string;
  payment_status: string;
  shipment: { status: string; tracking_no: string | null; events: { status: string }[] };
  items: {
    id: string;
    unit_price: number;
    qty: number;
    returned_qty: number;
    image_url: string | null;
  }[];
  returns: { status: string }[];
}

beforeAll(async () => {
  db = await createSeededDb();
  alice = await createUser(db, 'alice@demo.test', { full_name: 'Alice', kvkk_accepted: true });
  bob = await createUser(db, 'bob@demo.test', { full_name: 'Bob', kvkk_accepted: true });
});

async function variants(slug: string, n: number): Promise<string[]> {
  const r = await db.query<{ id: string }>(
    `select v.id from product_variants v join products p on p.id = v.product_id
     where p.slug = $1 and v.stock_qty >= 2 order by v.sku limit $2`,
    [slug, n],
  );
  return r.rows.map((x) => x.id);
}

/** Ödenmiş sipariş oluşturur; misafirse erişim anahtarını döndürür. */
async function paidOrder(
  who: ReturnType<typeof user> | typeof anon,
  items: { variant_id: string; qty: number }[],
  email: string | null = null,
) {
  return as(
    db,
    who,
    async (tx: Transaction) => {
      const q = (
        await tx.query<{ q: { totals: { grand_total: number } } }>(
          'select quote_cart($1::jsonb) as q',
          [JSON.stringify(items)],
        )
      ).rows[0]!.q;
      const o = (
        await tx.query<{ o: { order_id: string; order_no: string; access_token: string } }>(
          'select place_order($1::jsonb, $2::jsonb, gen_random_uuid(), $3, true, $4) as o',
          [JSON.stringify(items), JSON.stringify(ADDRESS), q.totals.grand_total, email],
        )
      ).rows[0]!.o;
      await tx.query('select simulate_payment($1, $2, $3)', [
        o.order_id,
        SUCCESS,
        email ? o.access_token : null,
      ]);
      return o;
    },
    { commit: true },
  );
}

/** Giriş zorunluluğundan önce verilmiş misafir siparişini taklit eder (auth.uid() boş, yetki kontrolsüz). */
async function legacyGuestPaidOrder(items: { variant_id: string; qty: number }[], email: string) {
  const q = (
    await db.query<{ q: { totals: { grand_total: number } } }>(
      'select quote_cart($1::jsonb) as q',
      [JSON.stringify(items)],
    )
  ).rows[0]!.q;
  const o = (
    await db.query<{ o: { order_id: string; order_no: string; access_token: string } }>(
      'select place_order($1::jsonb, $2::jsonb, gen_random_uuid(), $3, true, $4) as o',
      [JSON.stringify(items), JSON.stringify(ADDRESS), q.totals.grand_total, email],
    )
  ).rows[0]!.o;
  await db.query('select simulate_payment($1, $2, $3)', [o.order_id, SUCCESS, o.access_token]);
  return o;
}

/** Demo saatini ileri sarar: ödeme anını geçmişe çeker. */
const rewindPaidAt = (orderId: string, seconds: number) =>
  db.query(`update orders set paid_at = now() - make_interval(secs => $2) where id = $1`, [
    orderId,
    seconds,
  ]);

const advance = (
  who: ReturnType<typeof user> | typeof anon,
  orderId: string,
  token: string | null = null,
) =>
  as(db, who, (tx) => tx.query('select advance_demo_order($1, $2)', [orderId, token]), {
    commit: true,
  });

const detail = (
  who: ReturnType<typeof user> | typeof anon,
  orderId: string,
  token: string | null = null,
) =>
  as(
    db,
    who,
    async (tx) =>
      (
        await tx.query<{ d: OrderDetail | null }>('select get_order_detail($1, $2) as d', [
          orderId,
          token,
        ])
      ).rows[0]!.d,
  );

describe('demo kargo takibi (spec §5.9, §10)', () => {
  it('zaman geçtikçe adımlar ilerler, takip no atanır, bildirimler düşer', async () => {
    const [v] = await variants('muslin-askili-takim', 1);
    const o = await paidOrder(user(alice), [{ variant_id: v!, qty: 1 }]);

    // Henüz zaman geçmedi: yalnızca "hazırlanıyor"
    await advance(user(alice), o.order_id);
    expect((await detail(user(alice), o.order_id))!.shipment.status).toBe('preparing');

    // 1 adım sonrası → kargoya verildi
    await rewindPaidAt(o.order_id, 130);
    await advance(user(alice), o.order_id);
    let d = (await detail(user(alice), o.order_id))!;
    expect(d.status).toBe('shipped');
    expect(d.shipment.tracking_no).toMatch(/^YK\d{10}$/);

    // 3 adım sonrası → teslim edildi; ara adım da zaman çizelgesine yazılır
    await rewindPaidAt(o.order_id, 400);
    await advance(user(alice), o.order_id);
    d = (await detail(user(alice), o.order_id))!;
    expect(d.status).toBe('delivered');
    expect(d.shipment.events.map((e: { status: string }) => e.status)).toEqual([
      'preparing',
      'shipped',
      'out_for_delivery',
      'delivered',
    ]);

    const notes = await as(db, user(alice), async (tx) =>
      (
        await tx.query<{ type: string }>(`select type from notifications order by created_at`)
      ).rows.map((r) => r.type),
    );
    expect(notes).toEqual(
      expect.arrayContaining([
        'order_confirmed',
        'order_shipped',
        'order_delivered',
        'review_request',
      ]),
    );
    // Değerlendirme çağrısı bir kez gönderilir
    await advance(user(alice), o.order_id);
    const count = await as(
      db,
      user(alice),
      async (tx) =>
        (
          await tx.query<{ n: number }>(
            `select count(*)::int as n from notifications where type = 'review_request'`,
          )
        ).rows[0]!.n,
    );
    expect(count).toBe(1);
  });

  it('başkasının siparişi ne görüntülenir ne ilerletilir', async () => {
    const [v] = await variants('orgu-kazak-kadife-pantolon', 1);
    const o = await paidOrder(user(alice), [{ variant_id: v!, qty: 1 }]);
    expect(await detail(user(bob), o.order_id)).toBeNull();
    await rewindPaidAt(o.order_id, 1000);
    await advance(user(bob), o.order_id);
    expect((await detail(user(alice), o.order_id))!.shipment.status).toBe('preparing');
  });
});

describe('iade (spec §5.10)', () => {
  async function deliveredOrder() {
    const ids = await variants('muslin-pijama-takimi', 2);
    const o = await paidOrder(
      user(alice),
      ids.map((id) => ({ variant_id: id, qty: 1 })),
    );
    await rewindPaidAt(o.order_id, 1000);
    await advance(user(alice), o.order_id);
    const d = (await detail(user(alice), o.order_id))!;
    return { o, items: d.items as { id: string; unit_price: number; qty: number }[] };
  }

  const request = (orderId: string, items: unknown, reason: string, photos: string[] = []) =>
    as(
      db,
      user(alice),
      async (tx) =>
        (
          await tx.query<{ r: { return_id: string; return_code: string; refund: number } }>(
            'select request_return($1, $2::jsonb, $3::return_reason, null, null, $4::text[]) as r',
            [orderId, JSON.stringify(items), reason, photos],
          )
        ).rows[0]!.r,
      { commit: true },
    );

  it('hasarlı üründe fotoğraf zorunlu; kısmi iade tutarı ve kodu', async () => {
    const { o, items } = await deliveredOrder();
    const one = [{ order_item_id: items[0]!.id, qty: 1 }];
    await expect(request(o.order_id, one, 'damaged')).rejects.toThrow(/photo_required/);
    const r = await request(o.order_id, one, 'size_mismatch');
    expect(r.return_code).toMatch(/^IADE-[0-9A-F]{8}$/);
    expect(r.refund).toBe(items[0]!.unit_price);
    // Açık iade varken ikinci talep açılamaz
    await expect(
      request(o.order_id, [{ order_item_id: items[1]!.id, qty: 1 }], 'not_liked'),
    ).rejects.toThrow(/return_open/);

    // İade adımları ilerler → kısmi iade
    await db.query(`update returns set requested_at = now() - interval '1 hour' where id = $1`, [
      r.return_id,
    ]);
    await advance(user(alice), o.order_id);
    const d = (await detail(user(alice), o.order_id))!;
    expect(d.returns[0]!.status).toBe('refunded');
    expect(d.status).toBe('delivered');
    expect(d.payment_status).toBe('partially_refunded');
    expect(d.items.find((i: { id: string }) => i.id === items[0]!.id)!.returned_qty).toBe(1);

    // Aynı kalem ikinci kez iade edilemez (adet sınırı)
    await expect(request(o.order_id, one, 'not_liked')).rejects.toThrow(/invalid_items/);
    // Kalan kalem iade edilince sipariş tamamen iade
    const r2 = await request(o.order_id, [{ order_item_id: items[1]!.id, qty: 1 }], 'not_liked');
    await db.query(`update returns set requested_at = now() - interval '1 hour' where id = $1`, [
      r2.return_id,
    ]);
    await advance(user(alice), o.order_id);
    expect((await detail(user(alice), o.order_id))!).toMatchObject({
      status: 'returned',
      payment_status: 'refunded',
    });
  });

  it('14 gün dolduysa ve teslim edilmemişse reddedilir', async () => {
    const { o, items } = await deliveredOrder();
    await db.query(
      `update shipments set delivered_at = now() - interval '15 days' where order_id = $1`,
      [o.order_id],
    );
    await expect(
      request(o.order_id, [{ order_item_id: items[0]!.id, qty: 1 }], 'not_liked'),
    ).rejects.toThrow(/window_expired/);

    const [v] = await variants('muslin-gomlek-etek', 1);
    const fresh = await paidOrder(user(alice), [{ variant_id: v!, qty: 1 }]);
    const fd = (await detail(user(alice), fresh.order_id))!;
    await expect(
      request(fresh.order_id, [{ order_item_id: fd.items[0]!.id, qty: 1 }], 'not_liked'),
    ).rejects.toThrow(/not_delivered/);
  });
});

describe('değerlendirme', () => {
  const submit = (who: ReturnType<typeof user>, slug: string) =>
    as(
      db,
      who,
      async (tx) =>
        (
          await tx.query<{ id: string }>(
            `select submit_review($1, 5, 'Çok yumuşak ve tam beden geldi.', 'true_to_size', null, '3-6m', 62, 6.1) as id`,
            [slug],
          )
        ).rows[0]!.id,
      { commit: true },
    );

  it('teslim alınmış üründe doğrulanmış satın alma; moderasyona düşer; ikinci kez yazılamaz', async () => {
    const id = await submit(user(alice), 'muslin-askili-takim');
    const r = await db.query<{ is_verified_purchase: boolean; status: string }>(
      'select is_verified_purchase, status from reviews where id = $1',
      [id],
    );
    expect(r.rows[0]).toEqual({ is_verified_purchase: true, status: 'pending' });
    await expect(submit(user(alice), 'muslin-askili-takim')).rejects.toThrow(/already_reviewed/);
  });

  it('satın almamış kullanıcı doğrulanmamış yorum yazar; misafir yazamaz', async () => {
    const id = await submit(user(bob), 'nakisli-muslin-elbise');
    const r = await db.query<{ v: boolean }>(
      'select is_verified_purchase as v from reviews where id = $1',
      [id],
    );
    expect(r.rows[0]!.v).toBe(false);
    await expect(
      as(db, anon, (tx) =>
        tx.query(
          `select submit_review('nakisli-muslin-elbise', 5, 'Çok güzel bir elbise.', 'true_to_size')`,
        ),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('sipariş detayında ürün fotoğrafı', () => {
  it('kalem, sipariş anındaki ürün fotoğrafını döndürür (çizim yok)', async () => {
    const [v] = await variants('muslin-tulum', 1);
    const o = await paidOrder(user(alice), [{ variant_id: v!, qty: 1 }]);
    const d = await detail(user(alice), o.order_id);
    const img = d!.items[0]!.image_url;
    expect(img).toMatch(/^https:\/\/.+\.webp$/);
    const first = (
      await db.query<{ url: string }>(
        `select i.url from product_images i join products p on p.id = i.product_id
         where p.slug = 'muslin-tulum' order by i.sort_order limit 1`,
      )
    ).rows[0]!.url;
    expect(img).toBe(first);
  });
});

describe('misafir sipariş sorgusu', () => {
  it('sipariş no + e-posta ile erişim; yanlış e-postayla erişim yok', async () => {
    const [v] = await variants('yenidogan-zibin-seti', 1);
    // Misafir ödeme kapatıldı (giriş zorunlu); sorgu ekranı ondan önce verilmiş misafir siparişleri
    // içindir. Eski kayıt, anonim role kapalı API yerine veritabanı sahibi olarak oluşturulur.
    const o = await legacyGuestPaidOrder([{ variant_id: v!, qty: 1 }], 'Misafir@Demo.test');
    const found = await as(
      db,
      anon,
      async (tx) =>
        (
          await tx.query<{ r: { order_id: string; access_token: string } | null }>(
            'select lookup_guest_order($1, $2) as r',
            [o.order_no.toLowerCase(), 'misafir@demo.test'],
          )
        ).rows[0]!.r,
    );
    expect(found?.order_id).toBe(o.order_id);
    expect((await detail(anon, o.order_id, found!.access_token))!.order_no).toBe(o.order_no);

    const wrong = await as(
      db,
      anon,
      async (tx) =>
        (
          await tx.query<{ r: unknown }>('select lookup_guest_order($1, $2) as r', [
            o.order_no,
            'baskasi@demo.test',
          ])
        ).rows[0]!.r,
    );
    expect(wrong).toBeNull();
  });
});
