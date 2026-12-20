import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { anon, as, createDb, createUser, user } from './harness';

let db: PGlite;
let alice: string; // müşteri
let bob: string; // müşteri
let support: string; // müşteri hizmetleri
let warehouse: string; // depo
let activeProduct: string;
let variantId: string;

const ADDRESS = {
  title: 'Ev',
  full_name: 'Alice Demo',
  phone: '+905321234567',
  city: 'İstanbul',
  district: 'Kadıköy',
  address_line: 'Demo sokak 1',
};

beforeAll(async () => {
  db = await createDb();
  alice = await createUser(db, 'alice@demo.test', {
    full_name: 'Alice Demo',
    kvkk_accepted: true,
    marketing_consent: false,
  });
  bob = await createUser(db, 'bob@demo.test', { full_name: 'Bob Demo', kvkk_accepted: true });
  support = await createUser(db, 'support@demo.test');
  warehouse = await createUser(db, 'warehouse@demo.test');
  await db.query(
    `insert into staff_roles (user_id, role) values ($1, 'support'), ($2, 'warehouse')`,
    [support, warehouse],
  );

  // Katalog fikstürü (süper kullanıcı = migration/servis rolü gibi)
  const cat = await db.query<{ id: string }>(
    `insert into categories (slug, name_tr) values ('unisex-bebek-body', 'Body') returning id`,
  );
  const catId = cat.rows[0]!.id;
  const p = await db.query<{ id: string }>(
    `insert into products (slug, name, description, category_id, fabric_composition, closure_type, wash_temp_c, price_kurus, is_active)
     values ('organik-pamuk-body', 'Organik pamuk body', 'Demo', $1, '%100 organik pamuk', 'snap', 30, 34990, true),
            ('taslak-urun', 'Taslak ürün', 'Demo', $1, 'pamuk', 'none', 30, 10000, false)
     returning id`,
    [catId],
  );
  activeProduct = p.rows[0]!.id;
  const color = await db.query<{ id: string }>(
    `insert into product_colors (product_id, name, hex) values ($1, 'Buz mavisi', '#CFE3EE') returning id`,
    [activeProduct],
  );
  const v = await db.query<{ id: string }>(
    `insert into product_variants (product_id, color_id, sku, size, stock_qty)
     values ($1, $2, 'TB-BODY01-MAV-0-3M', '0-3m', 1) returning id`,
    [activeProduct, color.rows[0]!.id],
  );
  variantId = v.rows[0]!.id;

  await as(
    db,
    user(alice),
    (tx) =>
      tx.query(
        `insert into addresses (user_id, title, full_name, phone, city, district, address_line)
     values ($1, $2, $3, $4, $5, $6, $7)`,
        [alice, ...Object.values(ADDRESS)],
      ),
    { commit: true },
  );
  await as(
    db,
    user(alice),
    (tx) =>
      tx.query(
        `insert into child_profiles (parent_id, nickname, birth_year, birth_month) values ($1, 'Minik', 2025, 6)`,
        [alice],
      ),
    { commit: true },
  );
});

describe('kayıt tetikleyicisi', () => {
  it('profil ve KVKK rıza kaydı oluşur, pazarlama izni kapalı kalır', async () => {
    const r = await db.query<{ full_name: string; kvkk: boolean; marketing: boolean }>(
      `select full_name, kvkk_consent_at is not null as kvkk, marketing_consent_at is not null as marketing
       from profiles where id = $1`,
      [alice],
    );
    expect(r.rows[0]).toEqual({ full_name: 'Alice Demo', kvkk: true, marketing: false });
    const ev = await db.query(`select consent from consent_events where user_id = $1`, [alice]);
    expect(ev.rows).toEqual([{ consent: 'kvkk' }]);
  });

  it('metadata olmadan (sosyal giriş) profil oluşur, KVKK boş kalır', async () => {
    const r = await db.query<{ kvkk_consent_at: unknown }>(
      `select kvkk_consent_at from profiles where id = $1`,
      [support],
    );
    expect(r.rows[0]?.kvkk_consent_at).toBeNull();
  });
});

describe('kullanıcı verisi izolasyonu', () => {
  it('Bob, Alice’in adres ve çocuk profillerini göremez', async () => {
    const res = await as(db, user(bob), async (tx) => ({
      addresses: (await tx.query('select * from addresses')).rows.length,
      children: (await tx.query('select * from child_profiles')).rows.length,
      profiles: (await tx.query('select id from profiles')).rows,
    }));
    expect(res).toEqual({ addresses: 0, children: 0, profiles: [{ id: bob }] });
  });

  it('Bob, Alice adına adres ekleyemez', async () => {
    await expect(
      as(db, user(bob), (tx) =>
        tx.query(
          `insert into addresses (user_id, title, full_name, phone, city, district, address_line)
         values ($1, $2, $3, $4, $5, $6, $7)`,
          [alice, ...Object.values(ADDRESS)],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it('müşteri hizmetleri adresi görür ama çocuk profillerini göremez (spec §9)', async () => {
    const res = await as(db, user(support), async (tx) => ({
      addresses: (await tx.query('select * from addresses')).rows.length,
      children: (await tx.query('select * from child_profiles')).rows.length,
    }));
    expect(res).toEqual({ addresses: 1, children: 0 });
  });

  it('anonim kullanıcı kişisel veri göremez', async () => {
    const res = await as(db, anon, async (tx) => ({
      profiles: (await tx.query('select * from profiles')).rows.length,
      addresses: (await tx.query('select * from addresses')).rows.length,
    }));
    expect(res).toEqual({ profiles: 0, addresses: 0 });
  });
});

describe('rıza yönetimi', () => {
  it('rıza alanı doğrudan güncellenemez', async () => {
    await expect(
      as(db, user(alice), (tx) =>
        tx.query(`update profiles set marketing_consent_at = now() where id = $1`, [alice]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it('ad güncellenebilir', async () => {
    const n = await as(db, user(alice), async (tx) => {
      await tx.query(`update profiles set full_name = 'Alice Yeni' where id = $1`, [alice]);
      return (await tx.query<{ full_name: string }>('select full_name from profiles')).rows[0]
        ?.full_name;
    });
    expect(n).toBe('Alice Yeni');
  });

  it('set_consent geçmiş kaydı yazar; çocuk verisi rızası geri çekilince profiller silinir', async () => {
    const res = await as(db, user(alice), async (tx) => {
      await tx.query(`select set_consent('marketing', true)`);
      await tx.query(`select set_consent('child_data', false)`);
      return {
        marketing: (
          await tx.query<{ v: boolean }>(
            'select marketing_consent_at is not null as v from profiles',
          )
        ).rows[0]?.v,
        children: (await tx.query('select * from child_profiles')).rows.length,
        events: (
          await tx.query<{ consent: string; granted: boolean }>(
            `select consent, granted from consent_events order by id`,
          )
        ).rows,
      };
    });
    expect(res.marketing).toBe(true);
    expect(res.children).toBe(0);
    expect(res.events).toEqual([
      { consent: 'kvkk', granted: true },
      { consent: 'marketing', granted: true },
      { consent: 'child_data', granted: false },
    ]);
  });
});

describe('katalog', () => {
  it('anonim kullanıcı yalnızca aktif ürünü görür', async () => {
    const rows = await as(
      db,
      anon,
      async (tx) => (await tx.query('select slug from products')).rows,
    );
    expect(rows).toEqual([{ slug: 'organik-pamuk-body' }]);
  });

  it('müşteri ürün fiyatını değiştiremez', async () => {
    const changed = await as(
      db,
      user(alice),
      async (tx) =>
        (await tx.query(`update products set price_kurus = 1 where id = $1`, [activeProduct]))
          .affectedRows,
    );
    expect(changed).toBe(0);
  });

  it('depo rolü stoğu günceller ama fiyatı güncelleyemez', async () => {
    const stock = await as(
      db,
      user(warehouse),
      async (tx) =>
        (await tx.query(`update product_variants set stock_qty = 5 where id = $1`, [variantId]))
          .affectedRows,
    );
    expect(stock).toBe(1);
    await expect(
      as(db, user(warehouse), (tx) =>
        tx.query(`update product_variants set price_override_kurus = 1 where id = $1`, [variantId]),
      ),
    ).rejects.toThrow(/warehouse_role_can_only_update_stock/);
  });

  it('ürün değişiklikleri denetim kaydına yazılır; müşteri denetim kaydını okuyamaz', async () => {
    await db.query(`update products set name = 'Organik pamuk body v2' where id = $1`, [
      activeProduct,
    ]);
    const log = await db.query(
      `select action from audit_logs where entity = 'products' and entity_id = $1`,
      [activeProduct],
    );
    expect(log.rows).toContainEqual({ action: 'update' });
    const seen = await as(
      db,
      user(alice),
      async (tx) => (await tx.query('select * from audit_logs')).rows.length,
    );
    expect(seen).toBe(0);
  });
});

describe('sipariş ve stok güvenliği (spec §3.2, §17)', () => {
  it('istemci sipariş oluşturamaz', async () => {
    await expect(
      as(db, user(alice), (tx) =>
        tx.query(
          `insert into orders (user_id, subtotal_kurus, grand_total_kurus, idempotency_key, shipping_address_snapshot)
         values ($1, 100, 100, gen_random_uuid(), '{}')`,
          [alice],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it('son adet için iki eşzamanlı düşümden yalnızca biri başarılı olur', async () => {
    await db.query(`update product_variants set stock_qty = 1 where id = $1`, [variantId]);
    const decrement = `update product_variants set stock_qty = stock_qty - 1
                       where id = $1 and stock_qty >= 1 returning stock_qty`;
    const first = await db.query(decrement, [variantId]);
    const second = await db.query(decrement, [variantId]);
    expect(first.rows).toEqual([{ stock_qty: 0 }]);
    expect(second.rows).toEqual([]);
    // Koşulsuz düşüm bile CHECK kısıtına takılır
    await expect(
      db.query(`update product_variants set stock_qty = stock_qty - 1 where id = $1`, [variantId]),
    ).rejects.toThrow(/stock_qty_check/);
  });

  it('sipariş toplamı tutarsızsa reddedilir', async () => {
    await expect(
      db.query(
        `insert into orders (subtotal_kurus, shipping_kurus, grand_total_kurus, idempotency_key, shipping_address_snapshot, guest_email)
         values (1000, 4900, 1000, gen_random_uuid(), '{}', 'misafir@demo.test')`,
      ),
    ).rejects.toThrow(/orders_check/);
  });
});

describe('yetki yükseltme', () => {
  it('müşteri kendine yönetici rolü veremez', async () => {
    await expect(
      as(db, user(alice), (tx) =>
        tx.query(`insert into staff_roles (user_id, role) values ($1, 'admin')`, [alice]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it('kullanıcı yorumu onaylı veya doğrulanmış olarak ekleyemez', async () => {
    await expect(
      as(db, user(alice), (tx) =>
        tx.query(
          `insert into reviews (product_id, user_id, rating, status) values ($1, $2, 5, 'approved')`,
          [activeProduct, alice],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

describe('hesap silme (spec §17)', () => {
  it('kişisel veriler silinir, sipariş anonimleşerek kalır', async () => {
    const order = await db.query<{ id: string }>(
      `insert into orders (user_id, subtotal_kurus, grand_total_kurus, idempotency_key, shipping_address_snapshot)
       values ($1, 34990, 34990, gen_random_uuid(), '{"city":"İstanbul"}') returning id`,
      [bob],
    );
    await as(
      db,
      user(bob),
      (tx) =>
        tx.query(`insert into favorites (user_id, product_id) values ($1, $2)`, [
          bob,
          activeProduct,
        ]),
      { commit: true },
    );

    await as(db, user(bob), (tx) => tx.query('select delete_my_account()'), { commit: true });

    const counts = await db.query<Record<string, number>>(
      `select (select count(*)::int from auth.users where id = $1) as users,
              (select count(*)::int from profiles where id = $1) as profiles,
              (select count(*)::int from favorites where user_id = $1) as favorites,
              (select count(*)::int from consent_events where user_id = $1) as consents`,
      [bob],
    );
    expect(counts.rows[0]).toEqual({ users: 0, profiles: 0, favorites: 0, consents: 0 });
    const o = await db.query(`select user_id from orders where id = $1`, [order.rows[0]!.id]);
    expect(o.rows).toEqual([{ user_id: null }]);
  });

  it('anonim kullanıcı hesap silme fonksiyonunu çağıramaz', async () => {
    await expect(as(db, anon, (tx) => tx.query('select delete_my_account()'))).rejects.toThrow(
      /permission denied/,
    );
  });
});
