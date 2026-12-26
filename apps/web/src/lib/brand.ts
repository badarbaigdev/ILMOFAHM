/**
 * Canonical ILMOFAHM product copy.
 * Keep in sync with docs/00-brand-and-product.md.
 */
export const brand = {
  institutionalLabel: "INSTITUTIONAL TECHNOLOGY",
  productName: "ILMOFAHM",
  tagline: "One system. Every institution.",
  descriptor: "Centralized school and academy management, designed for complete institutional visibility.",
  /** Public inbox for sales, support, and inbound forms (also Design studio email footer default). */
  contactEmail: "ilmofahm@gmail.com",
  contactAddress: "DHA, Lahore, Pakistan",
  /** Fictitious Lahore mobile for marketing until a production line is assigned. */
  contactPhone: "+92 300 812 4567",
  /** Digits only, for WhatsApp wa.me links (no +). */
  contactPhoneWhatsAppE164: "923008124567",
} as const;

export type Brand = typeof brand;
