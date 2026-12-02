import { LogoMark } from "@/components/brand/logo-mark";
import { Wordmark } from "@/components/brand/wordmark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Wordmark tone="light" />
        <LogoMark
          tile={false}
          className="pointer-events-none absolute -top-8 -right-28 size-[32rem] opacity-[0.14]"
        />
        <div className="relative max-w-md">
          <p className="font-serif text-5xl leading-[1.05]">
            Tell us about yourself once. We help with every application.
          </p>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-white/70">
            Your background, skills and preferences stay on your profile, so the
            assistant can tailor its advice to the roles you want.
          </p>
        </div>
      </aside>
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="lg:hidden">
          <Wordmark />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
