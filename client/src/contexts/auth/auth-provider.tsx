import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, type LoginRequest } from "@anasnejmi/press-stock-contracts";
import { fetchCurrentUser, login, logout } from "@/api/auth";
import { AuthContext } from "./auth-context";
import { queryKeys } from "@/lib/query/keys";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const userQuery = useQuery({
    queryKey: queryKeys.auth.user,
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: ({ user }) => {
      queryClient.setQueryData(queryKeys.auth.user, user);
      navigate("/dashboard", { replace: true });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.auth.user, null);
      navigate("/login", { replace: true });
    },
  });

  async function requestLogin(credentials: LoginRequest) {
    await loginMutation.mutateAsync(credentials);
  }

  async function requestLogout() {
    try {
      await logoutMutation.mutateAsync();
    } catch (error) {
      // An expired/revoked session is already effectively logged out.
      if (ApiError.isUnauthorized(error)) {
        queryClient.clear();
        queryClient.setQueryData(queryKeys.auth.user, null);
        navigate("/login", { replace: true });
        return;
      }
      throw error;
    }
  }

  async function requestRefetchUser() {
    await userQuery.refetch();
  }

  return (
    <AuthContext.Provider
      value={{
        user: userQuery.data ?? null,
        isLoading: userQuery.isLoading,
        isAuthenticated: Boolean(userQuery.data) && !userQuery.isLoading,
        isLoggingIn: loginMutation.isPending,
        isLoggingOut: logoutMutation.isPending,
        requestLogin,
        requestLogout,
        requestRefetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
