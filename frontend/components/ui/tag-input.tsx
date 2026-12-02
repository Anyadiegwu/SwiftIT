"use client";

import { type KeyboardEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";

type TagInputProps = {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
};

export function TagInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
}: TagInputProps) {
  const inputId = useId();
  const messageId = `${inputId}-message`;
  const [draft, setDraft] = useState("");
  const message = error ?? hint;

  function commitDraft() {
    const next = draft.trim();
    setDraft("");
    if (!next) {
      return;
    }
    const exists = value.some(
      (tag) => tag.toLowerCase() === next.toLowerCase(),
    );
    if (!exists) {
      onChange([...value, next]);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commitDraft();
      return;
    }
    if (event.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  function removeTag(tag: string) {
    onChange(value.filter((item) => item !== tag));
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div
        className={`flex min-h-11 flex-wrap items-center gap-2 rounded-lg border bg-paper px-2.5 py-2 focus-within:outline-2 focus-within:outline-amber ${error ? "border-danger" : "border-line hover:border-ink/40"}`}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-ink/5 py-1 pr-1 pl-2.5 text-sm text-ink"
          >
            {tag}
            <Button
              unstyled
              aria-label={`Remove ${tag}`}
              onClick={() => removeTag(tag)}
              className="grid size-5 place-items-center rounded text-slate hover:bg-ink/10 hover:text-ink"
            >
              <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
                <path
                  d="M2 2l8 8M10 2l-8 8"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </Button>
          </span>
        ))}
        <input
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commitDraft}
          placeholder={value.length === 0 ? placeholder : undefined}
          aria-describedby={message ? messageId : undefined}
          aria-invalid={error ? true : undefined}
          className="min-w-32 flex-1 bg-transparent px-1 text-sm text-ink outline-none placeholder:text-slate/60"
        />
      </div>
      {message ? (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={`text-sm ${error ? "text-danger" : "text-slate"}`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
