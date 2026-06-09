import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi';
import { refreshAccessToken } from '../api/httpClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    try {
      const me = await authApi.getMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    if (!user) return undefined;

    const sendHeartbeat = () => {
      authApi.sendHeartbeat().catch(() => {
        authApi.getMe().then(setUser).catch(() => setUser(null));
      });
    };

    const keepSessionAlive = () => {
      refreshAccessToken().catch(() => {});
    };

    keepSessionAlive();
    const refreshId = setInterval(keepSessionAlive, 20 * 60_000);
    const heartbeatId = setInterval(sendHeartbeat, 5 * 60_000);
    return () => {
      clearInterval(refreshId);
      clearInterval(heartbeatId);
    };
  }, [user]);

  const login = useCallback(async (username, password) => {
    const me = await authApi.login(username, password);
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      isSuperAdmin: user?.role === 'super_admin',
      canUpload: user?.role === 'super_admin' || user?.role === 'uploader',
    }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
