/** The contact form's Location choices, which sort leads by area (in the email's subject). */
export const CONTACT_LOCATIONS = ["Sydney", "Melbourne", "Gold Coast", "Other"] as const;

export function isContactLocation(value: unknown): value is (typeof CONTACT_LOCATIONS)[number] {
  return CONTACT_LOCATIONS.includes(value as (typeof CONTACT_LOCATIONS)[number]);
}
