import type { ReactNode } from "react";

type FormFieldsetProps = {
  legend: ReactNode;
  children: ReactNode;
};

export function FormFieldset({ legend, children }: FormFieldsetProps) {
  return (
    <fieldset className="flex flex-col gap-5 rounded-xl border border-line bg-paper p-5">
      <legend className="px-2 text-sm font-semibold text-ink">{legend}</legend>
      {children}
    </fieldset>
  );
}
