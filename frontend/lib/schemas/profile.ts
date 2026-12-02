import { z } from "zod";

export const workModes = ["remote", "hybrid", "onsite"] as const;

export const workModeLabels: Record<(typeof workModes)[number], string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

const optionalUrl = z.union([
  z.literal(""),
  z.url({
    protocol: /^https?$/,
    error: "Enter a full link starting with https://",
  }),
]);

export const experienceSchema = z
  .object({
    company: z.string().trim().min(1, "Enter the company name"),
    title: z.string().trim().min(1, "Enter your job title"),
    startDate: z.string().min(1, "Choose a start month"),
    endDate: z.string(),
    isCurrent: z.boolean(),
    description: z.string().trim().max(1000, "Use 1000 characters or fewer"),
  })
  .refine((values) => values.isCurrent || values.endDate !== "", {
    path: ["endDate"],
    message: "Choose an end month or mark this role as current",
  });

export const educationSchema = z.object({
  institution: z.string().trim().min(1, "Enter the institution"),
  degree: z.string().trim().min(1, "Enter the degree"),
  fieldOfStudy: z.string().trim().min(1, "Enter the field of study"),
  startYear: z.string().regex(/^\d{4}$/, "Enter a four-digit year"),
  endYear: z.string().regex(/^\d{4}$/, "Enter a four-digit year"),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name").max(120),
  phone: z.string().trim().min(5, "Enter a phone number").max(30),
  location: z.string().trim().min(1, "Enter where you are based").max(120),
  headline: z
    .string()
    .trim()
    .min(1, "Add a short professional headline")
    .max(160),
  linkedinUrl: optionalUrl,
  portfolioUrl: optionalUrl,
  experiences: z.array(experienceSchema),
  education: z.array(educationSchema),
  skills: z.array(z.string()).min(1, "Add at least one skill"),
  desiredRoles: z.array(z.string()).min(1, "Add at least one role"),
  preferredLocations: z.array(z.string()).min(1, "Add at least one location"),
  workModes: z.array(z.enum(workModes)).min(1, "Choose at least one work mode"),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
export type ExperienceValues = z.infer<typeof experienceSchema>;
export type EducationValues = z.infer<typeof educationSchema>;

export const emptyExperience: ExperienceValues = {
  company: "",
  title: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  description: "",
};

export const emptyEducation: EducationValues = {
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startYear: "",
  endYear: "",
};

export const emptyProfileValues: ProfileFormValues = {
  fullName: "",
  phone: "",
  location: "",
  headline: "",
  linkedinUrl: "",
  portfolioUrl: "",
  experiences: [],
  education: [],
  skills: [],
  desiredRoles: [],
  preferredLocations: [],
  workModes: [],
};

export const maxResumeBytes = 5 * 1024 * 1024;

export const allowedResumeExtensions = [".pdf", ".docx"] as const;
