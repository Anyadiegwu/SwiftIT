"use client";

import { useFormContext } from "react-hook-form";
import { TextField } from "@/components/ui/text-field";
import type { ProfileFormValues } from "@/lib/schemas/profile";

export function BasicsSection() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        label="Full name"
        autoComplete="name"
        error={errors.fullName?.message}
        {...register("fullName")}
      />
      <TextField
        label="Phone number"
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...register("phone")}
      />
      <TextField
        label="Where you are based"
        autoComplete="address-level2"
        placeholder="City, country"
        error={errors.location?.message}
        {...register("location")}
      />
      <TextField
        label="Professional headline"
        placeholder="Backend engineer with 3 years of experience"
        error={errors.headline?.message}
        {...register("headline")}
      />
      <TextField
        label="LinkedIn link (optional)"
        type="url"
        placeholder="https://linkedin.com/in/your-name"
        error={errors.linkedinUrl?.message}
        {...register("linkedinUrl")}
      />
      <TextField
        label="Portfolio link (optional)"
        type="url"
        placeholder="https://your-site.com"
        error={errors.portfolioUrl?.message}
        {...register("portfolioUrl")}
      />
    </div>
  );
}
