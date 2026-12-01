/* ============================================
   setupProxy — the lead API under `npm start`
   (lead capture fix, 1 December 2026)
   --------------------------------------------
   Create React App loads this file into its development server, and only
   there: it is never part of a build and never deployed.

   It answers /api/leads.php in development (scripts/dev-leads-api.js). The
   development server cannot run PHP, and used to serve leads.php's source
   code instead: the admin said "Unexpected token '<', "<?php /* ="... is not
   valid JSON" and the enquiry form "Your enquiry has not been sent."

   Development leads are kept in dev-data/leads.json (git-ignored), outside
   public/ so that `npm run build` never copies them into build/. The live
   site is unchanged: there Apache runs public/api/leads.php with PHP.
   ============================================ */

const path = require('path');
const { createDevLeadsApi, API_PATH } = require('../scripts/dev-leads-api');

module.exports = function setupProxy(app) {
  const dataDir = path.join(__dirname, '..', 'dev-data');
  app.use(
    createDevLeadsApi({
      dataDir,
      // The key `npm start` compiles into the admin, so the two always agree.
      adminKey: process.env.REACT_APP_LEADS_ADMIN_KEY || '',
    })
  );
  // eslint-disable-next-line no-console
  console.log(`Lead API for development: ${API_PATH} → ${path.relative(process.cwd(), path.join(dataDir, 'leads.json'))}`);
};
