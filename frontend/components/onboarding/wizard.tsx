"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type FieldPath, FormProvider, useForm } from "react-hook-form";
import { Wordmark } from "@/components/brand/wordmark";
import {
  mergeResumeAnalysis,
  ResumeImportStep,
} from "@/components/onboarding/resume-import-step";
import { BackgroundSection } from "@/components/profile/background-section";
import { BasicsSection } from "@/components/profile/basics-section";
import { PreferencesSection } from "@/components/profile/preferences-section";
import { SkillsSection } from "@/components/profile/skills-section";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import type { ResumeAnalysis } from "@/lib/api/types";
import { useCompleteOnboarding } from "@/lib/queries/use-profile";
import {
  emptyProfileValues,
  type ProfileFormValues,
  profileSchema,
} from "@/lib/schemas/profile";

type StepId = "resume" | "basics" | "background" | "skills" | "preferences";

type Step = {
  id: StepId;
  title: string;
  description: string;
  fields: FieldPath<ProfileFormValues>[];
};

const steps: Step[] = [
  {
    id: "resume",
    title: "Start with your CV",
    description:
      "Share your CV and we will prepare the profile fields for you to review.",
    fields: [],
  },
  {
    id: "basics",
    title: "Review your details",
    description:
      "Confirm what we found and complete anything that was missing from your CV.",
    fields: [
      "fullName",
      "phone",
      "location",
      "headline",
      "linkedinUrl",
      "portfolioUrl",
    ],
  },
  {
    id: "background",
    title: "Review experience and education",
    description:
      "Check the roles, dates and schools imported from your CV before continuing.",
    fields: ["experiences", "education"],
  },
  {
    id: "skills",
    title: "Review your skills",
    description:
      "Keep the skills that are accurate and add anything your CV did not mention.",
    fields: ["skills"],
  },
  {
    id: "preferences",
    title: "Job preferences",
    description:
      "Review role and location suggestions from your CV, then choose the work " +
      "modes that suit you.",
    fields: ["desiredRoles", "preferredLocations", "workModes"],
  },
];

function ReviewStep({ stepId }: { stepId: StepId }) {
  if (stepId === "basics") {
    return <BasicsSection />;
  }
  if (stepId === "background") {
    return <BackgroundSection />;
  }
  if (stepId === "skills") {
    return <SkillsSection />;
  }
  return <PreferencesSection />;
}

export function OnboardingWizard() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const completeOnboarding = useCompleteOnboarding();
  const methods = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: emptyProfileValues,
  });

  const step = steps[stepIndex];
  const isResumeStep = step.id === "resume";
  const isLastStep = stepIndex === steps.length - 1;

  function continueFromResume(analysis?: ResumeAnalysis) {
    if (analysis) {
      methods.reset(mergeResumeAnalysis(methods.getValues(), analysis));
    }
    setStepIndex(1);
  }

  async function handleContinue() {
    const isValid = await methods.trigger(step.fields);
    if (!isValid) {
      return;
    }
    if (!isLastStep) {
      setStepIndex((current) => current + 1);
      return;
    }
    setSubmitError(null);
    try {
      await completeOnboarding.mutateAsync({
        values: methods.getValues(),
        resume: resumeFile,
      });
      router.replace("/chat");
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-10 px-6 py-8 lg:flex-row lg:gap-16 lg:py-14">
      <aside className="flex flex-col gap-8 lg:w-64 lg:shrink-0">
        <Wordmark />
        <ol className="flex gap-2 lg:flex-col lg:gap-1">
          {steps.map((item, index) => {
            const isCurrent = index === stepIndex;
            const isDone = index < stepIndex;
            return (
              <li
                key={item.id}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm lg:flex-none ${isCurrent ? "bg-ink text-white" : "text-slate"}`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${isCurrent ? "bg-amber text-ink" : isDone ? "bg-ink text-white" : "border border-line"}`}
                >
                  {isDone ? "✓" : index + 1}
                </span>
                <span className="hidden lg:inline">{item.title}</span>
              </li>
            );
          })}
        </ol>
      </aside>
      <main className="flex-1">
        <FormProvider {...methods}>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!isResumeStep) {
                void handleContinue();
              }
            }}
            className="flex flex-col gap-8"
          >
            <div>
              <p className="text-sm text-slate">
                Step {stepIndex + 1} of {steps.length}
              </p>
              <h1 className="mt-1 font-serif text-4xl">{step.title}</h1>
              <p className="mt-2 max-w-xl text-slate">{step.description}</p>
            </div>
            {isResumeStep ? (
              <ResumeImportStep
                file={resumeFile}
                onFileChange={setResumeFile}
                onImported={continueFromResume}
                onContinueManually={() => continueFromResume()}
              />
            ) : (
              <ReviewStep stepId={step.id} />
            )}
            {submitError ? (
              <p
                role="alert"
                className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
              >
                {submitError}
              </p>
            ) : null}
            {!isResumeStep ? (
              <div className="flex items-center justify-between gap-4 border-t border-line pt-6">
                <Button
                  variant="ghost"
                  onClick={() => setStepIndex((current) => current - 1)}
                >
                  Back
                </Button>
                <Button type="submit" isLoading={completeOnboarding.isPending}>
                  {isLastStep ? "Finish setup" : "Confirm and continue"}
                </Button>
              </div>
            ) : null}
          </form>
        </FormProvider>
      </main>
    </div>
  );
}
