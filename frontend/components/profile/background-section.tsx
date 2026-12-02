"use client";

import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormFieldset } from "@/components/ui/form-fieldset";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import {
  emptyEducation,
  emptyExperience,
  type ProfileFormValues,
} from "@/lib/schemas/profile";

type ItemProps = {
  index: number;
  onRemove: () => void;
};

function ExperienceItem({ index, onRemove }: ItemProps) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  const isCurrent = useWatch({
    control,
    name: `experiences.${index}.isCurrent`,
  });
  const itemErrors = errors.experiences?.[index];

  return (
    <FormFieldset legend={`Role ${index + 1}`}>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Company"
          error={itemErrors?.company?.message}
          {...register(`experiences.${index}.company`)}
        />
        <TextField
          label="Job title"
          error={itemErrors?.title?.message}
          {...register(`experiences.${index}.title`)}
        />
      </div>
      <label className="flex items-center gap-2.5 text-sm text-ink">
        <input
          type="checkbox"
          className="size-4 accent-ink"
          {...register(`experiences.${index}.isCurrent`)}
        />
        I currently work here
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Start month"
          type="month"
          error={itemErrors?.startDate?.message}
          {...register(`experiences.${index}.startDate`)}
        />
        <TextField
          label="End month"
          type="month"
          disabled={isCurrent}
          error={itemErrors?.endDate?.message}
          {...register(`experiences.${index}.endDate`)}
        />
      </div>
      <TextAreaField
        label="What did you do? (optional)"
        error={itemErrors?.description?.message}
        {...register(`experiences.${index}.description`)}
      />
      <div>
        <Button variant="ghost" onClick={onRemove}>
          Remove role {index + 1}
        </Button>
      </div>
    </FormFieldset>
  );
}

function EducationItem({ index, onRemove }: ItemProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  const itemErrors = errors.education?.[index];

  return (
    <FormFieldset legend={`Education ${index + 1}`}>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Institution"
          error={itemErrors?.institution?.message}
          {...register(`education.${index}.institution`)}
        />
        <TextField
          label="Degree"
          placeholder="B.Eng."
          error={itemErrors?.degree?.message}
          {...register(`education.${index}.degree`)}
        />
        <TextField
          label="Field of study"
          error={itemErrors?.fieldOfStudy?.message}
          {...register(`education.${index}.fieldOfStudy`)}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Start year"
            inputMode="numeric"
            maxLength={4}
            error={itemErrors?.startYear?.message}
            {...register(`education.${index}.startYear`)}
          />
          <TextField
            label="End year"
            inputMode="numeric"
            maxLength={4}
            error={itemErrors?.endYear?.message}
            {...register(`education.${index}.endYear`)}
          />
        </div>
      </div>
      <div>
        <Button variant="ghost" onClick={onRemove}>
          Remove education {index + 1}
        </Button>
      </div>
    </FormFieldset>
  );
}

export function BackgroundSection() {
  const { control } = useFormContext<ProfileFormValues>();
  const experiences = useFieldArray({ control, name: "experiences" });
  const education = useFieldArray({ control, name: "education" });

  return (
    <div className="flex flex-col gap-10">
      <section
        aria-labelledby="experience-heading"
        className="flex flex-col gap-4"
      >
        <h3 id="experience-heading" className="font-serif text-2xl">
          Work experience
        </h3>
        {experiences.fields.map((field, index) => (
          <ExperienceItem
            key={field.id}
            index={index}
            onRemove={() => experiences.remove(index)}
          />
        ))}
        <div>
          <Button
            variant="secondary"
            onClick={() => experiences.append(emptyExperience)}
          >
            Add a role
          </Button>
        </div>
      </section>
      <section
        aria-labelledby="education-heading"
        className="flex flex-col gap-4"
      >
        <h3 id="education-heading" className="font-serif text-2xl">
          Education
        </h3>
        {education.fields.map((field, index) => (
          <EducationItem
            key={field.id}
            index={index}
            onRemove={() => education.remove(index)}
          />
        ))}
        <div>
          <Button
            variant="secondary"
            onClick={() => education.append(emptyEducation)}
          >
            Add education
          </Button>
        </div>
      </section>
    </div>
  );
}
