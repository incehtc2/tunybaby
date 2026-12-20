-- =====================================================================
-- Kimlik doğrulama tetikleyicileri, yetki yardımcıları, hesap silme, rıza yönetimi
-- Tüm SECURITY DEFINER fonksiyonlar boş search_path ile çalışır (şema enjeksiyonuna karşı).
-- =====================================================================

-- Personel rolü kontrolü. RLS politikalarında kullanılır.
create or replace function public.has_staff_role(variadic roles public.staff_role[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.staff_roles sr
    where sr.user_id = auth.uid() and sr.role = any (roles)
  );
$$;

-- Yeni kullanıcı → profil + rıza kayıtları.
-- Kayıt formu (spec §5.1) metadata gönderir: full_name, kvkk_accepted, marketing_consent.
-- Apple/Google girişinde metadata gelmez; uygulama kvkk_consent_at boşsa rıza ekranını gösterir.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  kvkk boolean := coalesce((meta ->> 'kvkk_accepted')::boolean, false);
  marketing boolean := coalesce((meta ->> 'marketing_consent')::boolean, false);
begin
  insert into public.profiles (id, full_name, kvkk_consent_at, marketing_consent_at, notify_campaigns)
  values (
    new.id,
    nullif(left(trim(coalesce(meta ->> 'full_name', meta ->> 'name', '')), 80), ''),
    case when kvkk then now() end,
    case when marketing then now() end,
    marketing
  );

  if kvkk then
    insert into public.consent_events (user_id, consent, granted) values (new.id, 'kvkk', true);
  end if;
  if marketing then
    insert into public.consent_events (user_id, consent, granted) values (new.id, 'marketing', true);
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rıza ver / geri çek (spec §5.11 açık rıza yönetimi). Profil alanı + değişmez geçmiş kaydı.
create or replace function public.set_consent(p_consent public.consent_type, p_granted boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ts timestamptz := case when p_granted then now() end;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  update public.profiles set
    kvkk_consent_at = case when p_consent = 'kvkk' then ts else kvkk_consent_at end,
    marketing_consent_at = case when p_consent = 'marketing' then ts else marketing_consent_at end,
    notify_campaigns = case when p_consent = 'marketing' then p_granted else notify_campaigns end,
    personalized_ads_consent_at = case when p_consent = 'personalized_ads' then ts else personalized_ads_consent_at end
  where id = uid;

  -- Çocuk verisi rızası geri çekilirse çocuk profilleri tamamen silinir (spec §9).
  if p_consent = 'child_data' and not p_granted then
    delete from public.child_profiles where parent_id = uid;
  end if;

  insert into public.consent_events (user_id, consent, granted) values (uid, p_consent, p_granted);
end $$;

-- Hesap silme (spec §5.11, §9, §17). Geri alınamaz.
-- auth.users silinince profil, adres, çocuk profili, favori, sepet, bildirim vb. CASCADE ile silinir.
-- Siparişler yasal saklama (fatura) gereği kalır ama user_id NULL olur (anonimleşir).
-- TODO(spec): Yasal saklama süresi dolan sipariş adres snapshot'larının temizlenmesi için zamanlanmış görev (Faz 6).
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  insert into public.audit_logs (actor_id, action, entity, entity_id)
  values (uid, 'account_deleted', 'auth.users', uid::text);

  delete from auth.users where id = uid;
end $$;

-- Fonksiyon yetkileri: varsayılan PUBLIC execute kaldırılır.
revoke execute on function public.has_staff_role(public.staff_role[]) from public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_consent(public.consent_type, boolean) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.has_staff_role(public.staff_role[]) to anon, authenticated;
grant execute on function public.set_consent(public.consent_type, boolean) to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------
-- Denetim kaydı (spec §9, §11): kritik tablolardaki her değişiklik
-- ---------------------------------------------------------------------
create or replace function public.audit_trigger()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  rec_id text;
begin
  rec_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id', to_jsonb(new) ->> 'user_id', to_jsonb(old) ->> 'user_id');
  insert into public.audit_logs (actor_id, action, entity, entity_id, diff)
  values (
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    rec_id,
    case tg_op
      when 'INSERT' then jsonb_build_object('new', to_jsonb(new))
      when 'DELETE' then jsonb_build_object('old', to_jsonb(old))
      else jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new))
    end
  );
  return coalesce(new, old);
end $$;
revoke execute on function public.audit_trigger() from public, anon, authenticated;

create trigger audit_products after insert or update or delete on public.products
  for each row execute function public.audit_trigger();
create trigger audit_product_variants after insert or update or delete on public.product_variants
  for each row execute function public.audit_trigger();
create trigger audit_orders after update or delete on public.orders
  for each row execute function public.audit_trigger();
create trigger audit_coupons after insert or update or delete on public.coupons
  for each row execute function public.audit_trigger();
create trigger audit_banners after insert or update or delete on public.banners
  for each row execute function public.audit_trigger();
create trigger audit_staff_roles after insert or update or delete on public.staff_roles
  for each row execute function public.audit_trigger();
create trigger audit_store_settings after update on public.store_settings
  for each row execute function public.audit_trigger();
