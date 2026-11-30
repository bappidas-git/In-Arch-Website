/* ============================================
   Admin Login — the admin's front door, in IN-ARCH
   --------------------------------------------
   Two halves from 1024 px, stacked on phones:

   - The brand panel (forest): one of the studio's own photographs — the
     arched niche of the "arches" project — under a forest veil, the ivory
     lockup, and one statement in Fraunces with its italic terracotta
     phrase. Decorative; the photograph carries alt="".
   - The form panel (ivory): eyebrow, "Welcome back." (the page's h1),
     the kit's Field + TextInput (the public enquiry form's fields), a
     show/hide toggle on the password, "Remember me", and the kit's primary
     "wipe & swap" button. A refused sign-in shows the kit's error Notice.

   Behaviour is the previous login's: credentials are checked by
   AdminAuthContext against the .env values; the button stays unavailable
   until both fields hold something; a signed-in visitor is sent to the
   dashboard. The ids (#username, #password, #remember) are unchanged.

   Under the copyright line, the build's date and commit ("Built 30 Nov
   2026, 02:45 pm · 5d57bc0", src/admin/utils/buildInfo.js): the login is
   compiled in at build time, so this line says which login the site holds.
   ============================================ */

import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import Checkbox from '@mui/material/Checkbox';
import { useAdminAuth } from '../context/AdminAuthContext';
import { describeBuild } from '../utils/buildInfo';
import { studio } from '../../data/siteConfig';
import Button from '../../components/ui/Button/Button';
import Eyebrow from '../../components/ui/Eyebrow/Eyebrow';
import Field from '../../components/ui/Field/Field';
import TextInput from '../../components/ui/TextInput/TextInput';
import Logo from '../../components/ui/Logo/Logo';
import Notice from '../../components/ui/Notice/Notice';
import Picture from '../../components/ui/Picture/Picture';
import AdminIcon from './AdminIcon';
import styles from './AdminLogin.module.css';

const BRAND_PHOTO = 'pr-arches-cover-tall';

const AdminLogin = () => {
  const { login, isAuthenticated } = useAdminAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const build = describeBuild();

  if (isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !username || !password) return;
    setError('');
    setIsSubmitting(true);

    // Small delay for UX
    await new Promise((r) => setTimeout(r, 300));

    const result = login(username, password, rememberMe);
    if (!result.success) {
      setError(result.error);
    }
    setIsSubmitting(false);
  };

  return (
    <div className={styles.page}>
      <section className={styles.brand} data-tone="dark" aria-label={studio.fullName}>
        <Picture
          image={BRAND_PHOTO}
          alt=""
          sizes="(min-width: 1024px) 53vw, 100vw"
          loading="eager"
          className={styles.photo}
          imgClassName={styles.photoImg}
        />
        <span className={styles.veil} aria-hidden="true" />

        <div className={styles.brandInner}>
          <Logo variant="lockup" tone="dark" height={48} alt={studio.fullName} />

          <div className={styles.statement}>
            <Eyebrow className={styles.statementEyebrow}>Admin — enquiry desk</Eyebrow>
            <p className={`ia-t-display-lg ${styles.statementText}`}>
              Every enquiry, <span className="ia-accent">in one place.</span>
            </p>
            <p className={styles.statementLede}>
              Each lead from the website — its details, notes, status and history — ready for the studio to
              follow up.
            </p>
          </div>

          <p className={styles.brandFoot}>
            {studio.address.city}, {studio.address.region}
            <span aria-hidden="true"> · </span>
            {studio.descriptor}
          </p>
        </div>
      </section>

      <main className={styles.panel} data-tone="light">
        <div className={styles.formWrap}>
          <div className={styles.heading}>
            <Eyebrow>Admin panel</Eyebrow>
            <h1 className={`ia-t-display-md ${styles.title}`}>
              Welcome <span className="ia-accent">back.</span>
            </h1>
            <p className={styles.intro}>Sign in to manage the enquiries that come in through the website.</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <Field label="Username" id="username">
              <TextInput
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
              />
            </Field>

            <Field label="Password" id="password">
              <span className={styles.passwordBox}>
                <TextInput
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className={styles.passwordInput}
                />
                <button
                  type="button"
                  className={styles.reveal}
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-controls="password"
                >
                  <AdminIcon name={showPassword ? 'hide' : 'view'} size={20} />
                </button>
              </span>
            </Field>

            <div className={styles.remember}>
              <Checkbox
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className={styles.rememberBox}
              />
              <label htmlFor="remember" className={styles.rememberLabel}>
                Remember me
              </label>
            </div>

            {error && (
              <Notice variant="error" title={error} className={styles.error}>
                Check both and try again.
              </Notice>
            )}

            <Button
              type="submit"
              fullWidth
              icon="arrow-right"
              loading={isSubmitting}
              loadingLabel="Signing in…"
              disabled={!username || !password}
            >
              Sign in
            </Button>
          </form>

          <a href="/" className={styles.back}>
            <AdminIcon name="arrow-left" size={16} />
            Back to the website
          </a>
        </div>

        <p className={styles.legal}>
          © {new Date().getFullYear()} {studio.fullName}
          {build && <span className={styles.build}>{build}</span>}
        </p>
      </main>
    </div>
  );
};

export default AdminLogin;
