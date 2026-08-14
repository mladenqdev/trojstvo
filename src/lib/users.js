/**
 * Centralized user list for Trojstvo app
 * All three users of the private music forum
 *
 * Names stay Latin in the database, login, @mentions and analytics keys;
 * DISPLAY_NAMES is a presentation-only mapping to Cyrillic.
 */
export const ALLOWED_USERS = ['mladen', 'bogdan', 'dragan']

export const DISPLAY_NAMES = {
  mladen: 'Младен',
  bogdan: 'Богдан',
  dragan: 'Драган',
}

export function displayName(name) {
  if (!name) return name
  return DISPLAY_NAMES[name.toLowerCase()] || name
}
