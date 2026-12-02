import type { EducationValues, ProfileFormValues } from "@/lib/schemas/profile";

export type CurrentUser = {
  id: string;
  email: string;
  onboardingCompleted: boolean;
};

export type StoredExperience = {
  company: string;
  title: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string;
};

export type ResumeAnalysis = Pick<
  ProfileFormValues,
  | "fullName"
  | "phone"
  | "location"
  | "headline"
  | "linkedinUrl"
  | "portfolioUrl"
  | "experiences"
  | "education"
  | "skills"
  | "desiredRoles"
  | "preferredLocations"
  | "workModes"
>;

export type StoredProfile = {
  fullName: string;
  phone: string;
  location: string;
  headline: string;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  experiences: StoredExperience[];
  education: EducationValues[];
  skills: string[];
  desiredRoles: string[];
  preferredLocations: string[];
  workModes: ProfileFormValues["workModes"];
  resumeFileName: string | null;
};

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  pastedText: string | null;
  documents: ChatDocument[];
  createdAt: string;
};

export type ChatDocument = {
  id: string;
  fileName: string;
  createdAt: string;
};

export type ChatSessionSummary = {
  id: string;
  title: string;
  updatedAt: string;
};

export type ChatSession = ChatSessionSummary & {
  messages: ChatMessage[];
  documents: ChatDocument[];
};

export type ChatExchange = {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
};
