"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { currentUserKey, signIn } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { type SignInValues, signInSchema } from "@/lib/schemas/auth";

export function SignInForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await signIn(values);
      queryClient.setQueryData(currentUserKey, user);
      router.replace(user.onboardingCompleted ? "/chat" : "/onboarding");
    } catch (error) {
      setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="font-serif text-4xl">Welcome back</h1>
        <p className="mt-2 text-slate">
          Sign in to continue your applications.
        </p>
      </div>
      {errors.root ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {errors.root.message}
        </p>
      ) : null}
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" isLoading={isSubmitting}>
        Sign in
      </Button>
      <p className="text-sm text-slate">
        New to SwiftIT?{" "}
        <Link
          href="/sign-up"
          className="font-semibold text-ink underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
