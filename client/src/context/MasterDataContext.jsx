import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';

const MasterDataContext = createContext();

const CACHE_KEY = 'agriconnect_master_cache_v3';

export function MasterDataProvider({ children }) {
  const [master, setMaster] = useState({
    loading: true,
    districts: [],
    mandals: [],
    villages: [],
    categories: [],
    products: [],
    varieties: [],
    units: [],
    grades: [],
  });

  const reloadMaster = async () => {
    try {
      localStorage.removeItem('agriconnect_master_cache');
      localStorage.removeItem('agriconnect_master_cache_v2');
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        setMaster({ ...parsed, loading: false });
      }
      const data = await apiRequest('/master/bootstrap');
      const payload = {
        districts: data.districts || [],
        mandals: data.mandals || [],
        villages: data.villages || [],
        categories: data.categories || [],
        products: data.products || [],
        varieties: data.varieties || [],
        units: data.units || [],
        grades: data.grades || [],
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      setMaster({ ...payload, loading: false });
    } catch {
      setMaster((prev) => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    reloadMaster();
  }, []);

  return (
    <MasterDataContext.Provider value={{ ...master, reloadMaster }}>
      {children}
    </MasterDataContext.Provider>
  );
}

export function useMasterData() {
  return useContext(MasterDataContext);
}
