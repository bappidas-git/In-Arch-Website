/* ============================================
   Admin Auth Helper Functions
   --------------------------------------------
   A session is stored in localStorage under `admin_auth`, so every tab of
   the browser shares it. It lasts 24 hours, or 30 days when "Remember me"
   is ticked (website check, 30 November 2026: the box was stored and then
   ignored — every session lasted 24 hours either way).

   A browser that refuses localStorage (a private window, a full quota) no
   longer breaks the sign-in: the session then lives in the page only
   (`persisted: false`) and ends when it is closed or reloaded.
   ============================================ */

export const AUTH_STORAGE_KEY = 'admin_auth';
export const SESSION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours
export const REMEMBER_TIMEOUT = 30 * 24 * 60 * 60 * 1000; // 30 days, with "Remember me"

/**
 * Get stored auth data from localStorage
 */
export const getStoredAuth = () => {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!stored) return null;

    const data = JSON.parse(stored);
    const now = Date.now();

    // Check session expiry
    if (data.expiresAt && now > data.expiresAt) {
      clearStoredAuth();
      return null;
    }

    return data;
  } catch {
    clearStoredAuth();
    return null;
  }
};

/**
 * Store auth data in localStorage: 24 hours, or 30 days with "Remember me".
 */
export const setStoredAuth = (username, rememberMe = false) => {
  const now = Date.now();
  const data = {
    username,
    token: generateToken(),
    loginTime: now,
    expiresAt: now + (rememberMe ? REMEMBER_TIMEOUT : SESSION_TIMEOUT),
    rememberMe: Boolean(rememberMe),
  };
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage refused: signed in for this page only.
    return { ...data, persisted: false };
  }
  return data;
};

/**
 * Clear auth data from localStorage
 */
export const clearStoredAuth = () => {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    /* storage unavailable: nothing was stored */
  }
};

/**
 * Validate credentials against REACT_APP_ADMIN_USERNAME / _PASSWORD
 */
export const validateCredentials = (username, password) => {
  // Credentials come from .env, compiled in at build time. A build made
  // without either value (or with it empty) accepts no login: there is no
  // built-in default to fall back on — the old one was public in the repo.
  const validUsername = process.env.REACT_APP_ADMIN_USERNAME;
  const validPassword = process.env.REACT_APP_ADMIN_PASSWORD;
  if (!validUsername || !validPassword) return false;
  return username === validUsername && password === validPassword;
};

/**
 * Generate a simple session token
 */
const generateToken = () => {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
};
