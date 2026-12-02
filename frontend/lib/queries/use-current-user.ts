import { useQuery } from "@tanstack/react-query";
import { currentUserKey, fetchCurrentUser } from "@/lib/api/auth";

export function useCurrentUser() {
  return useQuery({
    queryKey: currentUserKey,
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
