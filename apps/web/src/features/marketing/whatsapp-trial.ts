const DEFAULT_PHONE_E164 = "923000000000";
const DEFAULT_MESSAGE =
  "Hello ILMOFAHM — I would like to start a free trial for our school.";

/** Public WhatsApp deep link for marketing CTAs (configure in env before launch). */
export function getWhatsAppTrialHref(): string {
  const fromEnv = process.env.NEXT_PUBLIC_WHATSAPP_TRIAL_URL?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  const text = encodeURIComponent(DEFAULT_MESSAGE);
  return `https://wa.me/${DEFAULT_PHONE_E164}?text=${text}`;
}
