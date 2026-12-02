"use client";

import { Controller, useFormContext } from "react-hook-form";
import { TagInput } from "@/components/ui/tag-input";
import type { ProfileFormValues } from "@/lib/schemas/profile";

export function SkillsSection() {
  const {
    control,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();

  return (
    <Controller
      control={control}
      name="skills"
      render={({ field }) => (
        <TagInput
          label="Skills"
          value={field.value}
          onChange={field.onChange}
          placeholder="Type a skill and press Enter"
          hint="Press Enter or comma after each skill."
          error={errors.skills?.message}
        />
      )}
    />
  );
}
