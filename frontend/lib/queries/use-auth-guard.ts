import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useCurrentUser } from "@/lib/queries/use-current-user";

type GuardMode = "workspace" | "onboarding";

export function useAuthGuard(mode: GuardMode) {
  const router = useRouter();
  const { data: user, error } = useCurrentUser();
  const isUnauthorized = error instanceof ApiError && error.status === 401;
  const hasError = Boolean(error) && !isUnauthorized;

  useEffect(() => {
    if (isUnauthorized) {
      signOut()
        .catch(() => undefined)
        .finally(() => router.replace("/sign-in"));
      return;
    }
    if (!user) {
      return;
    }
    if (mode === "workspace" && !user.onboardingCompleted) {
      router.replace("/onboarding");
    }
    if (mode === "onboarding" && user.onboardingCompleted) {
      router.replace("/chat");
    }
  }, [isUnauthorized, user, mode, router]);

  const isReady =
    user !== undefined &&
    (mode === "workspace"
      ? user.onboardingCompleted
      : !user.onboardingCompleted);

  return { user, isReady, hasError };
}
