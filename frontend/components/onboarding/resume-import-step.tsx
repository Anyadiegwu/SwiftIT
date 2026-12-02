"use client";

import { type ChangeEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import type { ResumeAnalysis } from "@/lib/api/types";
import { useAnalyzeResume } from "@/lib/queries/use-profile";
import {
  allowedResumeExtensions,
  maxResumeBytes,
  type ProfileFormValues,
} from "@/lib/schemas/profile";

type ResumeImportStepProps = {
  file: File | null;
  onFileChange: (file: File | null) => void;
  onImported: (analysis: ResumeAnalysis) => void;
  onContinueManually: () => void;
};

function validateFile(file: File): string | null {
  const isAllowed = allowedResumeExtensions.some((extension) =>
    file.name.toLowerCase().endsWith(extension),
  );
  if (!isAllowed) {
    return "Upload a PDF or DOCX file.";
  }
  if (file.size > maxResumeBytes) {
    return "Choose a file that is 5 MB or smaller.";
  }
  return null;
}

export function mergeResumeAnalysis(
  current: ProfileFormValues,
  analysis: ResumeAnalysis,
): ProfileFormValues {
  const suggestedRoles = analysis.desiredRoles.length
    ? analysis.desiredRoles
    : [
        ...new Set(
          analysis.experiences
            .map((experience) => experience.title.trim())
            .filter(Boolean),
        ),
      ].slice(0, 3);
  const suggestedLocations = analysis.preferredLocations.length
    ? analysis.preferredLocations
    : analysis.location
      ? [analysis.location]
      : current.preferredLocations;

  return {
    ...current,
    ...analysis,
    desiredRoles: suggestedRoles.length ? suggestedRoles : current.desiredRoles,
    preferredLocations: suggestedLocations,
    workModes: analysis.workModes.length ? analysis.workModes : current.workModes,
  };
}

export function ResumeImportStep({
  file,
  onFileChange,
  onImported,
  onContinueManually,
}: ResumeImportStepProps) {
  const inputId = useId();
  const analyze = useAnalyzeResume();
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!selected) {
      return;
    }
    const problem = validateFile(selected);
    setValidationError(problem);
    analyze.reset();
    if (problem) {
      onFileChange(null);
      return;
    }
    onFileChange(selected);
  }

  async function handleAnalyze() {
    if (!file) {
      setValidationError("Choose a CV before continuing.");
      return;
    }
    setValidationError(null);
    try {
      onImported(await analyze.mutateAsync(file));
    } catch {
      // The mutation error is rendered below and manual entry remains available.
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          CV (PDF or DOCX, up to 5 MB)
        </label>
        <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line bg-paper p-5">
          <input
            id={inputId}
            type="file"
            accept=".pdf,.docx"
            onChange={handleChange}
            className="text-sm text-slate file:mr-4 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-ink file:px-4 file:text-sm file:font-semibold file:text-white hover:file:bg-ink-soft"
          />
          <span className="text-sm text-ink">
            {file ? `Selected: ${file.name}` : "No file selected"}
          </span>
        </div>
      </div>
      <p className="max-w-2xl text-sm text-slate">
        SwiftIT sends this file to the configured AI provider to extract profile
        details. The CV is not saved to your profile until you finish setup.
      </p>
      {validationError ? (
        <p role="alert" className="text-sm text-danger">
          {validationError}
        </p>
      ) : null}
      {analyze.isError ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {getErrorMessage(analyze.error)} You can try another CV or enter your
          details manually.
        </p>
      ) : null}
      {analyze.isPending ? (
        <output className="text-sm text-slate">
          Reading your CV and preparing your details…
        </output>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button onClick={handleAnalyze} isLoading={analyze.isPending}>
          Use this CV
        </Button>
        <Button
          variant="ghost"
          onClick={onContinueManually}
          disabled={analyze.isPending}
        >
          Enter details manually
        </Button>
      </div>
    </div>
  );
}
