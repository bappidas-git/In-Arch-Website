/* ============================================
   Admin Topbar — the admin's navigation, in IN-ARCH
   --------------------------------------------
   A forest bar, sticky at the top of every admin screen (the admin is a
   tool: its navigation stays put, unlike the public site's dock).

   From 1024 px: the ivory IN-ARCH wordmark and an "Admin" label, the three
   destinations as label-style links (the public dock's links: 12 px, 600,
   uppercase) with the dock's terracotta dot under the current one, then
   the signed-in user and "Log out".

   Below 1024 px: the wordmark and a "Menu" button that opens a full-screen
   forest index — the public site's index overlay at admin scale: numbered
   rows with a line of description each, then the user and "Log out".
   Focus moves into it and stays there (Tab cycles), Escape and Close shut
   it, the page behind is scroll-locked, and it closes on any navigation and
   when the window grows past 1024 px. Focus returns to "Menu".

   "Leads" stays current on a lead's own page (/admin/lms/lead/:id).
   ============================================ */

import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { siteConfig } from '../../data/siteConfig';
import Logo from '../../components/ui/Logo/Logo';
import useFocusTrap from '../../hooks/useFocusTrap';
import useScrollLock from '../../hooks/useScrollLock';
import AdminIcon from './AdminIcon';
import styles from './AdminTopbar.module.css';

const MENU_ID = 'admin-index';
const DESKTOP = '(min-width: 1024px)';

const navItems = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: 'overview', description: 'Overview and the latest enquiries' },
  { label: 'Leads', path: '/admin/lms', icon: 'leads', description: 'Every enquiry — search, filter, update, export' },
  { label: 'Guidelines', path: '/admin/guideline', icon: 'guide', description: 'How the site stores leads, ranks and deploys' },
];

const AdminTopbar = () => {
  const { user, logout } = useAdminAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const firstLinkRef = useRef(null);
  const menuButtonRef = useRef(null);

  const username = user?.username || 'Admin';
  const initial = username.charAt(0).toUpperCase();

  const closeMenu = () => setMenuOpen(false);

  useScrollLock(menuOpen);
  useFocusTrap(menuRef, menuOpen, { initialFocus: firstLinkRef, onEscape: closeMenu });

  // Close on any navigation.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Close when the window grows into the desktop bar.
  useEffect(() => {
    if (!menuOpen || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(DESKTOP);
    const onChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };
    if (query.matches) setMenuOpen(false);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [menuOpen]);

  return (
    <header className={styles.bar} data-tone="dark">
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo variant="wordmark" tone="dark" height={20} alt={siteConfig.brandName} className={styles.wordmark} />
          <span className={styles.rule} aria-hidden="true" />
          <span className={styles.badge}>Admin</span>
        </div>

        <nav className={styles.nav} aria-label="Admin">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin/dashboard'}
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.end}>
          <div className={styles.user} title={username}>
            <span className={styles.avatar} aria-hidden="true">
              {initial}
            </span>
            <span className={styles.userName}>{username}</span>
          </div>
          <button type="button" className={styles.logout} onClick={logout}>
            Log out
            <AdminIcon name="logout" size={16} />
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            className={styles.menuButton}
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls={MENU_ID}
          >
            Menu
            <AdminIcon name="menu" size={20} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          ref={menuRef}
          id={MENU_ID}
          className={styles.index}
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
          data-tone="dark"
        >
          <div className={styles.indexTop}>
            <Logo variant="wordmark" tone="dark" height={20} alt={siteConfig.brandName} />
            <button type="button" className={styles.menuButton} onClick={closeMenu}>
              Close
              <AdminIcon name="close" size={20} />
            </button>
          </div>

          <nav className={styles.indexNav} aria-label="Admin">
            <ol className={styles.rows}>
              {navItems.map((item, index) => (
                <li key={item.path} className={styles.item}>
                  <NavLink
                    ref={index === 0 ? firstLinkRef : undefined}
                    to={item.path}
                    end={item.path === '/admin/dashboard'}
                    className={({ isActive }) => `${styles.row} ${isActive ? styles.rowActive : ''}`}
                    onClick={closeMenu}
                  >
                    <span className={`ia-t-label ${styles.num}`} aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className={styles.rowText}>
                      <span className={`ia-t-display-sm ${styles.rowLabel}`}>
                        {item.label}
                        <span className={styles.dot} aria-hidden="true" />
                      </span>
                      <span className={styles.rowDesc}>{item.description}</span>
                    </span>
                  </NavLink>
                </li>
              ))}
            </ol>
          </nav>

          <div className={styles.indexFoot}>
            <div className={styles.user}>
              <span className={styles.avatar} aria-hidden="true">
                {initial}
              </span>
              <span className={styles.indexUserName}>
                <span className={styles.signedIn}>Signed in as</span>
                {username}
              </span>
            </div>
            <button type="button" className={styles.indexLogout} onClick={logout}>
              Log out
              <AdminIcon name="logout" size={18} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default AdminTopbar;
