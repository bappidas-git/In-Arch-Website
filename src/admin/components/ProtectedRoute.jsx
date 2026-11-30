/* ============================================
   Protected Route Component
   --------------------------------------------
   While the stored session is read (one tick), the IN-ARCH boot screen
   stays up, so the admin goes from the splash to its first screen without
   a flash in between.
   ============================================ */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import AdminBootFallback from '../../surfaces/AdminBootFallback';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAdminAuth();

  if (isLoading) return <AdminBootFallback />;

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
