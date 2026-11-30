/* ============================================
   Admin Authentication Context
   --------------------------------------------
   The session is read from storage on mount, and kept honest while the
   admin stays open (website check, 30 November 2026):
   - it ends when it expires — checked every minute and whenever the tab is
     shown again — not only on the next reload;
   - signing out in one tab signs out the others of this browser, and
     signing in on one tab's login screen lets the others in (the `storage`
     event).
   ============================================ */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AUTH_STORAGE_KEY,
  cleanCredential,
  getStoredAuth,
  setStoredAuth,
  clearStoredAuth,
  validateCredentials,
} from '../utils/adminAuth';

const CHECK_EVERY_MS = 60 * 1000;

const AdminAuthContext = createContext(null);

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return context;
};

export const AdminAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check stored auth on mount
  useEffect(() => {
    const storedAuth = getStoredAuth();
    if (storedAuth) {
      setUser(storedAuth);
    }
    setIsLoading(false);
  }, []);

  // Follow the stored session while the admin is open: expiry, and sign-in /
  // sign-out in another tab. getStoredAuth() clears an expired session.
  useEffect(() => {
    const check = () => {
      const stored = getStoredAuth();
      setUser((current) => {
        // A session the browser would not store lives in this page only.
        if (current && current.persisted === false) {
          return Date.now() > current.expiresAt ? null : current;
        }
        if (!stored) return current ? null : current;
        return current && current.token === stored.token ? current : stored;
      });
    };
    const onStorage = (event) => {
      if (event.key === null || event.key === AUTH_STORAGE_KEY) check();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const login = useCallback((username, password, rememberMe = false) => {
    if (!validateCredentials(username, password)) {
      return { success: false, error: 'Invalid username or password' };
    }

    // Stored as accepted: without the spaces around it (the top bar shows it).
    const authData = setStoredAuth(cleanCredential(username), rememberMe);
    setUser(authData);
    return { success: true };
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
  }, []);

  const isAuthenticated = !!user;

  return (
    <AdminAuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
};
