import type { Metadata } from "next";
import { OnboardingGate } from "@/components/onboarding/onboarding-gate";

export const metadata: Metadata = {
  title: "Set up your profile",
};

export default function OnboardingPage() {
  return <OnboardingGate />;
}
