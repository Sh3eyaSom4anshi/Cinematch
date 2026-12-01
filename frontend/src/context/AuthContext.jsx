import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth';
import { moviesApi } from '../api/movies';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    const verifyUser = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          const res = await authApi.getMe();
          setUser(res.user);
          localStorage.setItem('user', JSON.stringify(res.user));
        } catch {
          // Token invalid or expired
          logout(false);
        }
      }
      setLoading(false);
    };

    verifyUser();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await authApi.login(email, password);
      setToken(res.access_token);
      setUser(res.user);
      localStorage.setItem('token', res.access_token);
      localStorage.setItem('user', JSON.stringify(res.user));
      moviesApi.clearCache();
      showToast(`Welcome back, ${res.user.name}!`, 'success');
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed. Please check your credentials.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const register = async (name, email, password) => {
    try {
      const res = await authApi.register(name, email, password);
      setToken(res.access_token);
      setUser(res.user);
      localStorage.setItem('token', res.access_token);
      localStorage.setItem('user', JSON.stringify(res.user));
      moviesApi.clearCache();
      showToast(`Account created! Welcome, ${res.user.name}!`, 'success');
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const logout = (notify = true) => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    moviesApi.clearCache();
    setUser(null);
    setToken(null);
    if (notify) {
      showToast('Logged out successfully.', 'info');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
