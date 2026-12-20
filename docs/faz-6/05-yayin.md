# Faz 6 · Yayın adımları

Spec §1.2: panel ve tanıtım sayfası Vercel'de, kod GitHub'da, mobil Expo hesabında (kullanıcının
hesapları). Aşağıdaki adımlar hesap sahibinin yapacağı işlemlerdir.

## 1. Supabase

1. SQL Editor'de `supabase/migrations/*.sql` dosyalarını **ad sırasıyla** çalıştır, sonra `supabase/seed.sql`.
   (CLI kuruluysa: `supabase link` + `supabase db push`.)
2. Auth → URL Configuration: Site URL ve yönlendirme adreslerine panel adresini ekle.
3. İlk yöneticiyi ata (README "Kurulum").
4. `01-guvenlik-taramasi.md` içindeki elle kontrol listesi.

## 2. Yönetim paneli (Vercel)

1. Vercel → New Project → GitHub `inceHTC/tunybaby` deposu.
2. **Root Directory:** `apps/admin`. Framework: Next.js (otomatik). Vercel pnpm çalışma alanını algılar;
   kurulum komutu kökte çalışır (`pnpm install`).
3. **Environment Variables** (Production + Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (secret anahtar değil)
4. Deploy. Önizleme dağıtımları için Vercel "Deployment Protection" açık kalsın.
5. Kontrol: oturumsuz ana sayfa `/login`'e yönlenir; yanıt başlıklarında `Content-Security-Policy` var.

## 3. Mobil (EAS)

Yapılandırma ve preview build adımları mobil oturumun belgesindedir
(`07-mobil-erisilebilirlik-performans.md` ve `apps/mobile/eas.json`).

## 4. Yayın sonrası

- Supabase loglarında `forbidden` / `permission denied` artışı izlenir (yetkisiz deneme).
- Panelde haftalık denetim kaydı kontrolü (kişisel veri erişimleri).
- Bağımlılık taraması (`pnpm audit`) ayda bir.
