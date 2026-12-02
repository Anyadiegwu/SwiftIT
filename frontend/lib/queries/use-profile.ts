import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { currentUserKey } from "@/lib/api/auth";
import {
  analyzeResume,
  completeOnboarding,
  fetchProfile,
  profileKey,
  saveProfile,
  uploadResume,
} from "@/lib/api/profile";
import type { ProfileFormValues } from "@/lib/schemas/profile";

export function useProfile() {
  return useQuery({
    queryKey: profileKey,
    queryFn: fetchProfile,
    retry: false,
  });
}

type SaveProfileInput = {
  values: ProfileFormValues;
  resume: File | null;
};

export function useAnalyzeResume() {
  return useMutation({ mutationFn: analyzeResume });
}

export function useCompleteOnboarding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ values, resume }: SaveProfileInput) =>
      completeOnboarding(values, resume),
    onSuccess: async (profile) => {
      queryClient.setQueryData(profileKey, profile);
      await queryClient.invalidateQueries({ queryKey: currentUserKey });
    },
  });
}

export function useSaveProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ values, resume }: SaveProfileInput) => {
      const saved = await saveProfile(values);
      return resume ? uploadResume(resume) : saved;
    },
    onSuccess: async (profile) => {
      queryClient.setQueryData(profileKey, profile);
      await queryClient.invalidateQueries({ queryKey: currentUserKey });
    },
  });
}
