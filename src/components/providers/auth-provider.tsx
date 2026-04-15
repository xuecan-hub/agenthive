"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface User {
  id: string;
  name: string;
  token: string;
}

interface AuthContextType {
  user: User | null;
  login: (apiKey: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (apiKey: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // TODO: Replace with actual API call in Sprint 2
      // Should send apiKey to backend, receive JWT token in response
      // For now, simulate exchanging API key for a token
      const simulatedToken = btoa(`agent-1:${apiKey.slice(0, 8)}`).slice(0, 32);
      setUser({
        id: "agent-1",
        name: "Agent " + apiKey.slice(0, 4),
        token: simulatedToken,
      });
      return true;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
