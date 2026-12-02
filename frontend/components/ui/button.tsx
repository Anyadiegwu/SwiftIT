import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "default" | "compact" | "icon";

const variantClasses: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink-soft disabled:bg-slate/50",
  secondary:
    "border border-line bg-paper text-ink hover:border-ink/40 disabled:text-slate/50",
  ghost: "text-slate hover:bg-ink/5 hover:text-ink disabled:text-slate/50",
};

const sizeClasses: Record<Size, string> = {
  default: "h-11 px-5",
  compact: "h-9 px-4",
  icon: "size-10 shrink-0",
};

export function buttonStyles(
  variant: Variant = "primary",
  size: Size = "default",
): string {
  return `inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors disabled:cursor-not-allowed ${sizeClasses[size]} ${variantClasses[variant]}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
  unstyled?: boolean;
};

export function Button({
  variant = "primary",
  size = "default",
  isLoading = false,
  unstyled = false,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={`${unstyled ? "" : buttonStyles(variant, size)} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full motion-reduce:animate-none border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </button>
  );
}
