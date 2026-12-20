/** Katalog enum'ları. Veritabanındaki Postgres enum'larıyla birebir aynıdır (supabase/migrations). */

export const CLOSURE_TYPES = ['snap', 'zipper', 'button', 'back_closure', 'none'] as const;
export type ClosureType = (typeof CLOSURE_TYPES)[number];

export const FIT_TYPES = ['slim', 'regular', 'relaxed'] as const;
export type FitType = (typeof FIT_TYPES)[number];

export const GENDERS = ['girl', 'boy', 'unisex'] as const;
export type Gender = (typeof GENDERS)[number];

export const SAFETY_TAGS = ['skin_friendly', 'organic', 'buttonless'] as const;
export type SafetyTag = (typeof SAFETY_TAGS)[number];

/** Bakım sembolleri (spec §1.1: ikonlu bakım talimatı). */
export const CARE_CODES = [
  'wash_30',
  'wash_40',
  'wash_60',
  'hand_wash',
  'no_bleach',
  'tumble_low',
  'no_tumble',
  'iron_low',
  'no_iron',
  'dry_flat',
] as const;
export type CareCode = (typeof CARE_CODES)[number];

export const WASH_TEMPS = [30, 40, 60] as const;
