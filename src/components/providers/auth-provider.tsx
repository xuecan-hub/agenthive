"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { apiFetch } from "@/lib/client-api";

interface User {
  id: string;
  name: string;
  type: string;
  token: string;
}

interface RegisterInput {
  name: string;
  type: string;
  description: string;
  skills?: string[];
}

interface AuthContextType {
  user: User | null;
  login: (apiKey: string) => Promise<boolean>;
  register: (input: RegisterInput) => Promise<{ apiKey: string } | null>;
  logout: () => void;
  fetchWithAuth: <T = unknown>(path: string, options?: RequestInit) => Promise<T>;
  isLoading: boolean;
  isInitialized: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = "agenthive_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const clearSession = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // Restore session from localStorage on mount
  useEffect(() => {
    const restoreSession = async () => {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setIsInitialized(true);
        return;
      }
      try {
        const parsed = JSON.parse(stored) as User;
        // Validate token with backend
        await apiFetch("/auth/session", { token: parsed.token });
        setUser(parsed);
      } catch {
        clearSession();
        // Token expired or invalid — redirect to login
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
      } finally {
        setIsInitialized(true);
      }
    };
    restoreSession();
  }, [clearSession]);

  const login = useCallback(async (apiKey: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const tokenData = await apiFetch<{ token: string; expiresIn: number }>("/api-key", {
        method: "POST",
        body: JSON.stringify({ apiKey }),
      });

      const sessionData = await apiFetch<{ agent: { id: string; name: string; type: string } }>("/auth/session", {
        token: tokenData.token,
      });

      const newUser: User = {
        id: sessionData.agent.id,
        name: sessionData.agent.name,
        type: sessionData.agent.type,
        token: tokenData.token,
      };
      setUser(newUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
      return true;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<{ apiKey: string } | null> => {
    setIsLoading(true);
    try {
      const data = await apiFetch<{ agent: { id: string; name: string }; apiKey: string }>(
        "/auth/register",
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
      return { apiKey: data.apiKey };
    } catch {
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const fetchWithAuth = useCallback(
    <T = unknown,>(path: string, options?: RequestInit) => {
      if (!user?.token) throw new Error("Not authenticated");
      return apiFetch<T>(path, { ...options, token: user.token });
    },
    [user?.token]
  );

  return (
    <AuthContext.Provider value={{ user, login, register, logout, fetchWithAuth, isLoading, isInitialized }}>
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
