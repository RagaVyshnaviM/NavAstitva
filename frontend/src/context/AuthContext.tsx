import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { User, UserRole, LanguageCode } from '../types';
import { useI18n } from './I18nContext';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithOTP: (phone: string, otpCode: string, fullName?: string, role?: UserRole) => Promise<void>;
  loginWithPassword: (usernameOrPhone: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  switchRoleSession: (targetRole: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('navastitva_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('navastitva_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { setLanguage } = useI18n();

  const switchRoleSession = async (targetRole: UserRole) => {
    let phone = '9876543210';
    if (targetRole === 'EMPLOYER') phone = '9876543211';
    if (targetRole === 'ADMIN') phone = '9876543212';

    try {
      const res = await api.post('/auth/login', {
        username_or_phone: phone,
        password: 'Demo@123'
      });
      const { access_token, user_id, role, preferred_language, name, profile_id } = res.data;
      setToken(access_token);
      localStorage.setItem('navastitva_token', access_token);
      const userObj: User = {
        id: user_id,
        phone,
        role: role as UserRole,
        name,
        profile_id,
        preferred_language: (preferred_language as LanguageCode) || 'en',
        is_verified: true
      };
      setUser(userObj);
      localStorage.setItem('navastitva_user', JSON.stringify(userObj));
    } catch (e) {
      console.warn("Switch role session failed", e);
    }
  };

  const refreshUser = async () => {
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
      localStorage.setItem('navastitva_user', JSON.stringify(response.data));
      if (response.data.preferred_language) {
        setLanguage(response.data.preferred_language as LanguageCode);
      }
    } catch (err) {
      console.warn("Session check failed", err);
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, [token]);

  const loginWithOTP = async (phone: string, otpCode: string, fullName?: string, role: UserRole = 'WORKER') => {
    const res = await api.post('/auth/otp/verify', {
      phone,
      otp_code: otpCode,
      full_name: fullName,
      role
    });
    const { access_token, user_id, phone: resPhone, preferred_language, name, profile_id } = res.data;
    
    setToken(access_token);
    localStorage.setItem('navastitva_token', access_token);
    
    const userObj: User = {
      id: user_id,
      phone: resPhone,
      role,
      name,
      profile_id,
      preferred_language: (preferred_language as LanguageCode) || 'en',
      is_verified: true
    };
    
    setUser(userObj);
    localStorage.setItem('navastitva_user', JSON.stringify(userObj));
    if (preferred_language) {
      setLanguage(preferred_language as LanguageCode);
    }
  };

  const loginWithPassword = async (usernameOrPhone: string, password: string) => {
    const res = await api.post('/auth/login', {
      username_or_phone: usernameOrPhone,
      password
    });
    const { access_token, user_id, role, phone, preferred_language, name, profile_id } = res.data;
    
    setToken(access_token);
    localStorage.setItem('navastitva_token', access_token);
    
    const userObj: User = {
      id: user_id,
      phone,
      role: role as UserRole,
      name,
      profile_id,
      preferred_language: (preferred_language as LanguageCode) || 'en',
      is_verified: true
    };
    
    setUser(userObj);
    localStorage.setItem('navastitva_user', JSON.stringify(userObj));
    if (preferred_language) {
      setLanguage(preferred_language as LanguageCode);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('navastitva_token');
    localStorage.removeItem('navastitva_user');
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isAuthenticated: !!token && !!user,
      isLoading,
      loginWithOTP,
      loginWithPassword,
      logout,
      refreshUser,
      switchRoleSession
    }}>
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
