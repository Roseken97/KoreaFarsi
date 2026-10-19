/** No 0/O, 1/I/L: a code read out over the phone or typed from a screenshot should not be misread. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A new licence code, KF-XXXX-XXXX-XXXX (about 59 random bits). Matches the check on licences.code. */
export function generateLicenceCode() {
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join("");
  return `KF-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/** Persian and Arabic-Indic digits from a phone keyboard → ASCII, so "۲۳۴" is accepted. */
export const asciiDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
