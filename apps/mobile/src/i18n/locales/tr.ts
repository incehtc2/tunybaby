/**
 * Türkçe metinler (başlangıç dili, spec §0). Ton: premium, kısa, ünlemsiz (spec §18).
 * Ekranda sabit metin bırakılmaz; her metin buradan gelir (spec §16.3).
 */
const tr = {
  common: {
    demo: 'Demo',
    demoNotice: 'Bu bir portfolyo demosudur. Ürünler, fiyatlar ve siparişler örnektir.',
    retry: 'Tekrar dene',
    cancel: 'Vazgeç',
    continue: 'Devam et',
    save: 'Kaydet',
    close: 'Kapat',
    loading: 'Yükleniyor',
    back: 'Geri',
    or: 'veya',
    comingInPhase: 'Bu bölüm {{phase}} kapsamında hazırlanıyor.',
  },
  state: {
    offlineTitle: 'Bağlantı yok',
    offlineBody: 'İnternet bağlantını kontrol et. Kaydedilmiş içerik gösteriliyor.',
    offlineBanner: 'Çevrimdışısın',
    errorTitle: 'Bir sorun oluştu',
    errorBody: 'Şu an yüklenemedi. Biraz sonra tekrar dene.',
    emptyTitle: 'Henüz bir şey yok',
  },
  tabs: {
    discover: 'Keşfet',
    categories: 'Kategoriler',
    search: 'Arama',
    favorites: 'Favoriler',
    account: 'Hesabım',
  },
  placeholder: {
    discoverTitle: 'Keşfet yakında',
    categoriesTitle: 'Kategoriler yakında',
    searchTitle: 'Arama yakında',
    favoritesTitle: 'Henüz favorin yok',
    favoritesBody: 'Beğendiğin ürünleri kalp simgesiyle buraya ekleyebilirsin.',
  },
  auth: {
    welcome: 'Tuny Baby’ye hoş geldin',
    tagline: 'Küçük adımlar, büyük konforlar.',
    signIn: 'Giriş yap',
    signUp: 'Hesap oluştur',
    signOut: 'Çıkış yap',
    continueWithApple: 'Apple ile devam et',
    continueWithGoogle: 'Google ile devam et',
    continueWithPhone: 'Telefon ile devam et',
    continueAsGuest: 'Misafir olarak devam et',
    socialUnavailable: 'Bu giriş yöntemi demo ortamında henüz etkin değil.',
    email: 'E-posta',
    password: 'Şifre',
    fullName: 'Ad soyad',
    forgotPassword: 'Şifremi unuttum',
    noAccount: 'Hesabın yok mu?',
    haveAccount: 'Zaten hesabın var mı?',
    kvkkConsent: 'KVKK aydınlatma metnini okudum, kişisel verilerimin işlenmesini kabul ediyorum.',
    kvkkLink: 'Aydınlatma metni',
    marketingConsent:
      'Kampanya ve yeniliklerden e-posta ile haberdar olmak istiyorum. (İsteğe bağlı)',
    passwordStrength: 'Şifre gücü: {{level}}',
    strength: ['Çok zayıf', 'Zayıf', 'Orta', 'İyi', 'Güçlü'],
    passwordHint: 'En az 8 karakter, harf ve rakam içermeli.',
    resetTitle: 'Şifreni sıfırla',
    resetBody: 'E-posta adresini yaz. Kayıtlı bir hesap varsa sıfırlama bağlantısı göndereceğiz.',
    resetSend: 'Bağlantı gönder',
    resetSent: 'Bu adrese kayıtlı bir hesap varsa sıfırlama bağlantısı gönderildi.',
    signUpCheckEmail: 'Hesabını doğrulamak için e-postana bir bağlantı gönderdik.',
    errors: {
      invalidCredentials: 'E-posta veya şifre hatalı.',
      emailNotConfirmed: 'E-posta adresin henüz doğrulanmadı. Gelen kutunu kontrol et.',
      rateLimited: 'Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar dene.',
      weakPassword: 'Şifre yeterince güçlü değil.',
      network: 'Bağlantı kurulamadı. İnternetini kontrol et.',
      unknown: 'Beklenmeyen bir hata oluştu. Tekrar dene.',
    },
  },
  account: {
    guestTitle: 'Misafir olarak geziyorsun',
    guestBody: 'Siparişlerini takip etmek ve favorilerini saklamak için giriş yap.',
    greeting: 'Merhaba {{name}}',
    greetingNoName: 'Merhaba',
    appearance: 'Görünüm',
    themeSystem: 'Sistem',
    themeLight: 'Açık',
    themeDark: 'Koyu',
    privacy: 'Gizlilik ve KVKK',
    deleteAccount: 'Hesabımı sil',
    deleteTitle: 'Hesabını silmek istiyor musun?',
    deleteBody:
      'Bu işlem geri alınamaz. Profilin, adreslerin, çocuk profillerin ve favorilerin kalıcı olarak silinir. Yasal saklama zorunluluğu olan fatura kayıtları anonim olarak tutulur.',
    deleteConfirmLabel: 'Onaylamak için SİL yaz',
    deleteConfirmWord: 'SİL',
    deleteConfirm: 'Hesabı kalıcı olarak sil',
    deleted: 'Hesabın silindi.',
    version: 'Sürüm {{version}} · {{env}}',
  },
  validation: {
    required: 'Bu alan zorunlu.',
    email: 'Geçerli bir e-posta adresi yaz.',
    passwordMin: 'Şifre en az 8 karakter olmalı.',
    passwordMax: 'Şifre en fazla 72 karakter olabilir.',
    passwordLetter: 'Şifre en az bir harf içermeli.',
    passwordDigit: 'Şifre en az bir rakam içermeli.',
    nameMin: 'Adını en az 2 harfle yaz.',
    kvkkRequired: 'Devam etmek için aydınlatma metnini onaylaman gerekiyor.',
    phone: 'Geçerli bir cep telefonu numarası yaz.',
    otp: 'Kod 6 haneli olmalı.',
  },
  size: {
    '0-3m': '0–3 ay',
    '3-6m': '3–6 ay',
    '6-9m': '6–9 ay',
    '9-12m': '9–12 ay',
    '12-18m': '12–18 ay',
    '18-24m': '18–24 ay',
    '2-3y': '2–3 yaş',
  },
  a11y: {
    sizeOption: 'Beden {{size}}, {{status}}',
    inStock: 'stokta',
    lowStock: 'son {{count}} adet',
    outOfStock: 'stokta yok, gelince haber ver',
    selected: 'seçili',
    quantity: 'Adet: {{count}}',
    increase: 'Adedi artır',
    decrease: 'Adedi azalt',
    price: 'Fiyat {{price}}',
    salePrice: 'İndirimli fiyat {{price}}, önceki fiyat {{old}}',
    passwordShow: 'Şifreyi göster',
    passwordHide: 'Şifreyi gizle',
  },
  badge: {
    new: 'Yeni',
    sale: '%{{percent}} indirim',
    lowStock: 'Son {{count}} adet',
    soldOut: 'Tükendi',
  },
  devShowcase: {
    title: 'Bileşen kütüphanesi',
  },
} as const;

export default tr;

/** Diğer diller aynı şekle uymak zorundadır (eksik anahtar derleme hatası verir). */
type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends readonly string[]
      ? readonly string[]
      : DeepStringify<T[K]>;
};
export type Translation = DeepStringify<typeof tr>;
