import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

interface Props {
  redirectTo?: string;
  adminOnly?: boolean;
  children?: React.ReactNode;
}

// Usage patterns:
// <Route element={<ProtectedRoute/>}> ...protected routes...</Route>
// or <ProtectedRoute><Component/></ProtectedRoute>
export const ProtectedRoute: React.FC<Props> = ({ redirectTo = '/login', children, adminOnly = false }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  if (isLoading) return <p role="status">Carregando sessao...</p>;
  if (isAuthenticated && adminOnly && !isAdmin) return <Navigate to="/" replace />;

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  if (children) return <>{children}</>;
  return <Outlet />;
};

export default ProtectedRoute;
