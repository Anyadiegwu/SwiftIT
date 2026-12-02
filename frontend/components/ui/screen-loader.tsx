import { LogoMark } from "@/components/brand/logo-mark";

export function ScreenLoader() {
  return (
    <output className="grid min-h-screen place-items-center bg-canvas">
      <LogoMark className="size-12 animate-pulse motion-reduce:animate-none" />
      <span className="sr-only">Loading</span>
    </output>
  );
}
