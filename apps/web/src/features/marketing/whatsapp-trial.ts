import { brand } from "@/lib/brand";

const DEFAULT_MESSAGE = "Hello ILMOFAHM — I would like to start a free trial for our school.";

/** Public WhatsApp deep link for marketing CTAs. Override with NEXT_PUBLIC_WHATSAPP_TRIAL_URL when ready. */
export function getWhatsAppTrialHref(): string {
  const fromEnv = process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  const text = encodeURIComponent(DEFAULT_MESSAGE);
  return `https://wa.me/${brand.contactPhoneWhatsAppE164}?text=${text}`;
}
