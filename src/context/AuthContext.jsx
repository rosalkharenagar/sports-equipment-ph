import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({
    business_name: 'SPORTS EQUIPMENT',
    business_tagline: 'Para sa Atletang Pinoy — Built for Philippine Sports',
    default_delivery_fee: '100',
    currency_symbol: '₱',
  });
  const [loading, setLoading] = useState(true);

  const loadSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      if (data?.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
    } catch {
      // Keep default settings
    }
  };

  useEffect(() => {
    const init = async () => {
      await loadSettings();
      const token = localStorage.getItem('se_token') || sessionStorage.getItem('se_token');
      if (token) {
        try {
          const { data } = await api.get('/auth?action=me');
          setUser(data.user);
        } catch {
          localStorage.removeItem('se_token');
          sessionStorage.removeItem('se_token');
          setUser(null);
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = async ({ email, password, role, rememberMe }) => {
    const { data } = await api.post('/auth?action=login', { email, password, role, rememberMe });
    if (rememberMe) {
      localStorage.setItem('se_token', data.token);
      sessionStorage.removeItem('se_token');
    } else {
      sessionStorage.setItem('se_token', data.token);
      localStorage.removeItem('se_token');
    }
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth?action=register', payload);
    localStorage.setItem('se_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('se_token');
    sessionStorage.removeItem('se_token');
    setUser(null);
  };

  const refreshUser = async () => {
    const { data } = await api.get('/auth?action=me');
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider value={{ user, settings, loading, login, register, logout, refreshUser, loadSettings }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
