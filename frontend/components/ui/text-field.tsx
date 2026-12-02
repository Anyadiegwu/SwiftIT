"use client";

import Image from "next/image";
import { type InputHTMLAttributes, type Ref, useId, useState } from "react";
import { eyeIcon, eyeOffIcon } from "@/asset/icon";
import { Button } from "@/components/ui/button";
import { FieldControl } from "@/components/ui/field-control";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  ref?: Ref<HTMLInputElement>;
};

export function TextField({
  label,
  error,
  hint,
  id,
  className = "",
  ref,
  type,
  ...rest
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const isPassword = type === "password";
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const inputType = isPassword && isPasswordVisible ? "text" : type;
  const visibilityAction = isPasswordVisible ? "Hide" : "Show";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <FieldControl error={error} className="flex h-11 items-center">
        <input
          id={inputId}
          ref={ref}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-full min-w-0 flex-1 rounded-lg bg-transparent px-3.5 text-sm text-ink outline-none placeholder:text-slate/60 ${className}`}
          {...rest}
        />
        {isPassword ? (
          <Button
            unstyled
            aria-label={`${visibilityAction} ${label.toLowerCase()}`}
            aria-controls={inputId}
            aria-pressed={isPasswordVisible}
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            className="mr-1 grid size-9 shrink-0 place-items-center rounded-md outline-none transition-colors hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-none"
          >
            <Image
              src={isPasswordVisible ? eyeOffIcon : eyeIcon}
              alt=""
              className="size-5"
            />
          </Button>
        ) : null}
      </FieldControl>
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
