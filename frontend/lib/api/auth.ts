import { request } from "@/lib/api/client";
import type { CurrentUser } from "@/lib/api/types";
import type { SignInValues, SignUpValues } from "@/lib/schemas/auth";

export const currentUserKey = ["current-user"] as const;

export function signUp(values: SignUpValues): Promise<CurrentUser> {
  return request<CurrentUser>("/auth/sign-up", {
    method: "POST",
    body: { email: values.email, password: values.password },
    skipRefresh: true,
  });
}

export function signIn(values: SignInValues): Promise<CurrentUser> {
  return request<CurrentUser>("/auth/sign-in", {
    method: "POST",
    body: values,
    skipRefresh: true,
  });
}

export function signOut(): Promise<void> {
  return request<void>("/auth/sign-out", {
    method: "POST",
    skipRefresh: true,
  });
}

export function fetchCurrentUser(): Promise<CurrentUser> {
  return request<CurrentUser>("/users/me");
}
