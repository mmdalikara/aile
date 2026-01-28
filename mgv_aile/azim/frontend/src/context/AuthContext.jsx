import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('azim_token');
    const username = localStorage.getItem('azim_username');
    if (token && username) {
      setUser({ username });
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      const response = await axios.post('/api/auth/admin/login', { username, password });
      const { token, username: u } = response.data;
      localStorage.setItem('azim_token', token);
      localStorage.setItem('azim_username', u);
      setUser({ username: u });
      return { success: true };
    } catch (error) {
      const d = error.response?.data?.detail;
      const msg = Array.isArray(d) ? (d.map((x) => x.msg || x).join(' ')) : (d || 'Giriş başarısız');
      return { success: false, error: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem('azim_token');
    localStorage.removeItem('azim_username');
    setUser(null);
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('azim_token');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  const value = {
    user,
    login,
    logout,
    getAuthHeaders,
    isAuthenticated: !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
