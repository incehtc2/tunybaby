-- =====================================================================
-- Row Level Security (spec §3.3, §9)
-- İlke: her tabloda RLS açık. Kullanıcı yalnızca kendi verisini görür.
-- Sipariş, ödeme ve stok düşümü istemciden YAZILAMAZ; yalnızca sunucu (service_role / Edge Function).
-- `(select auth.uid())` kalıbı, satır başına yeniden değerlendirmeyi önler (performans).
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','staff_roles','consent_events','child_profiles','addresses',
    'categories','products','product_colors','product_variants','product_images','product_certificates',
    'size_guides','collections','collection_products',
    'reviews','review_photos','favorites','stock_alerts','carts','cart_items',
    'coupons','orders','order_items','shipments','returns','return_items',
    'banners','notifications','push_tokens','store_settings','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcı verileri
-- ---------------------------------------------------------------------
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_staff_role('admin', 'support'));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Rıza alanları yalnızca set_consent() ile değişir (geçmiş kaydı zorunlu).
revoke update on public.profiles from anon, authenticated;
grant update (full_name, birth_date, theme, locale) on public.profiles to authenticated;

create policy staff_roles_select on public.staff_roles for select to authenticated
  using (user_id = (select auth.uid()) or public.has_staff_role('admin'));
create policy staff_roles_admin_write on public.staff_roles for all to authenticated
  using (public.has_staff_role('admin')) with check (public.has_staff_role('admin'));

create policy consent_events_select on public.consent_events for select to authenticated
  using (user_id = (select auth.uid()) or public.has_staff_role('admin', 'support'));
-- Ekleme yalnızca set_consent()/handle_new_user() üzerinden (security definer).

-- Çocuk profilleri: yalnızca ebeveyn. Personel dahil kimse göremez (spec §9).
create policy child_profiles_owner on public.child_profiles for all to authenticated
  using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));

create policy addresses_owner on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy addresses_staff_read on public.addresses for select to authenticated
  using (public.has_staff_role('admin', 'support'));

-- ---------------------------------------------------------------------
-- Katalog: herkese açık okuma (yalnızca aktif), personel yazma
-- ---------------------------------------------------------------------
create policy categories_public_read on public.categories for select to anon, authenticated
  using (is_active or public.has_staff_role('admin', 'editor'));
create policy categories_staff_write on public.categories for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy products_public_read on public.products for select to anon, authenticated
  using (is_active or public.has_staff_role('admin', 'editor', 'warehouse', 'support'));
create policy products_staff_write on public.products for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

-- Ürüne bağlı tablolar: ürün görünürse görünür.
create policy product_colors_read on public.product_colors for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy product_colors_staff_write on public.product_colors for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy product_variants_read on public.product_variants for select to anon, authenticated
  using (
    (is_active and exists (select 1 from public.products p where p.id = product_id))
    or public.has_staff_role('admin', 'editor', 'warehouse')
  );
create policy product_variants_staff_write on public.product_variants for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));
-- Depo rolü yalnızca stok günceller (spec §11)
create policy product_variants_warehouse_stock on public.product_variants for update to authenticated
  using (public.has_staff_role('warehouse')) with check (public.has_staff_role('warehouse'));

create policy product_images_read on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy product_images_staff_write on public.product_images for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy product_certificates_read on public.product_certificates for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy product_certificates_staff_write on public.product_certificates for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy size_guides_read on public.size_guides for select to anon, authenticated using (true);
create policy size_guides_staff_write on public.size_guides for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy collections_read on public.collections for select to anon, authenticated
  using (
    (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
    or public.has_staff_role('admin', 'editor')
  );
create policy collections_staff_write on public.collections for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy collection_products_read on public.collection_products for select to anon, authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id));
create policy collection_products_staff_write on public.collection_products for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy banners_read on public.banners for select to anon, authenticated
  using (
    (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
    or public.has_staff_role('admin', 'editor')
  );
create policy banners_staff_write on public.banners for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

create policy store_settings_read on public.store_settings for select to anon, authenticated using (true);
create policy store_settings_admin_write on public.store_settings for update to authenticated
  using (public.has_staff_role('admin')) with check (public.has_staff_role('admin'));

-- ---------------------------------------------------------------------
-- Yorumlar
-- ---------------------------------------------------------------------
create policy reviews_read on public.reviews for select to anon, authenticated
  using (
    status = 'approved'
    or user_id = (select auth.uid())
    or public.has_staff_role('admin', 'editor', 'support')
  );
-- Kullanıcı yalnızca beklemede, doğrulanmamış yorum ekleyebilir; doğrulama sunucuda yapılır.
create policy reviews_insert_own on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and not is_verified_purchase);
create policy reviews_moderate on public.reviews for update to authenticated
  using (public.has_staff_role('admin', 'editor', 'support'))
  with check (public.has_staff_role('admin', 'editor', 'support'));

create policy review_photos_read on public.review_photos for select to anon, authenticated
  using (exists (select 1 from public.reviews r where r.id = review_id));
create policy review_photos_insert_own on public.review_photos for insert to authenticated
  with check (exists (
    select 1 from public.reviews r where r.id = review_id and r.user_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------
-- Favori, stok uyarısı, sepet, bildirim, push
-- ---------------------------------------------------------------------
create policy favorites_owner on public.favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy stock_alerts_owner on public.stock_alerts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy carts_owner on public.carts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy cart_items_owner on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

create policy notifications_owner_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_owner_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy push_tokens_owner on public.push_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Kupon: istemci listeleyemez (kod tahmini/kazıma engeli). Doğrulama Edge Function'da (§9 rate limit).
-- ---------------------------------------------------------------------
create policy coupons_staff on public.coupons for all to authenticated
  using (public.has_staff_role('admin', 'editor')) with check (public.has_staff_role('admin', 'editor'));

-- ---------------------------------------------------------------------
-- Sipariş: kullanıcı okur, YAZAMAZ (spec §3.2). Oluşturma Edge Function (service_role) ile.
-- ---------------------------------------------------------------------
create policy orders_read_own on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.has_staff_role('admin', 'warehouse', 'support'));
create policy orders_staff_update on public.orders for update to authenticated
  using (public.has_staff_role('admin', 'warehouse', 'support'))
  with check (public.has_staff_role('admin', 'warehouse', 'support'));

create policy order_items_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

create policy shipments_read on public.shipments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy shipments_staff_write on public.shipments for all to authenticated
  using (public.has_staff_role('admin', 'warehouse')) with check (public.has_staff_role('admin', 'warehouse'));

create policy returns_read on public.returns for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy returns_insert_own on public.returns for insert to authenticated
  with check (
    status = 'requested'
    and refund_kurus is null
    and exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  );
create policy returns_staff_update on public.returns for update to authenticated
  using (public.has_staff_role('admin', 'warehouse', 'support'))
  with check (public.has_staff_role('admin', 'warehouse', 'support'));

create policy return_items_read on public.return_items for select to authenticated
  using (exists (select 1 from public.returns r where r.id = return_id));
create policy return_items_insert_own on public.return_items for insert to authenticated
  with check (exists (
    select 1 from public.returns r join public.orders o on o.id = r.order_id
    where r.id = return_id and o.user_id = (select auth.uid()) and r.status = 'requested'
  ));

-- ---------------------------------------------------------------------
-- Denetim kaydı: yalnızca yönetici okur, kimse doğrudan yazamaz/silemez.
-- ---------------------------------------------------------------------
create policy audit_logs_admin_read on public.audit_logs for select to authenticated
  using (public.has_staff_role('admin'));
revoke insert, update, delete on public.audit_logs from anon, authenticated;
revoke insert, update, delete on public.consent_events from anon, authenticated;

-- Depo rolü varyantta yalnızca stok_qty değiştirebilir (RLS sütun ayırt etmez, tetikleyiciyle zorlanır).
create or replace function public.enforce_warehouse_stock_only()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null
     and public.has_staff_role('warehouse')
     and not public.has_staff_role('admin', 'editor')
     and (to_jsonb(new) - 'stock_qty' - 'updated_at') is distinct from (to_jsonb(old) - 'stock_qty' - 'updated_at')
  then
    raise exception 'warehouse_role_can_only_update_stock' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_warehouse_stock_only() from public, anon, authenticated;

create trigger product_variants_warehouse_guard before update on public.product_variants
  for each row execute function public.enforce_warehouse_stock_only();
