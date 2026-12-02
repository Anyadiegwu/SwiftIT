"use client";

import { Controller, useFormContext } from "react-hook-form";
import { TagInput } from "@/components/ui/tag-input";
import {
  type ProfileFormValues,
  workModeLabels,
  workModes,
} from "@/lib/schemas/profile";

export function PreferencesSection() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();

  return (
    <div className="flex flex-col gap-6">
      <Controller
        control={control}
        name="desiredRoles"
        render={({ field }) => (
          <TagInput
            label="Roles you want"
            value={field.value}
            onChange={field.onChange}
            placeholder="Backend engineer"
            error={errors.desiredRoles?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="preferredLocations"
        render={({ field }) => (
          <TagInput
            label="Locations you would work from"
            value={field.value}
            onChange={field.onChange}
            placeholder="Abuja"
            error={errors.preferredLocations?.message}
          />
        )}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-ink">Work mode</legend>
        <div className="flex flex-wrap gap-3">
          {workModes.map((mode) => (
            <label
              key={mode}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-paper px-4 py-2.5 text-sm text-ink has-checked:border-ink has-checked:bg-ink/5"
            >
              <input
                type="checkbox"
                value={mode}
                className="size-4 accent-ink"
                {...register("workModes")}
              />
              {workModeLabels[mode]}
            </label>
          ))}
        </div>
        {errors.workModes ? (
          <p role="alert" className="text-sm text-danger">
            {errors.workModes.message}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
