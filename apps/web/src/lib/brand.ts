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
} as const;

export type Brand = typeof brand;
