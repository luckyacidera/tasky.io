import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import api from '../api/api';
import type { AuthContextProps, AuthUser } from '../interfaces/auth';

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (_reason = 'manual') => {
    try {
      const response = await api.get('/api/User/CurrentUser');
      if (!response.data?.success || !response.data?.data) {
        setUser(null);
        return false;
      }
      setUser(response.data.data as AuthUser);
      return true;
    } catch {
      setUser(null);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/User/Logout');
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshUser('initial');
  }, [refreshUser]);

  return (
    <AuthContext.Provider
      value={{ user, role: user?.role?.toLowerCase() ?? null, isAuthenticated: !!user, loading, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
