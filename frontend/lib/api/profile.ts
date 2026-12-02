import { ApiError, request } from "@/lib/api/client";
import type { ResumeAnalysis, StoredProfile } from "@/lib/api/types";
import type { ProfileFormValues } from "@/lib/schemas/profile";

export const profileKey = ["profile"] as const;

export async function fetchProfile(): Promise<StoredProfile | null> {
  try {
    return await request<StoredProfile>("/profile");
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function saveProfile(values: ProfileFormValues): Promise<StoredProfile> {
  return request<StoredProfile>("/profile", {
    method: "PUT",
    body: {
      ...values,
      linkedinUrl: values.linkedinUrl || null,
      portfolioUrl: values.portfolioUrl || null,
    },
  });
}

export function analyzeResume(file: File): Promise<ResumeAnalysis> {
  const formData = new FormData();
  formData.append("file", file);
  return request<ResumeAnalysis>("/profile/resume/analyze", {
    method: "POST",
    formData,
  });
}

export function completeOnboarding(
  values: ProfileFormValues,
  file: File | null,
): Promise<StoredProfile> {
  const formData = new FormData();
  formData.append(
    "profile",
    JSON.stringify({
      ...values,
      linkedinUrl: values.linkedinUrl || null,
      portfolioUrl: values.portfolioUrl || null,
    }),
  );
  if (file) {
    formData.append("file", file);
  }
  return request<StoredProfile>("/profile/onboarding", {
    method: "POST",
    formData,
  });
}

export function uploadResume(file: File): Promise<StoredProfile> {
  const formData = new FormData();
  formData.append("file", file);
  return request<StoredProfile>("/profile/resume", {
    method: "POST",
    formData,
  });
}

export function toFormValues(profile: StoredProfile): ProfileFormValues {
  return {
    fullName: profile.fullName,
    phone: profile.phone,
    location: profile.location,
    headline: profile.headline,
    linkedinUrl: profile.linkedinUrl ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
    experiences: profile.experiences.map((experience) => ({
      ...experience,
      endDate: experience.endDate ?? "",
    })),
    education: profile.education,
    skills: profile.skills,
    desiredRoles: profile.desiredRoles,
    preferredLocations: profile.preferredLocations,
    workModes: profile.workModes,
  };
}
