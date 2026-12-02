"use client";

import { OnboardingWizard } from "@/components/onboarding/wizard";
import { ScreenLoader } from "@/components/ui/screen-loader";
import { useAuthGuard } from "@/lib/queries/use-auth-guard";

export function OnboardingGate() {
  const { isReady, hasError } = useAuthGuard("onboarding");

  if (hasError) {
    return (
      <p role="alert" className="p-8 text-center text-danger">
        We could not reach the server. Refresh the page to try again.
      </p>
    );
  }

  if (!isReady) {
    return <ScreenLoader />;
  }

  return <OnboardingWizard />;
}
