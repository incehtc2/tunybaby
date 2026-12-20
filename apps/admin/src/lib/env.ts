/** Ortam değişkenleri. Eksikse açık bir hata verir (sessizce boş istemci oluşturulmaz). */
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Eksik ortam değişkeni: ${name} (apps/admin/.env.example)`);
  return value;
}

export const env = {
  supabaseUrl: required('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: required(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
};
