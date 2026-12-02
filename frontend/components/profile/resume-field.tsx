"use client";

import { type ChangeEvent, useId, useState } from "react";
import { allowedResumeExtensions, maxResumeBytes } from "@/lib/schemas/profile";

type ResumeFieldProps = {
  file: File | null;
  existingFileName: string | null;
  onFileChange: (file: File | null) => void;
};

export function validateResume(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = allowedResumeExtensions.some((extension) =>
    lowerName.endsWith(extension),
  );
  if (!hasAllowedExtension) {
    return "Upload a PDF or DOCX file.";
  }
  if (file.size > maxResumeBytes) {
    return "Choose a file that is 5 MB or smaller.";
  }
  return null;
}

export function ResumeField({
  file,
  existingFileName,
  onFileChange,
}: ResumeFieldProps) {
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  const currentName = file?.name ?? existingFileName;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    if (!selected) {
      return;
    }
    const problem = validateResume(selected);
    setError(problem);
    if (!problem) {
      onFileChange(selected);
    }
    event.target.value = "";
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        Resume (PDF or DOCX, up to 5 MB)
      </label>
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-line bg-paper px-4 py-3">
        <input
          id={inputId}
          type="file"
          accept=".pdf,.docx"
          onChange={handleChange}
          className="text-sm text-slate file:mr-4 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-ink file:px-4 file:text-sm file:font-semibold file:text-white hover:file:bg-ink-soft"
        />
        {currentName ? (
          <span className="text-sm text-ink">Selected: {currentName}</span>
        ) : (
          <span className="text-sm text-slate">No file selected</span>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
