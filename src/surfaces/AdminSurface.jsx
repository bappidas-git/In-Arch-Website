/* ============================================
   AdminSurface — everything the admin needs that the public site does not
   (prompt 14)
   --------------------------------------------
   Until prompt 14 the entry point (src/index.js) and App.jsx loaded the
   legacy global stylesheets, the MUI theme with CssBaseline and the old
   ThemeContext for every visitor. They belong to the admin, so they now
   load only here, in one lazy chunk that only the /admin routes import:

     const AdminSurface = lazy(() => import('./surfaces/AdminSurface'));

   Nothing it imports is edited — only where it is imported from changed:
   - the six stylesheets, in the order the entry point and App.jsx loaded
     them (variables → global → animations → responsive → dulcey → App).
     webpack emits them as this chunk's CSS, whose <link> is appended when
     the chunk starts loading — before the admin's own route chunks and
     before MUI's Emotion styles, exactly where they sat inside main.css;
   - the MUI ThemeProvider + CssBaseline (src/theme/muiTheme.js);
   - ThemeContext, which sets data-theme on <html> and the toolbar colour.

   The DOM the admin sees is unchanged: #root > div.app#app-root > … — App
   renders no wrapper of its own on admin routes.

   `AdminSpinner` is the old `SectionLoader` default variant, moved here
   verbatim from App.jsx: the spinner the admin shows inside the surface
   while its route chunks load. (Before this chunk arrives, App shows
   AdminBootFallback, its inline-styled replica.)
   ============================================ */

import React, { memo } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { CircularProgress, Box } from '@mui/material';

// Theme
import theme from '../theme/muiTheme';
import { ThemeProvider as CustomThemeProvider } from '../context/ThemeContext';

// Global Styles (Order matters for CSS specificity) — as src/index.js
// imported them, then App.jsx's own stylesheet.
import '../styles/variables.css';
import '../styles/global.css';
import '../styles/animations.css';
import '../styles/responsive.css';
import '../styles/dulcey.css';
import '../App.css';

// ===========================================
// Admin spinner — SectionLoader's `default` variant (from App.jsx)
// ===========================================
export const AdminSpinner = memo(({ height = 400 }) => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: height,
      width: '100%',
      background: 'linear-gradient(180deg, #F5F5F6 0%, #FFFFFF 100%)',
    }}
  >
    <CircularProgress
      size={40}
      thickness={3}
      sx={{
        color: '#0B0B0C',
        animation: 'fadeIn 0.3s ease',
      }}
    />
  </Box>
));

AdminSpinner.displayName = 'AdminSpinner';

const AdminSurface = ({ children }) => (
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <CustomThemeProvider>
      <div className="app" id="app-root">
        {children}
      </div>
    </CustomThemeProvider>
  </ThemeProvider>
);

export default AdminSurface;
