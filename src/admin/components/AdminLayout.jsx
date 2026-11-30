/* ============================================
   Admin Layout — the frame of every signed-in screen
   --------------------------------------------
   A skip link, the forest top bar, and one <main> holding the routed page
   on the ivory canvas: the content column is 1440 px at most, with the
   admin gutter (16 px on phones, 40 px from 1280). Page chunks load behind
   the IN-ARCH in-page loader.
   ============================================ */

import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminTopbar from './AdminTopbar';
import AdminLoader from './AdminLoader';
import { syncLeadsFromServer } from '../utils/leadService';
import styles from './AdminLayout.module.css';

const Dashboard = lazy(() => import('../pages/Dashboard'));
const LeadManagement = lazy(() => import('../pages/LeadManagement'));
const LeadDetail = lazy(() => import('../pages/LeadDetail'));
const Guideline = lazy(() => import('../pages/Guideline'));

const MAIN_ID = 'admin-main';

const skipToMain = (event) => {
  const main = document.getElementById(MAIN_ID);
  if (!main) return;
  event.preventDefault();
  main.focus({ preventScroll: false });
};

const AdminLayout = () => {
  useEffect(() => {
    // Warm the in-memory cache from the shared server store (the single source
    // of truth) as soon as the admin loads, so the LMS renders every
    // submission from any browser/device. Pages refresh their own data via
    // their useEffects/poll once the cache is hydrated.
    syncLeadsFromServer().then((result) => {
      if (result.error) {
        console.warn('[Admin] Lead sync skipped:', result.error);
      } else if (result.added > 0) {
        console.log(`[Admin] Synced ${result.added} lead(s) from server`);
      }
    });
  }, []);

  return (
    <div className={styles.layout}>
      <a href={`#${MAIN_ID}`} className={styles.skip} onClick={skipToMain}>
        Skip to content
      </a>
      <AdminTopbar />
      <main id={MAIN_ID} className={styles.main} tabIndex={-1}>
        <div className={styles.content}>
          <Suspense fallback={<AdminLoader />}>
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="lms" element={<LeadManagement />} />
              <Route path="lms/lead/:leadId" element={<LeadDetail />} />
              <Route path="guideline" element={<Guideline />} />
            </Routes>
          </Suspense>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
