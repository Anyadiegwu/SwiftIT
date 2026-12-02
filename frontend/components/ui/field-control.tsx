import type { ReactNode } from "react";

type FieldControlProps = {
  children: ReactNode;
  className?: string;
  error?: string;
};

export function FieldControl({
  children,
  className = "",
  error,
}: FieldControlProps) {
  return (
    <div
      className={`rounded-lg border bg-paper transition-colors focus-within:border-2 ${error ? "border-danger focus-within:border-danger" : "border-line hover:border-amber focus-within:border-amber"} ${className}`}
    >
      {children}
    </div>
  );
}
