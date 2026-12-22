/* ═══════════════════════════════════════════════════════════════
   Firestore collection names — the one place they are written down.

   Each comes from .env, so another client or a staging project can
   point at different collections without touching code. An unset (or
   blank) variable falls back to the name this app has always used, so
   an existing .env keeps working.
   ═══════════════════════════════════════════════════════════════ */

const env = (value, fallback) => (String(value ?? '').trim() || fallback);

export const COLLECTIONS = {
  /** root: one document per layout — maps/{mapId} */
  maps: env(import.meta.env.VITE_COLLECTION_MAPS, 'maps'),

  /** root: employees / admins who can sign in */
  users: env(import.meta.env.VITE_COLLECTION_USERS, 'Matoshree_user'),

  /** root: booking forms, the quotations shown in the employee's list */
  quotations: env(import.meta.env.VITE_COLLECTION_QUOTATIONS, 'Matoshree_booking_forms'),

  /** under a map: plots — maps/{mapId}/plots. Tried first when the
      plot source is discovered (see firebase/mapRepo.js). */
  plots: env(import.meta.env.VITE_COLLECTION_PLOTS, 'plots'),

  /** under a map: quotations saved from the plan viewer */
  mapQuotations: env(import.meta.env.VITE_COLLECTION_MAP_QUOTATIONS, 'quotations'),

  /** under a map: site photos — maps/{mapId}/gallery */
  gallery: env(import.meta.env.VITE_COLLECTION_GALLERY, 'gallery'),

  /** root: customer site visit logs & schedules */
  siteVisits: env(import.meta.env.VITE_COLLECTION_SITE_VISITS, 'saibuilder_site_visits'),
};
