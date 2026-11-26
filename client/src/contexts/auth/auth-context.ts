import { createContext, useContext } from "react";
import type { AuthUser, LoginRequest } from "@anasnejmi/press-stock-contracts";

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
  requestLogin: (credentials: LoginRequest) => Promise<void>;
  requestLogout: () => Promise<void>;
  requestRefetchUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
