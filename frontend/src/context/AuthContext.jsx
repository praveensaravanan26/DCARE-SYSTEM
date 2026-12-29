import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import {
  isDemoMode,
  getDemoUser,
  getDemoRemainingMs,
  startDemoSession,
  clearDemoSession
} from '../utils/demoStore';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [demoRemainingSec, setDemoRemainingSec] = useState(0);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    // 1. Check active 15-minute browser demo sandbox first
    if (isDemoMode()) {
      const demoUser = getDemoUser();
      if (demoUser) {
        setUser(demoUser);
        setIsDemo(true);
        setDemoRemainingSec(Math.ceil(getDemoRemainingMs() / 1000));
        setLoading(false);
        return;
      }
    }

    // 2. Otherwise check real server JWT session
    const token = localStorage.getItem('dcare_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const userData = await api.getCurrentUser();
      setUser(userData);
      setIsDemo(false);
    } catch {
      localStorage.removeItem('dcare_token');
      localStorage.removeItem('dcare_user');
      setUser(null);
      setIsDemo(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Live 1-second countdown for 15-minute browser demo session
  useEffect(() => {
    if (!isDemo) return;
    const tick = () => {
      const ms = getDemoRemainingMs();
      if (ms <= 0) {
        clearDemoSession();
        setIsDemo(false);
        setDemoRemainingSec(0);
        setUser(null);
      } else {
        setDemoRemainingSec(Math.ceil(ms / 1000));
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isDemo]);

  // Actual Server Login (JWT stored & sent to Spring Boot + PostgreSQL)
  const login = async (email, password) => {
    clearDemoSession();
    setIsDemo(false);
    setDemoRemainingSec(0);
    const res = await api.login(email, password);
    if (res.token) {
      localStorage.setItem('dcare_token', res.token);
      localStorage.setItem('dcare_user', JSON.stringify(res));
      setUser(res);
    }
    return res;
  };

  // Actual Server Registration
  const register = async (payload) => {
    clearDemoSession();
    setIsDemo(false);
    setDemoRemainingSec(0);
    const res = await api.register(payload);
    if (res.token) {
      localStorage.setItem('dcare_token', res.token);
      localStorage.setItem('dcare_user', JSON.stringify(res));
      setUser(res);
    }
    return res;
  };

  // Browser-Only 15-Minute Demo Sandbox Login (Zero Server Writes)
  const loginDemo = (personaKey) => {
    const demoUser = startDemoSession(personaKey);
    setUser(demoUser);
    setIsDemo(true);
    setDemoRemainingSec(Math.ceil(getDemoRemainingMs() / 1000));
    return demoUser;
  };

  const logout = async () => {
    if (isDemo) {
      clearDemoSession();
      setIsDemo(false);
      setDemoRemainingSec(0);
      setUser(null);
      return;
    }
    try {
      await api.logout();
    } catch (_) {}
    localStorage.removeItem('dcare_token');
    localStorage.removeItem('dcare_user');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    register,
    loginDemo,
    logout,
    isDemo,
    demoRemainingSec,
    isAuthenticated: !!user,
    role: user?.role,
    isCustomer: user?.role === 'ROLE_CUSTOMER',
    isOfficer: user?.role === 'ROLE_CLAIM_OFFICER',
    isInvestigator: user?.role === 'ROLE_FRAUD_INVESTIGATOR',
    isAdmin: user?.role === 'ROLE_ADMIN',
    canReview:
      user?.role === 'ROLE_CLAIM_OFFICER' ||
      user?.role === 'ROLE_FRAUD_INVESTIGATOR' ||
      user?.role === 'ROLE_ADMIN'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
