import { LogoMark } from "@/components/brand/logo-mark";

type WordmarkProps = {
  tone?: "dark" | "light";
};

export function Wordmark({ tone = "dark" }: WordmarkProps) {
  const textColor = tone === "dark" ? "text-ink" : "text-white";

  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className="size-8" />
      <span
        className={`flex items-baseline text-2xl leading-none ${textColor}`}
      >
        <span className="font-serif">Swift</span>
        <span className="font-sans text-xl font-bold tracking-tight">IT</span>
      </span>
    </span>
  );
}
