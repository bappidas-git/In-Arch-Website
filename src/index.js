/* ============================================
   Entry Point — In-Arch Architects & Interior Designer

   Performance optimized with:
   - React 18 concurrent features
   - Web Vitals monitoring
   - Error handling

   Since prompt 14 the entry point loads only what every surface needs:
   the app and the IN-ARCH design system (scoped to `.ia` and to
   html[data-surface="public"], so it never touches the admin). The legacy
   global stylesheets, the MUI theme with CssBaseline and the old fonts
   load only with the admin, from src/surfaces/AdminSurface.jsx.
   ============================================ */

import React from 'react';
import ReactDOM from 'react-dom/client';

// App Component
import App from './App';
import './styles/inarch/index.css';

// Performance monitoring
import reportWebVitals from './reportWebVitals';

// ===========================================
// Performance Optimizations
// ===========================================

// Enable passive event listeners for better scroll performance
const enablePassiveEventListeners = () => {
  // Polyfill for passive event listener support detection
  let passiveSupported = false;
  try {
    const options = {
      get passive() {
        passiveSupported = true;
        return false;
      }
    };
    window.addEventListener('test', null, options);
    window.removeEventListener('test', null, options);
  } catch (err) {
    passiveSupported = false;
  }

  // Store for global use
  window.passiveEventSupported = passiveSupported;
};

// ===========================================
// Error Handling
// ===========================================

// Global error handler
const handleGlobalError = (event) => {
  console.error('Global Error:', event.error);
  // Could send to error tracking service here
};

// Unhandled promise rejection handler
const handleUnhandledRejection = (event) => {
  console.error('Unhandled Promise Rejection:', event.reason);
  // Could send to error tracking service here
};

// Register error handlers
window.addEventListener('error', handleGlobalError);
window.addEventListener('unhandledrejection', handleUnhandledRejection);

// ===========================================
// Initialize Application
// ===========================================

// Run optimizations
enablePassiveEventListeners();

// Get root element
const rootElement = document.getElementById('root');

// Create React 18 root with concurrent features
const root = ReactDOM.createRoot(rootElement);

// Render application. The first render is a transition (prompt 18): React
// renders the tree in ~5 ms slices and yields to the browser between them,
// instead of one main-thread task of several hundred milliseconds on a
// mid-range phone. The commit, and everything it shows, is unchanged.
React.startTransition(() => {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});

// ===========================================
// Web Vitals Monitoring
// ===========================================

// Performance monitoring callback
const handleWebVitals = (metric) => {
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Web Vital] ${metric.name}:`, metric.value.toFixed(2));
  }

  // Log to console in production (analytics removed)
  if (process.env.NODE_ENV === 'production') {
    // Could send to custom analytics endpoint if needed
  }
};

// Start monitoring web vitals
reportWebVitals(handleWebVitals);

// ===========================================
// Development Helpers
// ===========================================

if (process.env.NODE_ENV === 'development') {
  // Log when app is ready
  console.log('%c In-Arch Architects & Interior Designer — Website ', 'background: #161E19; color: #F4EFE7; padding: 10px 20px; font-size: 14px; font-weight: bold; border-radius: 2px;');
  console.log('%c Development Mode ', 'background: #4CAF50; color: white; padding: 5px 10px; font-size: 12px; border-radius: 4px;');
}

// ===========================================
// Hot Module Replacement (Development)
// ===========================================

if (process.env.NODE_ENV === 'development' && module.hot) {
  module.hot.accept('./App', () => {
    const NextApp = require('./App').default;
    root.render(
      <React.StrictMode>
        <NextApp />
      </React.StrictMode>
    );
  });
}
