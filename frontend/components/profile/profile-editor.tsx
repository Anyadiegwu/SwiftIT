"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { BackgroundSection } from "@/components/profile/background-section";
import { BasicsSection } from "@/components/profile/basics-section";
import { PreferencesSection } from "@/components/profile/preferences-section";
import { ResumeField } from "@/components/profile/resume-field";
import { SkillsSection } from "@/components/profile/skills-section";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import { toFormValues } from "@/lib/api/profile";
import type { StoredProfile } from "@/lib/api/types";
import { useProfile, useSaveProfile } from "@/lib/queries/use-profile";
import { type ProfileFormValues, profileSchema } from "@/lib/schemas/profile";

function ProfileForm({ profile }: { profile: StoredProfile }) {
  const saveProfile = useSaveProfile();
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const methods = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: toFormValues(profile),
  });

  const onSubmit = methods.handleSubmit(async (values) => {
    setStatus("idle");
    try {
      await saveProfile.mutateAsync({ values, resume: resumeFile });
      setResumeFile(null);
      setStatus("saved");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setStatus("error");
    }
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-12">
        <section
          aria-labelledby="basics-heading"
          className="flex flex-col gap-5"
        >
          <h2 id="basics-heading" className="font-serif text-3xl">
            About you
          </h2>
          <BasicsSection />
        </section>
        <section
          aria-labelledby="background-heading"
          className="flex flex-col gap-5"
        >
          <h2 id="background-heading" className="font-serif text-3xl">
            Experience and education
          </h2>
          <BackgroundSection />
        </section>
        <section
          aria-labelledby="skills-heading"
          className="flex flex-col gap-5"
        >
          <h2 id="skills-heading" className="font-serif text-3xl">
            Skills
          </h2>
          <SkillsSection />
        </section>
        <section
          aria-labelledby="resume-heading"
          className="flex flex-col gap-5"
        >
          <h2 id="resume-heading" className="font-serif text-3xl">
            CV
          </h2>
          <ResumeField
            file={resumeFile}
            existingFileName={profile.resumeFileName}
            onFileChange={setResumeFile}
          />
        </section>
        <section
          aria-labelledby="preferences-heading"
          className="flex flex-col gap-5"
        >
          <h2 id="preferences-heading" className="font-serif text-3xl">
            Job preferences
          </h2>
          <PreferencesSection />
        </section>
        <div className="sticky bottom-0 flex items-center gap-4 border-t border-line bg-canvas py-4">
          <Button type="submit" isLoading={saveProfile.isPending}>
            Save changes
          </Button>
          {status === "saved" ? (
            <output className="text-sm text-slate">Changes saved</output>
          ) : null}
          {status === "error" ? (
            <p role="alert" className="text-sm text-danger">
              {errorMessage}
            </p>
          ) : null}
        </div>
      </form>
    </FormProvider>
  );
}

export function ProfileEditor() {
  const { data: profile, isPending, isError } = useProfile();

  if (isPending) {
    return <p className="text-slate">Loading your profile</p>;
  }

  if (isError || !profile) {
    return (
      <p role="alert" className="text-danger">
        We could not load your profile. Refresh the page to try again.
      </p>
    );
  }

  return <ProfileForm profile={profile} />;
}
