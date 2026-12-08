"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { login, logout, getToken } from "lib/admin";

type AdminContextType = {
  isAuthenticated: boolean;
  isLoading: boolean;
  doLogin: (username: string, password: string) => Promise<void>;
  doLogout: () => void;
};

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsAuthenticated(!!getToken());
    setIsLoading(false);
  }, []);

  const doLogin = async (username: string, password: string) => {
    await login(username, password);
    setIsAuthenticated(true);
  };

  const doLogout = () => {
    logout();
    setIsAuthenticated(false);
  };

  return (
    <AdminContext.Provider
      value={{ isAuthenticated, isLoading, doLogin, doLogout }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin must be used within AdminProvider");
  return context;
}
