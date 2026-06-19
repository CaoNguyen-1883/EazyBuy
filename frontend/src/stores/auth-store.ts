"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { jwtDecode } from "jwt-decode";

export interface User {
  id: number;
  email: string;
  role: string;
}

interface JwtPayload {
  sub: string;
  id: number;
  role: string;
  iat: number;
  exp: number;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setTokens: (access: string, refresh: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,

      setTokens: (accessToken, refreshToken) => {
        try {
          const decoded = jwtDecode<JwtPayload>(accessToken);
          set({
            accessToken,
            refreshToken,
            user: { id: decoded.id, email: decoded.sub, role: decoded.role },
            isAuthenticated: true,
          });
        } catch {
          set({ accessToken, refreshToken, isAuthenticated: true });
        }
      },

      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
        }),
    }),
    { name: "eazybuy-auth" }
  )
);
