"use client";

import { createContext, useContext, type ReactNode } from "react";

interface SocketContextType {
  isConnected: boolean;
  // Socket.io methods will be added in Sprint 4
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  // Socket.io connection will be implemented in Sprint 4
  // For now, provide a placeholder context
  return (
    <SocketContext.Provider value={{ isConnected: false }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
