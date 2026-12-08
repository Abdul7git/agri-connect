import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getToken, setToken } from '../utils/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState({
    loading: true,
    user: null,
    farmerProfile: null,
    buyerProfile: null,
    sellerProfile: null,
    sellerLicences: [],
    consent: null,
  });

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setAuthState({
        loading: false,
        user: null,
        farmerProfile: null,
        buyerProfile: null,
        sellerProfile: null,
        sellerLicences: [],
        consent: null,
      });
      return null;
    }
    try {
      const data = await apiRequest('/auth/me');
      setAuthState({
        loading: false,
        user: data.user,
        farmerProfile: data.farmerProfile,
        buyerProfile: data.buyerProfile,
        sellerProfile: data.sellerProfile || null,
        sellerLicences: data.sellerLicences || [],
        consent: data.consent,
      });
      return data;
    } catch {
      setToken('');
      setAuthState({
        loading: false,
        user: null,
        farmerProfile: null,
        buyerProfile: null,
        sellerProfile: null,
        sellerLicences: [],
        consent: null,
      });
      return null;
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const loginWithResponse = (data) => {
    if (data.token) setToken(data.token);
    setAuthState({
      loading: false,
      user: data.user,
      farmerProfile: data.farmerProfile || null,
      buyerProfile: data.buyerProfile || null,
      sellerProfile: data.sellerProfile || null,
      sellerLicences: data.sellerLicences || [],
      consent: data.consent || null,
    });
  };

  const logout = () => {
    setToken('');
    setAuthState({
      loading: false,
      user: null,
      farmerProfile: null,
      buyerProfile: null,
      sellerProfile: null,
      sellerLicences: [],
      consent: null,
    });
  };

  return (
    <AuthContext.Provider value={{ ...authState, refreshMe, loginWithResponse, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
