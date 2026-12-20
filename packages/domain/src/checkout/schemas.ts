import { z } from 'zod';
import { emailSchema, trPhoneSchema } from '../auth/schemas';
import { expiryValid, luhnValid, digitsOnly } from './payment';
import { isProvince } from './provinces';

/**
 * Ödeme formu şemaları (spec §5.8). Hata mesajları i18n anahtarıdır.
 */

export const addressSchema = z.object({
  title: z.string().trim().min(1, 'validation.required').max(40),
  fullName: z.string().trim().min(3, 'validation.nameMin').max(80),
  // Telefon zorunlu (kurye için, spec §5.8)
  phone: trPhoneSchema,
  city: z.string().refine(isProvince, 'validation.city'),
  district: z.string().trim().min(2, 'validation.district').max(60),
  addressLine: z.string().trim().min(10, 'validation.addressLine').max(250),
});
export type AddressInput = z.input<typeof addressSchema>;
export type Address = z.output<typeof addressSchema>;

export const guestContactSchema = z.object({ email: emailSchema });

/** Kart formu: yalnızca istemcide doğrulama; değerler saklanmaz (spec §9). */
export const cardSchema = z.object({
  holder: z.string().trim().min(3, 'validation.cardHolder').max(60),
  number: z.string().transform(digitsOnly).refine(luhnValid, 'validation.cardNumber'),
  expiry: z.string().refine((v) => expiryValid(v), 'validation.cardExpiry'),
  cvc: z.string().regex(/^\d{3,4}$/, 'validation.cardCvc'),
});
export type CardInput = z.input<typeof cardSchema>;

/** Özet ve onay (spec §5.8 adım 5): KVKK ve mesafeli satış sözleşmesi zorunlu. */
export const legalConsentSchema = z.object({
  distanceSales: z.literal(true, { message: 'validation.distanceSalesRequired' }),
  preInformation: z.literal(true, { message: 'validation.preInformationRequired' }),
});

export const giftNoteSchema = z.string().trim().max(300, 'validation.giftNoteMax');
