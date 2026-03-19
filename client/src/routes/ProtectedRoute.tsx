import { Navigate, Outlet } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles: string[];
  userRole: string | null;
  redirectPath?: string; 
}

const ProtectedRoute = ({
  allowedRoles,
  userRole,
  redirectPath = '/forbidden',
}: ProtectedRouteProps) => {
  console.debug('[Auth] ProtectedRoute', {
    allowedRoles,
    userRole,
    redirectPath,
    authorized: !!userRole && allowedRoles.includes(userRole),
  });

  if (!userRole || !allowedRoles.includes(userRole)) {
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
