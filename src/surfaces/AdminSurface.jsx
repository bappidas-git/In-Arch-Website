/* ============================================
   AdminSurface — everything the admin needs that the public site does not
   --------------------------------------------
   One lazy chunk that only the /admin routes import:

     const AdminSurface = lazy(() => import('./surfaces/AdminSurface'));

   - the admin's global layer, src/admin/styles/admin.css (the document
     ground on the admin surface and the admin root's layout tokens). The
     IN-ARCH design system itself (tokens, fonts, the `.ia` base layer)
     already ships with the entry point, so the admin stands on exactly the
     system the public site does;
   - the MUI ThemeProvider + CssBaseline with the IN-ARCH MUI theme
     (src/theme/muiTheme.js) — the admin's tables, selects, menus, dialogs
     and snackbars are MUI components dressed in IN-ARCH.

   The admin's root is `div.ia.ia-admin#app-root[data-tone="light"]`: an
   IN-ARCH scope, so every kit component (Button, Field, Logo …) works
   inside it unchanged.

   History: until the admin was redesigned on IN-ARCH, this chunk carried
   the previous build's six legacy stylesheets (Dulcey's palette and
   Archivo from Google Fonts) and a light/dark ThemeContext no screen read;
   both are gone, and the admin requests no third-party font or icon.
   ============================================ */

import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import theme from '../theme/muiTheme';
import '../admin/styles/admin.css';

const AdminSurface = ({ children }) => (
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <div className="ia ia-admin" id="app-root" data-tone="light">
      {children}
    </div>
  </ThemeProvider>
);

export default AdminSurface;
