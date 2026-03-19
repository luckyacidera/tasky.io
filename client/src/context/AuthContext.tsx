import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api, { AUTH_TOKEN_KEY } from '../api/api';
import type { AuthContextProps, AuthUser } from '../interfaces/auth';

const AuthContext = createContext<AuthContextProps | undefined>(undefined);
const PUBLIC_PATHS = new Set(['/', '/login', '/register']);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const isAuthenticated = !!user;

  const clearAuthState = () => {
    console.debug('[Auth] clearAuthState', {
      path: location.pathname,
      hadUser: !!user,
      hadRole: !!role,
      hadToken: !!localStorage.getItem(AUTH_TOKEN_KEY),
    });
    setUser(null);
    setRole(null);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  };

  const refreshUser = async (reason = 'manual') => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    console.debug('[Auth] refreshUser:start', {
      reason,
      path: location.pathname,
      baseURL: api.defaults.baseURL,
      withCredentials: api.defaults.withCredentials,
      hasStoredToken: !!token,
    });

    if (!token) {
      clearAuthState();
      setLoading(false);
      console.debug('[Auth] refreshUser:skipped-no-token', {
        reason,
        path: location.pathname,
      });
      return false;
    }

    try {
      const response = await api.get('/api/User/CurrentUser');
      console.debug('[Auth] refreshUser:response', {
        reason,
        status: response.status,
        success: response.data?.success,
        hasData: !!response.data?.data,
      });

      if (response.status === 401 || !response.data?.success || !response.data?.data) {
        clearAuthState();
        return false;
      }

      const userData = response.data.data;
      console.debug('[Auth] refreshUser:setUser', {
        reason,
        userId: userData.id,
        role: userData.role,
      });
      setUser(userData);
      setRole(userData.role.toLowerCase());
      console.debug('[Auth] refreshUser:authenticated', {
        reason,
        userId: userData.id,
        role: userData.role,
      });
      return true;
    } catch (error) {
      console.debug('[Auth] refreshUser:failed', {
        reason,
        path: location.pathname,
        error,
      });
      clearAuthState();
      return false;
    } finally {
      setLoading(false);
      console.debug('[Auth] refreshUser:end', {
        reason,
        path: location.pathname,
      });
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/User/Logout');
    } finally {
      clearAuthState();
    }
  };

  useEffect(() => {
    const shouldBootstrapAuth =
      !PUBLIC_PATHS.has(location.pathname) || !!localStorage.getItem(AUTH_TOKEN_KEY);

    console.debug('[Auth] bootstrap', {
      path: location.pathname,
      shouldBootstrapAuth,
      isAuthenticated,
    });

    if (!shouldBootstrapAuth) {
      setLoading(false);
      return;
    }

    if (isAuthenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    void refreshUser('bootstrap');
  }, [isAuthenticated, location.pathname]);

  return (
    <AuthContext.Provider value={{ user, role, isAuthenticated, loading, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
