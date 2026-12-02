import { type Ref, type TextareaHTMLAttributes, useId } from "react";
import { FieldControl } from "@/components/ui/field-control";

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export function TextAreaField({
  label,
  error,
  id,
  className = "",
  ref,
  ...rest
}: TextAreaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = `${fieldId}-message`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <FieldControl error={error}>
        <textarea
          id={fieldId}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className={`min-h-24 w-full resize-y rounded-lg border-0 bg-transparent px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-slate/60 focus-visible:outline-none ${className}`}
          {...rest}
        />
      </FieldControl>
      {error ? (
        <p id={messageId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
