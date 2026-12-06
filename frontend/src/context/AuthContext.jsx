import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { AuthContext } from './useAuth';

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const loading = false;

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('user', JSON.stringify(data));
    setUser(data);
    return data;
  };

  const register = async (name, email, password, phone) => {
    const { data } = await api.post('/auth/register', { name, email, password, phone });
    localStorage.setItem('user', JSON.stringify(data));
    setUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/profile');
    setUser((prev) => {
      const stored = prev || readStoredUser() || {};
      const updated = { ...stored, ...data };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Keep user state (verificationStatus, isVerified, walletBalance, phone) fresh on app load
  useEffect(() => {
    if (!readStoredUser()?.token) return;
    let cancelled = false;
    api
      .get('/auth/profile')
      .then(({ data }) => {
        if (cancelled) return;
        setUser((prev) => {
          const stored = prev || readStoredUser() || {};
          const updated = { ...stored, ...data };
          localStorage.setItem('user', JSON.stringify(updated));
          return updated;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};
