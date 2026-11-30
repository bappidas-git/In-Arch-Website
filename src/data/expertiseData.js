/* ============================================
   expertiseData — adapter over services.js (prompt 15, owner decision D-02)
   --------------------------------------------
   The admin's "Interested In" filter (src/admin/pages/LeadManagement.jsx,
   frozen) imports `expertiseTitles` from this path. It now names the seven
   services the enquiry form sends, in order; the admin appends "Something
   else" and any other value found in stored leads itself. Nothing else
   imports this module: the public site reads src/data/services.js directly.
   ============================================ */

export { services as expertiseAreas, serviceTitles as expertiseTitles } from './services';
export { default } from './services';
