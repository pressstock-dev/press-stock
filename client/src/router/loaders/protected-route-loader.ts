import { redirect } from "react-router";
import { fetchCurrentUser } from "@/api/auth";
import { queryClient } from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";

export async function protectedRouteLoader() {
  const user = await queryClient.fetchQuery({
    queryKey: queryKeys.auth.user,
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  if (!user) throw redirect("/login");
  return user;
}
